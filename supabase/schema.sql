-- CAPORALES SAN SIMON ORURO — esquema inicial para Supabase
-- Ejecuta este archivo en Supabase > SQL Editor SOLO en un proyecto nuevo.
-- No insertes datos reales hasta revisar aviso de privacidad, consentimiento y permisos.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role text not null default 'member' check (role in ('general_admin','filial_coordinator','member')),
  filial text check (filial is null or filial in ('Madrid','Bilbao','Valencia','Barcelona')),
  created_at timestamptz not null default now()
);

create table if not exists public.registration_requests (
  id uuid primary key default gen_random_uuid(),
  submitted_by uuid not null references auth.users(id) on delete cascade,
  full_name text not null,
  dni text not null,
  signature_name text not null,
  birth_date date not null,
  clothing_size text not null check (clothing_size in ('XS','S','M','L','XL','XXL','XXXL')),
  phone text not null,
  enrollment_date date not null,
  filial text not null check (filial in ('Madrid','Bilbao','Valencia','Barcelona')),
  dance_group text not null check (dance_group in ('Tropa de Varones','Bloque de Cholitas','Filas de Figuras')),
  dance_position text not null check (dance_position in ('Guía','Primera fila','Tropa','Bloque')),
  is_minor boolean not null default false,
  guardian_name text,
  guardian_dni text,
  guardian_phone text,
  guardian_relationship text check (guardian_relationship is null or guardian_relationship in ('Madre','Padre','Tutor legal')),
  guardian_signature text,
  guardian_authorized boolean not null default false,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint minor_guardian_required check (
    (is_minor = false) or
    (guardian_name is not null and guardian_dni is not null and guardian_phone is not null
     and guardian_relationship is not null and guardian_signature is not null and guardian_authorized = true)
  )
);

alter table public.profiles enable row level security;
alter table public.registration_requests enable row level security;

-- Helpers SECURITY DEFINER evitan recursión de políticas RLS.
create or replace function public.current_user_role()
returns text language sql stable security definer set search_path = public
as $$ select role from public.profiles where id = auth.uid() $$;

create or replace function public.current_user_filial()
returns text language sql stable security definer set search_path = public
as $$ select filial from public.profiles where id = auth.uid() $$;

create policy "profile read self or admin or same filial coordinator"
on public.profiles for select to authenticated
using (
  id = auth.uid()
  or public.current_user_role() = 'general_admin'
  or (public.current_user_role() = 'filial_coordinator' and filial = public.current_user_filial())
);

-- No se permite que el usuario cambie su propio rol o filial desde la app.
-- Los cambios de rol/permisos se realizan desde el panel seguro del proyecto.

create policy "registration insert own request"
on public.registration_requests for insert to authenticated
with check (submitted_by = auth.uid());

create policy "registration read own or authorized coordinator"
on public.registration_requests for select to authenticated
using (
  submitted_by = auth.uid()
  or public.current_user_role() = 'general_admin'
  or (public.current_user_role() = 'filial_coordinator' and filial = public.current_user_filial())
);

create policy "registration update authorized coordinator"
on public.registration_requests for update to authenticated
using (
  public.current_user_role() = 'general_admin'
  or (public.current_user_role() = 'filial_coordinator' and filial = public.current_user_filial())
)
with check (
  public.current_user_role() = 'general_admin'
  or (public.current_user_role() = 'filial_coordinator' and filial = public.current_user_filial())
);

-- Importante: NO habilitar borrado general ni dar permisos de administrador desde el formulario público.
-- El primer usuario general_admin y los coordinadores deben asignarse manualmente desde el panel
-- de Supabase después de verificar la identidad del usuario.
