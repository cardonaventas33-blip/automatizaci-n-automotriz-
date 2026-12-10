-- Fase 1: perfiles (asesores/admin), clientes y vehículos con RLS.

-- Funciones de ayuda en un esquema privado (no expuesto por la API)
create schema if not exists private;

-- ============ PERFILES ============
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  name text not null default '',
  role text not null default 'asesor' check (role in ('asesor', 'admin')),
  active boolean not null default false,
  created_at timestamptz not null default now()
);
comment on table public.profiles is 'Asesores y administradores. Nuevos usuarios quedan inactivos hasta que un admin los active.';

create or replace function private.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and active
  );
$$;

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and active and role = 'admin'
  );
$$;

grant usage on schema private to authenticated;
grant execute on function private.is_staff() to authenticated;
grant execute on function private.is_admin() to authenticated;
revoke execute on function private.is_staff() from anon, public;
revoke execute on function private.is_admin() from anon, public;

-- Crear el perfil automáticamente cuando se crea un usuario en Auth
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, name)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'name', split_part(coalesce(new.email, ''), '@', 1))
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

alter table public.profiles enable row level security;

create policy "Ver mi perfil o todos si soy admin"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()));

create policy "Solo admin cambia perfiles"
  on public.profiles for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- ============ CLIENTES ============
create table public.customers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  whatsapp text not null check (whatsapp ~ '^\+?[0-9]{7,15}$'),
  email text check (email is null or email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  created_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create index customers_created_by_idx on public.customers (created_by);
create index customers_whatsapp_idx on public.customers (whatsapp);

alter table public.customers enable row level security;

create policy "Personal activo ve clientes"
  on public.customers for select to authenticated
  using ((select private.is_staff()));

create policy "Personal activo crea clientes"
  on public.customers for insert to authenticated
  with check ((select private.is_staff()) and created_by = (select auth.uid()));

create policy "Personal activo edita clientes"
  on public.customers for update to authenticated
  using ((select private.is_staff()))
  with check ((select private.is_staff()));

create policy "Solo admin borra clientes"
  on public.customers for delete to authenticated
  using ((select private.is_admin()));

-- ============ VEHÍCULOS ============
create table public.vehicles (
  id uuid primary key default gen_random_uuid(),
  placa text not null unique check (placa ~ '^[A-Z0-9]{4,8}$'),
  brand text not null default '' check (char_length(brand) <= 60),
  model text not null default '' check (char_length(model) <= 60),
  year int check (year is null or year between 1950 and 2100),
  mileage int check (mileage is null or mileage >= 0),
  body_type text not null default '' check (char_length(body_type) <= 40),
  customer_id uuid references public.customers (id) on delete set null,
  status text not null default 'recibido' check (status in (
    'recibido', 'en_diagnostico', 'listo_aprobacion', 'en_reparacion', 'listo_entrega', 'entregado'
  )),
  public_id uuid not null unique default gen_random_uuid(),
  created_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index vehicles_customer_idx on public.vehicles (customer_id);
create index vehicles_created_by_idx on public.vehicles (created_by);
create index vehicles_status_idx on public.vehicles (status);

create or replace function private.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger vehicles_touch
  before update on public.vehicles
  for each row execute function private.touch_updated_at();

alter table public.vehicles enable row level security;

create policy "Personal activo ve vehículos"
  on public.vehicles for select to authenticated
  using ((select private.is_staff()));

create policy "Personal activo crea vehículos"
  on public.vehicles for insert to authenticated
  with check ((select private.is_staff()) and created_by = (select auth.uid()));

create policy "Creador o admin edita vehículos"
  on public.vehicles for update to authenticated
  using ((select private.is_staff()) and (created_by = (select auth.uid()) or (select private.is_admin())))
  with check ((select private.is_staff()) and (created_by = (select auth.uid()) or (select private.is_admin())));

create policy "Solo admin borra vehículos"
  on public.vehicles for delete to authenticated
  using ((select private.is_admin()));
