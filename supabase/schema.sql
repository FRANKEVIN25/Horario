-- ============================================================================
-- Bitácora — esquema completo.
--
-- Modelo de aislamiento: cada fila lleva user_id y Row Level Security impide
-- que una cuenta lea o escriba filas de otra. El aislamiento NO depende del
-- código del frontend: aunque alguien use la anon key con su propia sesión
-- desde fuera de la app, Postgres solo le devuelve sus propias filas.
--
-- Cómo aplicarlo: Supabase Dashboard -> SQL Editor -> pega este archivo -> Run.
-- Es idempotente: se puede volver a ejecutar entero sin romper datos.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Perfil por usuario
--    Guarda cómo quiere que le llamen y sus preferencias de estudio. El
--    asistente necesita estas preferencias para no proponerle trabajar a las
--    3 de la mañana.
-- ----------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  timezone text not null default 'America/Lima',
  -- ventana en la que el usuario acepta que le propongan trabajo, en minutos
  -- desde medianoche (480 = 08:00, 1320 = 22:00)
  day_start_min integer not null default 480,
  day_end_min integer not null default 1320,
  -- bloque mínimo de concentración: huecos más cortos no se sugieren
  min_focus_min integer not null default 45,
  -- descanso que se deja entre una clase y el bloque de estudio siguiente
  buffer_min integer not null default 15,
  study_on_sunday boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles drop constraint if exists profiles_day_window_check;
alter table public.profiles add constraint profiles_day_window_check
  check (day_start_min between 0 and 1440
     and day_end_min between 0 and 1440
     and day_end_min > day_start_min);

alter table public.profiles drop constraint if exists profiles_focus_check;
alter table public.profiles add constraint profiles_focus_check
  check (min_focus_min between 15 and 480 and buffer_min between 0 and 120);

-- ----------------------------------------------------------------------------
-- 2. Cursos
-- ----------------------------------------------------------------------------

create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  day text not null,
  start_time text not null,
  end_time text not null,
  location text not null default '',
  created_at timestamptz not null default now()
);

alter table public.courses drop constraint if exists courses_day_check;
alter table public.courses add constraint courses_day_check
  check (day in ('LUN','MAR','MIE','JUE','VIE','SAB','DOM'));

alter table public.courses drop constraint if exists courses_name_check;
alter table public.courses add constraint courses_name_check
  check (length(btrim(name)) between 1 and 120);

-- Normaliza horas guardadas antes de que existiera el CHECK ("7:00", "07:00:00",
-- con espacios). Sin esto, aplicar la restricción sobre datos ya existentes falla
-- con "check constraint is violated by some row" y toda la migración hace rollback.
update public.courses
set start_time = to_char(btrim(start_time)::time, 'HH24:MI')
where btrim(start_time) ~ '^[0-9]{1,2}:[0-9]{1,2}(:[0-9]{1,2})?$'
  and btrim(start_time) !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$';

update public.courses
set end_time = to_char(btrim(end_time)::time, 'HH24:MI')
where btrim(end_time) ~ '^[0-9]{1,2}:[0-9]{1,2}(:[0-9]{1,2})?$'
  and btrim(end_time) !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$';

-- Endereza las filas guardadas al revés (fin anterior al inicio). El formulario
-- viejo no validaba el orden, así que dejó pasar cosas como 15:00-14:00, que
-- evidentemente eran 14:00-15:00. Nota: esto NO contempla clases que cruzan la
-- medianoche, porque el CHECK de abajo tampoco las admite.
update public.courses
set start_time = end_time,
    end_time   = start_time
where end_time < start_time
  and btrim(start_time) ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
  and btrim(end_time)   ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$';

-- "HH:MM" en 24 h. Antes cualquier texto entraba, incluida una hora imposible.
alter table public.courses drop constraint if exists courses_time_format_check;
alter table public.courses add constraint courses_time_format_check
  check (start_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
     and end_time   ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
     and end_time > start_time);

-- Elimina cursos repetidos y prohíbe que vuelvan a aparecer.
--
-- El efecto de carga original insertaba el horario de ejemplo dos veces bajo
-- StrictMode, así que una cuenta podía acabar con el mismo bloque tres veces.
-- La rejilla los dibujaba en columnas paralelas (correctamente: se solapan),
-- y parecía un fallo de dibujo cuando era un fallo de datos.
--
-- Se conserva la fila más antigua de cada grupo.
delete from public.courses
where id in (
  select id from (
    select id, row_number() over (
      partition by user_id, name, day, start_time, end_time
      order by created_at, id
    ) as rn
    from public.courses
  ) t
  where rn > 1
);

-- El mismo curso, el mismo día y a la misma hora no tiene ningún significado
-- útil. Con el índice único, un doble clic o un reintento ya no puede crearlo.
create unique index if not exists courses_sin_duplicados_idx
  on public.courses(user_id, name, day, start_time, end_time);

-- ----------------------------------------------------------------------------
-- 3. Tareas
-- ----------------------------------------------------------------------------

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null,
  due_date date not null,
  due_time text not null default '23:59',
  course text not null default '',
  priority text not null default 'Media',
  done boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.tasks add column if not exists estimate_min integer not null default 60;
alter table public.tasks add column if not exists notes text not null default '';

alter table public.tasks drop constraint if exists tasks_priority_check;
alter table public.tasks add constraint tasks_priority_check
  check (priority in ('Alta','Media','Baja'));

alter table public.tasks drop constraint if exists tasks_title_check;
alter table public.tasks add constraint tasks_title_check
  check (length(btrim(title)) between 1 and 300);

alter table public.tasks drop constraint if exists tasks_estimate_min_check;
alter table public.tasks add constraint tasks_estimate_min_check
  check (estimate_min between 5 and 1440);

update public.tasks
set due_time = to_char(btrim(due_time)::time, 'HH24:MI')
where btrim(due_time) ~ '^[0-9]{1,2}:[0-9]{1,2}(:[0-9]{1,2})?$'
  and btrim(due_time) !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$';

alter table public.tasks drop constraint if exists tasks_time_format_check;
alter table public.tasks add constraint tasks_time_format_check
  check (due_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$');

-- ----------------------------------------------------------------------------
-- 4. Índices que corresponden a las consultas reales (siempre por usuario)
-- ----------------------------------------------------------------------------

create index if not exists courses_user_day_idx on public.courses(user_id, day, start_time);
create index if not exists tasks_user_due_idx   on public.tasks(user_id, done, due_date);

-- ----------------------------------------------------------------------------
-- 5. Row Level Security
--
--    `force` hace que las políticas se apliquen incluso al dueño de la tabla,
--    no solo a los roles normales. Cada política de UPDATE lleva USING y
--    WITH CHECK: sin el WITH CHECK, un usuario podría reasignar su propia fila
--    a otro user_id y colarle datos a otra cuenta.
-- ----------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.courses  enable row level security;
alter table public.tasks    enable row level security;

alter table public.profiles force row level security;
alter table public.courses  force row level security;
alter table public.tasks    force row level security;

-- profiles
drop policy if exists "profiles_select_own" on public.profiles;
drop policy if exists "profiles_insert_own" on public.profiles;
drop policy if exists "profiles_update_own" on public.profiles;

create policy "profiles_select_own" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated with check ((select auth.uid()) = id);
create policy "profiles_update_own" on public.profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
-- Sin política de DELETE a propósito: el perfil se borra en cascada al borrar
-- la cuenta, no a mano.

-- courses
drop policy if exists "courses_select_own" on public.courses;
drop policy if exists "courses_insert_own" on public.courses;
drop policy if exists "courses_update_own" on public.courses;
drop policy if exists "courses_delete_own" on public.courses;

create policy "courses_select_own" on public.courses
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "courses_insert_own" on public.courses
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "courses_update_own" on public.courses
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "courses_delete_own" on public.courses
  for delete to authenticated using ((select auth.uid()) = user_id);

-- tasks
drop policy if exists "tasks_select_own" on public.tasks;
drop policy if exists "tasks_insert_own" on public.tasks;
drop policy if exists "tasks_update_own" on public.tasks;
drop policy if exists "tasks_delete_own" on public.tasks;

create policy "tasks_select_own" on public.tasks
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "tasks_insert_own" on public.tasks
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "tasks_update_own" on public.tasks
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "tasks_delete_own" on public.tasks
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Nadie sin sesión toca estas tablas. Supabase concede permisos a `anon` por
-- defecto; aquí se los quitamos porque la app no tiene ninguna vista pública.
revoke all on public.profiles from anon;
revoke all on public.courses  from anon;
revoke all on public.tasks    from anon;

-- ----------------------------------------------------------------------------
-- 6. Creación automática del perfil al registrarse
--
--    SECURITY DEFINER porque el trigger corre durante el alta en auth.users,
--    cuando todavía no hay una sesión cuyo auth.uid() satisfaga la política de
--    INSERT. search_path fijo para que no se pueda secuestrar la función.
-- ----------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(
      nullif(btrim(new.raw_user_meta_data ->> 'display_name'), ''),
      split_part(new.email, '@', 1)
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Perfil para las cuentas que ya existían antes de esta migración.
insert into public.profiles (id, display_name)
select u.id, coalesce(nullif(btrim(u.raw_user_meta_data ->> 'display_name'), ''), split_part(u.email, '@', 1))
from auth.users u
on conflict (id) do nothing;

-- ----------------------------------------------------------------------------
-- 7. updated_at automático en profiles
-- ----------------------------------------------------------------------------

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_touch_updated_at on public.profiles;
create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute function public.touch_updated_at();

-- ----------------------------------------------------------------------------
-- 8. Vaciar el espacio propio
--
--    Borra solo las filas del usuario que llama. Se expone como RPC para que la
--    app no tenga que hacer un DELETE sin filtro y confiar en que RLS lo acote.
-- ----------------------------------------------------------------------------

create or replace function public.reset_my_workspace()
returns void
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null then
    raise exception 'Se requiere una sesión activa';
  end if;
  delete from public.tasks   where user_id = auth.uid();
  delete from public.courses where user_id = auth.uid();
end;
$$;

revoke all on function public.reset_my_workspace() from public, anon;
grant execute on function public.reset_my_workspace() to authenticated;
