-- 0010: técnicos y lavadores (solo nombres, sin cuenta), técnico por servicio,
-- lavador por lavado y firmas del cliente al recibir y al entregar.

-- ---------- Personal del taller ----------
create table public.workers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 80),
  trade text not null check (trade in ('tecnico', 'lavador')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.workers enable row level security;

create policy "Personal activo ve el personal"
  on public.workers for select to authenticated
  using ((select private.is_staff()));
create policy "Admin agrega personal"
  on public.workers for insert to authenticated
  with check ((select private.is_admin()));
create policy "Admin edita personal"
  on public.workers for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- ---------- Técnico por servicio ----------
alter table public.service_items
  add column technician_id uuid references public.workers (id) on delete set null,
  add column done_at timestamptz;
create index service_items_technician_idx on public.service_items (technician_id);

-- ---------- Lavador por lavado ----------
alter table public.wash_orders
  add column washer_id uuid references public.workers (id) on delete set null;
create index wash_orders_washer_idx on public.wash_orders (washer_id);

-- ---------- Firmas del cliente ----------
create table public.vehicle_signatures (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references public.vehicles (id) on delete cascade,
  kind text not null check (kind in ('recepcion', 'entrega')),
  signer_name text not null check (char_length(btrim(signer_name)) between 1 and 80),
  -- La firma es un dibujo PNG pequeño guardado como texto.
  image text not null check (image like 'data:image/png;base64,%' and char_length(image) <= 400000),
  signed_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create index vehicle_signatures_vehicle_idx on public.vehicle_signatures (vehicle_id, created_at desc);
create index vehicle_signatures_signed_by_idx on public.vehicle_signatures (signed_by);
alter table public.vehicle_signatures enable row level security;

create policy "Personal activo ve firmas"
  on public.vehicle_signatures for select to authenticated
  using ((select private.is_staff()));
-- Una firma no se puede editar ni borrar: solo agregar.
create policy "Personal activo guarda firmas"
  on public.vehicle_signatures for insert to authenticated
  with check ((select private.is_staff()) and signed_by = (select auth.uid()));

-- ---------- Registro de actividad ----------
alter table public.activity_logs drop constraint activity_logs_target_type_check;
alter table public.activity_logs add constraint activity_logs_target_type_check
  check (target_type in ('vehicle', 'customer', 'photo', 'annotation', 'user', 'wash', 'combo', 'worker'));

create or replace function private.trg_staff_work_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_placa text;
  v_name text;
begin
  if tg_table_name = 'workers' then
    if tg_op = 'INSERT' then
      perform private.log_activity('personal_creado', 'worker', new.id, new.name || ' (' || new.trade || ')');
    else
      perform private.log_activity('personal_editado', 'worker', new.id,
        new.name || ' (' || new.trade || ')' || case when new.active then '' else ' · desactivado' end);
    end if;
  elsif tg_table_name = 'vehicle_signatures' then
    select placa into v_placa from public.vehicles where id = new.vehicle_id;
    perform private.log_activity('firma_' || new.kind, 'vehicle', new.vehicle_id, v_placa || ': firmó ' || new.signer_name);
  elsif tg_table_name = 'service_items' then
    if new.done and not old.done then
      select placa into v_placa from public.vehicles where id = new.vehicle_id;
      select name into v_name from public.workers where id = new.technician_id;
      perform private.log_activity('servicio_hecho', 'vehicle', new.vehicle_id,
        v_placa || ': ' || new.service_label || coalesce(' · ' || v_name, ''));
    end if;
  end if;
  return new;
end;
$$;

create trigger workers_activity
  after insert or update on public.workers
  for each row execute function private.trg_staff_work_activity();
create trigger vehicle_signatures_activity
  after insert on public.vehicle_signatures
  for each row execute function private.trg_staff_work_activity();
create trigger service_items_done_activity
  after update of done on public.service_items
  for each row execute function private.trg_staff_work_activity();
