-- Servicios de la orden (lo que se marca en el carro 3D).

create table public.service_items (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references public.vehicles (id) on delete cascade,
  component text not null check (char_length(component) between 1 and 40),
  service text not null check (char_length(service) between 1 and 60),
  service_label text not null check (char_length(service_label) between 1 and 80),
  note text not null default '' check (char_length(note) <= 300),
  done boolean not null default false,
  created_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create index service_items_vehicle_idx on public.service_items (vehicle_id);
create index service_items_created_by_idx on public.service_items (created_by);

alter table public.service_items enable row level security;

create policy "Personal activo ve servicios"
  on public.service_items for select to authenticated
  using ((select private.is_staff()));

create policy "Personal activo agrega servicios"
  on public.service_items for insert to authenticated
  with check ((select private.is_staff()) and created_by = (select auth.uid()));

create policy "Personal activo actualiza servicios"
  on public.service_items for update to authenticated
  using ((select private.is_staff()))
  with check ((select private.is_staff()));

create policy "Personal activo quita servicios"
  on public.service_items for delete to authenticated
  using ((select private.is_staff()));

-- Recepción ahora recibe también los servicios elegidos (lista JSON).
drop function if exists public.create_reception(text, text, text, int, int, text, text, text, text);

create or replace function public.create_reception(
  p_placa text, p_brand text, p_model text, p_year int, p_mileage int, p_body_type text,
  p_customer_name text, p_customer_whatsapp text, p_customer_email text,
  p_items jsonb default '[]'::jsonb
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_customer_id uuid;
  v_vehicle_id uuid;
begin
  if not (select private.is_staff()) then
    raise exception 'No autorizado' using errcode = '42501';
  end if;

  select id into v_customer_id
  from public.customers
  where whatsapp = p_customer_whatsapp
  order by created_at
  limit 1;

  if v_customer_id is null then
    insert into public.customers (name, whatsapp, email, created_by)
    values (p_customer_name, p_customer_whatsapp, nullif(p_customer_email, ''), (select auth.uid()))
    returning id into v_customer_id;
  end if;

  insert into public.vehicles (placa, brand, model, year, mileage, body_type, customer_id, created_by)
  values (p_placa, p_brand, p_model, p_year, p_mileage, p_body_type, v_customer_id, (select auth.uid()))
  returning id into v_vehicle_id;

  insert into public.service_items (vehicle_id, component, service, service_label, note, created_by)
  select v_vehicle_id, i ->> 'component', i ->> 'service', i ->> 'label', coalesce(i ->> 'note', ''), (select auth.uid())
  from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) as i;

  return v_vehicle_id;
end;
$$;

revoke execute on function public.create_reception(text, text, text, int, int, text, text, text, text, jsonb) from anon, public;
grant execute on function public.create_reception(text, text, text, int, int, text, text, text, text, jsonb) to authenticated;
