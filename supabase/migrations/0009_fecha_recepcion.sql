-- 0009: fecha y hora de la recepción ACTUAL del vehículo.
-- created_at = primera vez que el carro llegó al taller (no cambia).
-- received_at = última vez que se recibió (cambia con "Recibirlo de nuevo").

alter table public.vehicles add column if not exists received_at timestamptz;

-- Carros que ya existen: la última recepción registrada en el historial, o su creación.
update public.vehicles v
set received_at = greatest(
  v.created_at,
  coalesce((select max(e.created_at) from public.vehicle_events e
            where e.vehicle_id = v.id and e.status = 'recibido'), v.created_at)
)
where v.received_at is null;

alter table public.vehicles alter column received_at set default now();
alter table public.vehicles alter column received_at set not null;

create index if not exists vehicles_received_at_idx on public.vehicles (received_at desc);

-- Recibir de nuevo: ahora también guarda la fecha y hora de esta recepción.
create or replace function public.receive_again(p_vehicle_id uuid, p_mileage int)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (select private.is_staff()) then
    raise exception 'No autorizado' using errcode = '42501';
  end if;

  update public.vehicles
  set status = 'recibido',
      mileage = coalesce(p_mileage, mileage),
      received_at = now()
  where id = p_vehicle_id
    and status = 'entregado';

  return p_vehicle_id;
end;
$$;

-- Link público: agrega last_received_at (recepción actual). received_at sigue siendo la
-- primera llegada, para que la línea de tiempo no cambie.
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
    'last_received_at', v.received_at,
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
