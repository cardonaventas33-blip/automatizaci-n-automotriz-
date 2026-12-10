-- Fase 2: recepción rápida.
-- create_reception: crea (o reutiliza por WhatsApp) el cliente y crea el vehículo en un solo paso.
-- receive_again: vuelve a recibir un vehículo que ya existe (cualquier asesor activo puede hacerlo).

create or replace function public.create_reception(
  p_placa text,
  p_brand text,
  p_model text,
  p_year int,
  p_mileage int,
  p_body_type text,
  p_customer_name text,
  p_customer_whatsapp text,
  p_customer_email text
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

  return v_vehicle_id;
end;
$$;

revoke execute on function public.create_reception(text, text, text, int, int, text, text, text, text) from anon, public;
grant execute on function public.create_reception(text, text, text, int, int, text, text, text, text) to authenticated;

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
      mileage = coalesce(p_mileage, mileage)
  where id = p_vehicle_id
    and status = 'entregado';

  return p_vehicle_id;
end;
$$;

revoke execute on function public.receive_again(uuid, int) from anon, public;
grant execute on function public.receive_again(uuid, int) to authenticated;
