-- Fase 3: fotos del vehículo y pines (anotaciones) sobre cada foto.

-- ============ ALMACÉN DE FOTOS (privado) ============
-- Ruta de cada archivo: <id del vehículo>/<id de la foto>.jpg
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('vehicle-photos', 'vehicle-photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "Personal activo ve fotos del taller"
  on storage.objects for select to authenticated
  using (bucket_id = 'vehicle-photos' and (select private.is_staff()));

create policy "Personal activo sube fotos del taller"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'vehicle-photos' and (select private.is_staff()));

create policy "Autor o admin borra fotos del taller"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'vehicle-photos'
    and (select private.is_staff())
    and (owner_id = (select auth.uid())::text or (select private.is_admin()))
  );

-- ============ FOTOS ============
create table public.photos (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references public.vehicles (id) on delete cascade,
  storage_path text not null unique
    check (storage_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png|webp)$'),
  taken_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  -- La foto debe estar guardada en la carpeta de su propio vehículo.
  constraint photos_path_matches_vehicle check (split_part(storage_path, '/', 1) = vehicle_id::text)
);
create index photos_vehicle_idx on public.photos (vehicle_id, created_at);
create index photos_taken_by_idx on public.photos (taken_by);

alter table public.photos enable row level security;

create policy "Personal activo ve fotos"
  on public.photos for select to authenticated
  using ((select private.is_staff()));

create policy "Personal activo registra fotos"
  on public.photos for insert to authenticated
  with check ((select private.is_staff()) and taken_by = (select auth.uid()));

create policy "Autor o admin borra fotos"
  on public.photos for delete to authenticated
  using ((select private.is_staff()) and (taken_by = (select auth.uid()) or (select private.is_admin())));

-- ============ PINES SOBRE LAS FOTOS ============
create table public.annotations (
  id uuid primary key default gen_random_uuid(),
  photo_id uuid not null references public.photos (id) on delete cascade,
  x_pct real not null check (x_pct between 0 and 100),
  y_pct real not null check (y_pct between 0 and 100),
  text text not null check (char_length(btrim(text)) between 1 and 200),
  author_id uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create index annotations_photo_idx on public.annotations (photo_id);
create index annotations_author_idx on public.annotations (author_id);

alter table public.annotations enable row level security;

create policy "Personal activo ve pines"
  on public.annotations for select to authenticated
  using ((select private.is_staff()));

create policy "Personal activo pone pines"
  on public.annotations for insert to authenticated
  with check ((select private.is_staff()) and author_id = (select auth.uid()));

create policy "Autor o admin quita pines"
  on public.annotations for delete to authenticated
  using ((select private.is_staff()) and (author_id = (select auth.uid()) or (select private.is_admin())));
