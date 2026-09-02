-- Bitácora: esquema de cursos y tareas.
-- Cada fila pertenece a un usuario (user_id = auth.uid()) y Row Level Security
-- impide que un usuario vea o modifique filas de otro usuario.
--
-- Cómo aplicarlo: Supabase Dashboard -> SQL Editor -> pega este archivo -> Run.

create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  day text not null check (day in ('LUN','MAR','MIE','JUE','VIE','SAB')),
  start_time text not null,
  end_time text not null,
  location text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null,
  due_date date not null,
  due_time text not null default '23:59',
  course text not null default '',
  priority text not null default 'Media' check (priority in ('Alta','Media','Baja')),
  done boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists courses_user_id_idx on public.courses(user_id);
create index if not exists tasks_user_id_idx on public.tasks(user_id);

alter table public.courses enable row level security;
alter table public.tasks enable row level security;

drop policy if exists "courses_select_own" on public.courses;
drop policy if exists "courses_insert_own" on public.courses;
drop policy if exists "courses_update_own" on public.courses;
drop policy if exists "courses_delete_own" on public.courses;

create policy "courses_select_own" on public.courses for select using (auth.uid() = user_id);
create policy "courses_insert_own" on public.courses for insert with check (auth.uid() = user_id);
create policy "courses_update_own" on public.courses for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "courses_delete_own" on public.courses for delete using (auth.uid() = user_id);

drop policy if exists "tasks_select_own" on public.tasks;
drop policy if exists "tasks_insert_own" on public.tasks;
drop policy if exists "tasks_update_own" on public.tasks;
drop policy if exists "tasks_delete_own" on public.tasks;

create policy "tasks_select_own" on public.tasks for select using (auth.uid() = user_id);
create policy "tasks_insert_own" on public.tasks for insert with check (auth.uid() = user_id);
create policy "tasks_update_own" on public.tasks for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "tasks_delete_own" on public.tasks for delete using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- Migración 2026-09: columnas que necesita el asistente para planificar, y el
-- domingo como día válido. Es idempotente: se puede volver a ejecutar el
-- archivo completo sin romper nada.
-- ---------------------------------------------------------------------------

-- Cuánto cree el usuario que le tomará la tarea. Sin esto el asistente no puede
-- decidir en qué hueco libre cabe cada cosa.
alter table public.tasks add column if not exists estimate_min integer not null default 60;
alter table public.tasks add column if not exists notes text not null default '';

alter table public.tasks drop constraint if exists tasks_estimate_min_check;
alter table public.tasks add constraint tasks_estimate_min_check check (estimate_min between 5 and 1440);

-- El check original solo aceptaba LUN..SAB, así que un curso el domingo fallaba.
alter table public.courses drop constraint if exists courses_day_check;
alter table public.courses add constraint courses_day_check
  check (day in ('LUN','MAR','MIE','JUE','VIE','SAB','DOM'));

-- Índices para las consultas reales de la app (siempre se filtra por usuario).
create index if not exists tasks_user_due_idx on public.tasks(user_id, due_date);
create index if not exists courses_user_day_idx on public.courses(user_id, day, start_time);
