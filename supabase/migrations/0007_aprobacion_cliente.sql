-- El cliente aprueba o rechaza cada servicio desde su link público.

alter table public.service_items
  add column approval text not null default 'pendiente'
    check (approval in ('pendiente', 'aprobado', 'rechazado')),
  add column responded_at timestamptz;

-- Estados en los que el cliente todavía puede responder (después ya se está reparando).
create or replace function private.can_respond(p_status text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p_status in ('recibido', 'en_diagnostico', 'listo_aprobacion');
$$;

/**
 * Guarda la respuesta del cliente. Solo funciona con el public_id del link
 * y solo cambia servicios de ESE vehículo.
 * p_responses: [{ "id": "<uuid del servicio>", "approval": "aprobado" | "rechazado" }]
 */
create or replace function public.respond_services(p_public_id uuid, p_responses jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_placa text;
  v_status text;
  v_changed int;
  v_ok int;
  v_no int;
  v_pending int;
  v_note text;
  v_last record;
begin
  select id, placa, status into v_id, v_placa, v_status
  from public.vehicles where public_id = p_public_id;
  if v_id is null then
    raise exception 'Link no válido' using errcode = 'P0002';
  end if;
  if not private.can_respond(v_status) then
    raise exception 'El taller ya empezó el trabajo; comunícate con ellos para cambios' using errcode = '55000';
  end if;
  if jsonb_typeof(p_responses) <> 'array' or jsonb_array_length(p_responses) > 60 then
    raise exception 'Respuesta no válida' using errcode = '22023';
  end if;

  update public.service_items s
  set approval = r.approval, responded_at = now()
  from (
    select (e ->> 'id')::uuid as id, e ->> 'approval' as approval
    from jsonb_array_elements(p_responses) e
  ) r
  where s.id = r.id
    and s.vehicle_id = v_id
    and r.approval in ('aprobado', 'rechazado')
    and s.approval is distinct from r.approval;
  get diagnostics v_changed = row_count;

  select count(*) filter (where approval = 'aprobado'),
         count(*) filter (where approval = 'rechazado'),
         count(*) filter (where approval = 'pendiente')
  into v_ok, v_no, v_pending
  from public.service_items where vehicle_id = v_id;

  if v_changed > 0 then
    v_note := 'El cliente respondió: ' || v_ok || ' aprobado(s), ' || v_no || ' rechazado(s)'
              || case when v_pending > 0 then ', ' || v_pending || ' sin responder' else '' end || '.';
    -- Si el cliente acaba de responder (último minuto), actualizamos esa nota en vez de llenar el historial.
    select id, created_at into v_last
    from public.vehicle_events
    where vehicle_id = v_id and actor_id is null and note like 'El cliente respondió:%'
    order by created_at desc limit 1;
    if v_last.id is not null and v_last.created_at > now() - interval '1 minute' then
      update public.vehicle_events set note = v_note, created_at = now() where id = v_last.id;
    else
      insert into public.vehicle_events (vehicle_id, status, note, actor_id)
      values (v_id, v_status, v_note, null);
      perform private.log_activity('cliente_respondio', 'vehicle', v_id, v_placa || ': ' || v_ok || ' aprobado(s), ' || v_no || ' rechazado(s)');
    end if;
  end if;

  return jsonb_build_object('aprobados', v_ok, 'rechazados', v_no, 'pendientes', v_pending, 'cambiados', v_changed);
end;
$$;
revoke execute on function public.respond_services(uuid, jsonb) from public;
grant execute on function public.respond_services(uuid, jsonb) to anon, authenticated;

-- El seguimiento público ahora incluye el id y la respuesta de cada servicio, y si aún se puede responder.
create or replace function public.get_tracking(p_public_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'placa', v.placa,
    'brand', v.brand,
    'model', v.model,
    'year', v.year,
    'status', v.status,
    'can_respond', private.can_respond(v.status),
    'received_at', v.created_at,
    'updated_at', v.updated_at,
    'customer_first_name', split_part(btrim(coalesce(c.name, '')), ' ', 1),
    'services', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', s.id, 'component', s.component, 'label', s.service_label,
               'done', s.done, 'approval', s.approval)
             order by s.created_at)
      from public.service_items s where s.vehicle_id = v.id
    ), '[]'::jsonb),
    'events', coalesce((
      select jsonb_agg(jsonb_build_object('status', e.status, 'note', e.note, 'at', e.created_at)
                       order by e.created_at)
      from public.vehicle_events e where e.vehicle_id = v.id
    ), '[]'::jsonb),
    'photos', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', p.id,
               'path', p.storage_path,
               'at', p.created_at,
               'pins', coalesce((
                 select jsonb_agg(jsonb_build_object('x', a.x_pct, 'y', a.y_pct, 'text', a.text) order by a.created_at)
                 from public.annotations a where a.photo_id = p.id
               ), '[]'::jsonb)
             ) order by p.created_at)
      from public.photos p where p.vehicle_id = v.id
    ), '[]'::jsonb)
  )
  from public.vehicles v
  left join public.customers c on c.id = v.customer_id
  where v.public_id = p_public_id;
$$;
revoke execute on function public.get_tracking(uuid) from public;
grant execute on function public.get_tracking(uuid) to anon, authenticated;
