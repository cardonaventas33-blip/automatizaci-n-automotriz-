-- Pestaña Lavado: combos con precio (los edita el admin) y lavados del día.

create table public.wash_combos (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 60),
  description text not null default '' check (char_length(description) <= 200),
  price integer not null check (price between 0 and 10000000),
  active boolean not null default true,
  sort integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.wash_combos enable row level security;

create policy "Personal activo ve combos"
  on public.wash_combos for select to authenticated
  using ((select private.is_staff()));

create policy "Admin crea combos"
  on public.wash_combos for insert to authenticated
  with check ((select private.is_admin()));

create policy "Admin edita combos"
  on public.wash_combos for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

insert into public.wash_combos (name, description, price, sort) values
  ('Lavada sencilla', 'Lavado exterior', 25000, 1),
  ('Combo 1', 'Lavada y brillada con silicona', 50000, 2),
  ('Combo 2', 'Por definir', 70000, 3);

create table public.wash_orders (
  id uuid primary key default gen_random_uuid(),
  placa text not null check (placa ~ '^[A-Z0-9]{4,8}$'),
  customer_name text not null default '' check (char_length(customer_name) <= 80),
  whatsapp text not null default '' check (whatsapp ~ '^[0-9]{0,15}$'),
  combo_id uuid references public.wash_combos (id) on delete set null,
  -- Se copian nombre y precio para que el historial no cambie si luego editas el combo.
  combo_name text not null check (char_length(combo_name) between 1 and 60),
  price integer not null check (price between 0 and 10000000),
  status text not null default 'en_espera' check (status in ('en_espera', 'lavando', 'listo', 'entregado')),
  note text not null default '' check (char_length(note) <= 200),
  created_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create index wash_orders_created_idx on public.wash_orders (created_at desc);
create index wash_orders_combo_idx on public.wash_orders (combo_id);
create index wash_orders_created_by_idx on public.wash_orders (created_by);

alter table public.wash_orders enable row level security;

create policy "Personal activo ve lavados"
  on public.wash_orders for select to authenticated
  using ((select private.is_staff()));

create policy "Personal activo registra lavados"
  on public.wash_orders for insert to authenticated
  with check ((select private.is_staff()) and created_by = (select auth.uid()));

create policy "Personal activo actualiza lavados"
  on public.wash_orders for update to authenticated
  using ((select private.is_staff()))
  with check ((select private.is_staff()));

-- Registro de actividad
alter table public.activity_logs drop constraint activity_logs_target_type_check;
alter table public.activity_logs add constraint activity_logs_target_type_check
  check (target_type in ('vehicle', 'customer', 'photo', 'annotation', 'user', 'wash', 'combo'));

create or replace function private.trg_wash_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_table_name = 'wash_orders' then
    if tg_op = 'INSERT' then
      perform private.log_activity('lavado_creado', 'wash', new.id, new.placa || ': ' || new.combo_name || ' $' || new.price);
    elsif new.status is distinct from old.status then
      perform private.log_activity('lavado_estado', 'wash', new.id, new.placa || ': ' || old.status || ' → ' || new.status);
    end if;
  else
    if tg_op = 'INSERT' then
      perform private.log_activity('combo_creado', 'combo', new.id, new.name || ' $' || new.price);
    else
      perform private.log_activity('combo_editado', 'combo', new.id, new.name || ' $' || new.price || case when new.active then '' else ' (oculto)' end);
    end if;
  end if;
  return new;
end;
$$;

create trigger wash_orders_activity
  after insert or update of status on public.wash_orders
  for each row execute function private.trg_wash_activity();

create trigger wash_combos_activity
  after insert or update on public.wash_combos
  for each row execute function private.trg_wash_activity();
