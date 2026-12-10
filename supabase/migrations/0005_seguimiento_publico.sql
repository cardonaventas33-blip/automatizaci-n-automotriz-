-- Fase 4: historial de estados (línea de tiempo) y consulta pública por link secreto.

-- ============ HISTORIAL DE ESTADOS ============
create table public.vehicle_events (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references public.vehicles (id) on delete cascade,
  status text not null check (status in (
    'recibido', 'en_diagnostico', 'listo_aprobacion', 'en_reparacion', 'listo_entrega', 'entregado'
  )),
  note text not null default '' check (char_length(note) <= 300),
  actor_id uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create index vehicle_events_vehicle_idx on public.vehicle_events (vehicle_id, created_at);
create index vehicle_events_actor_idx on public.vehicle_events (actor_id);

alter table public.vehicle_events enable row level security;

create policy "Personal activo ve historial"
  on public.vehicle_events for select to authenticated
  using ((select private.is_staff()));
-- Nadie escribe directo: solo la función change_status (abajo).

-- Cambia el estado de un vehículo y deja una nota en el historial.
-- Corre con los permisos de quien la llama: las reglas de "vehicles" deciden si puede cambiarlo.
create or replace function public.change_status(p_vehicle_id uuid, p_status text, p_note text default '')
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_rows int;
begin
  if not (select private.is_staff()) then
    raise exception 'No autorizado' using errcode = '42501';
  end if;

  -- Avisa al disparador de "recibido de nuevo" que este cambio ya se anota aquí.
  perform set_config('app.status_logged', '1', true);
  update public.vehicles set status = p_status where id = p_vehicle_id;
  get diagnostics v_rows = row_count;
  perform set_config('app.status_logged', '', true);
  if v_rows = 0 then
    raise exception 'No puedes cambiar este vehículo' using errcode = '42501';
  end if;

  perform private.log_vehicle_event(p_vehicle_id, p_status, coalesce(btrim(p_note), ''));
end;
$$;

-- Escribe en el historial (privada; solo la usan change_status y receive_again).
create or replace function private.log_vehicle_event(p_vehicle_id uuid, p_status text, p_note text)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.vehicle_events (vehicle_id, status, note, actor_id)
  values (p_vehicle_id, p_status, left(p_note, 300), (select auth.uid()));
$$;
revoke execute on function private.log_vehicle_event(uuid, text, text) from public, anon;
grant execute on function private.log_vehicle_event(uuid, text, text) to authenticated;

revoke execute on function public.change_status(uuid, text, text) from public, anon;
grant execute on function public.change_status(uuid, text, text) to authenticated;

-- Al recibir de nuevo un carro, también queda en el historial.
create or replace function private.log_status_on_receive()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'recibido' and old.status is distinct from 'recibido'
     and coalesce(current_setting('app.status_logged', true), '') <> '1' then
    insert into public.vehicle_events (vehicle_id, status, note, actor_id)
    values (new.id, 'recibido', 'Vehículo recibido de nuevo en el taller', (select auth.uid()));
  end if;
  return new;
end;
$$;

create trigger vehicles_log_receive
  after update of status on public.vehicles
  for each row execute function private.log_status_on_receive();

-- ============ CONSULTA PÚBLICA (cliente sin cuenta) ============
-- Solo devuelve datos si se conoce el public_id (UUID imposible de adivinar).
-- No devuelve WhatsApp, correo ni datos del asesor.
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
    'received_at', v.created_at,
    'updated_at', v.updated_at,
    'customer_first_name', split_part(btrim(coalesce(c.name, '')), ' ', 1),
    'services', coalesce((
      select jsonb_agg(jsonb_build_object('component', s.component, 'label', s.service_label, 'done', s.done)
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
