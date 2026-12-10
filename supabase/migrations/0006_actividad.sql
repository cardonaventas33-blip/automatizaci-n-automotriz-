-- Fase 5: registro de actividad automático (lo llena la base de datos, nadie puede saltárselo)
-- y protecciones para la gestión de usuarios.

create table public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete set null default auth.uid(),
  action text not null check (char_length(action) <= 40),
  target_type text not null check (target_type in ('vehicle', 'customer', 'photo', 'annotation', 'user')),
  target_id uuid,
  detail text not null default '' check (char_length(detail) <= 300),
  created_at timestamptz not null default now()
);
create index activity_logs_created_idx on public.activity_logs (created_at desc);
create index activity_logs_actor_idx on public.activity_logs (actor_id);

alter table public.activity_logs enable row level security;

create policy "Solo admin ve la actividad"
  on public.activity_logs for select to authenticated
  using ((select private.is_admin()));
-- Sin políticas de insert/update/delete: solo escriben los disparadores de abajo.

create or replace function private.log_activity(p_action text, p_type text, p_target uuid, p_detail text)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.activity_logs (actor_id, action, target_type, target_id, detail)
  values ((select auth.uid()), p_action, p_type, p_target, left(coalesce(p_detail, ''), 300));
$$;
revoke execute on function private.log_activity(text, text, uuid, text) from public, anon, authenticated;

-- Vehículos: creado, cambio de estado, borrado
create or replace function private.trg_vehicles_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    perform private.log_activity('vehiculo_creado', 'vehicle', new.id, new.placa);
  elsif tg_op = 'UPDATE' then
    if new.status is distinct from old.status then
      perform private.log_activity('estado_cambiado', 'vehicle', new.id, new.placa || ': ' || old.status || ' → ' || new.status);
    end if;
  elsif tg_op = 'DELETE' then
    perform private.log_activity('vehiculo_borrado', 'vehicle', old.id, old.placa);
    return old;
  end if;
  return new;
end;
$$;
create trigger vehicles_activity
  after insert or update of status or delete on public.vehicles
  for each row execute function private.trg_vehicles_activity();

-- Clientes: creado
create or replace function private.trg_customers_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.log_activity('cliente_creado', 'customer', new.id, new.name);
  return new;
end;
$$;
create trigger customers_activity
  after insert on public.customers
  for each row execute function private.trg_customers_activity();

-- Fotos: subida y borrada
create or replace function private.trg_photos_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_placa text;
begin
  select placa into v_placa from public.vehicles
   where id = case when tg_op = 'DELETE' then old.vehicle_id else new.vehicle_id end;
  if tg_op = 'INSERT' then
    perform private.log_activity('foto_subida', 'photo', new.id, coalesce(v_placa, ''));
    return new;
  end if;
  perform private.log_activity('foto_borrada', 'photo', old.id, coalesce(v_placa, ''));
  return old;
end;
$$;
create trigger photos_activity
  after insert or delete on public.photos
  for each row execute function private.trg_photos_activity();

-- Marcas sobre fotos: puesta y quitada
create or replace function private.trg_annotations_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_placa text;
begin
  select v.placa into v_placa
    from public.photos p join public.vehicles v on v.id = p.vehicle_id
   where p.id = case when tg_op = 'DELETE' then old.photo_id else new.photo_id end;
  if tg_op = 'INSERT' then
    perform private.log_activity('marca_puesta', 'annotation', new.id, coalesce(v_placa, '') || ': ' || new.text);
    return new;
  end if;
  perform private.log_activity('marca_quitada', 'annotation', old.id, coalesce(v_placa, '') || ': ' || old.text);
  return old;
end;
$$;
create trigger annotations_activity
  after insert or delete on public.annotations
  for each row execute function private.trg_annotations_activity();

-- Usuarios: creado, activado/desactivado, cambio de rol o nombre.
-- Además, un admin no puede quitarse a sí mismo el acceso ni el rol de admin (para no quedarse fuera).
create or replace function private.trg_profiles_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.id = (select auth.uid()) and (not new.active or new.role <> 'admin') and old.role = 'admin' then
    raise exception 'No puedes quitarte tu propio acceso de administrador' using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger profiles_guard
  before update on public.profiles
  for each row execute function private.trg_profiles_guard();

create or replace function private.trg_profiles_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    perform private.log_activity('usuario_creado', 'user', new.id, new.email);
    return new;
  end if;
  if new.active is distinct from old.active then
    perform private.log_activity(case when new.active then 'usuario_activado' else 'usuario_desactivado' end,
                                 'user', new.id, new.email);
  end if;
  if new.role is distinct from old.role then
    perform private.log_activity('rol_cambiado', 'user', new.id, new.email || ': ' || old.role || ' → ' || new.role);
  end if;
  if new.name is distinct from old.name then
    perform private.log_activity('nombre_cambiado', 'user', new.id, new.email || ': ' || new.name);
  end if;
  return new;
end;
$$;
create trigger profiles_activity
  after insert or update on public.profiles
  for each row execute function private.trg_profiles_activity();
