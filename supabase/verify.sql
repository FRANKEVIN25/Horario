-- ============================================================================
-- Comprobación posterior a schema.sql.
--
-- No modifica nada: solo lee el catálogo de Postgres y dice si la migración
-- quedó bien aplicada. Pégalo entero en el SQL Editor y dale Run.
-- ============================================================================

-- 1. Row Level Security en las tres tablas.
--    (relforcerowsecurity vive en pg_class, no en pg_tables.)
select
  c.relname                                        as tabla,
  c.relrowsecurity                                 as rls_activo,
  c.relforcerowsecurity                            as rls_forzado,
  case when c.relrowsecurity and c.relforcerowsecurity
       then 'OK' else 'REVISAR' end                as veredicto
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relkind = 'r'
  and c.relname in ('profiles', 'courses', 'tasks')
order by c.relname;
-- Esperado: 3 filas, rls_activo y rls_forzado en true, veredicto OK.


-- 2. Políticas creadas por tabla.
select
  tablename                                        as tabla,
  count(*)                                         as politicas,
  case
    when tablename = 'profiles' and count(*) = 3 then 'OK'
    when tablename in ('courses','tasks') and count(*) = 4 then 'OK'
    else 'REVISAR'
  end                                              as veredicto
from pg_policies
where schemaname = 'public'
group by tablename
order by tablename;
-- Esperado: courses 4, tasks 4, profiles 3 (profiles no tiene DELETE a propósito).


-- 3. Columnas que la app necesita y que el esquema original no tenía.
select
  table_name                                       as tabla,
  column_name                                      as columna,
  data_type                                        as tipo
from information_schema.columns
where table_schema = 'public'
  and (
    (table_name = 'tasks'    and column_name in ('estimate_min', 'notes'))
    or (table_name = 'profiles' and column_name in ('day_start_min', 'day_end_min', 'min_focus_min', 'buffer_min', 'study_on_sunday'))
  )
order by table_name, column_name;
-- Esperado: 7 filas. Si faltan, la app fallará al guardar tareas o preferencias.


-- 4. Trigger que crea el perfil de cada usuario nuevo, y el RPC de vaciado.
select
  'trigger on_auth_user_created' as objeto,
  case when exists (
    select 1 from pg_trigger where tgname = 'on_auth_user_created' and not tgisinternal
  ) then 'OK' else 'FALTA' end   as estado
union all
select
  'function reset_my_workspace',
  case when exists (
    select 1 from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'reset_my_workspace'
  ) then 'OK' else 'FALTA' end;
-- Esperado: las dos en OK.


-- 5. Que tu propio perfil exista (el trigger solo actúa en altas nuevas; el
--    schema hace un backfill para las cuentas anteriores).
select
  u.email,
  case when p.id is null then 'SIN PERFIL' else 'OK' end as estado
from auth.users u
left join public.profiles p on p.id = u.id
order by u.created_at;
-- Esperado: todas las cuentas en OK.


-- 6. Que no queden cursos con horas inconsistentes.
select count(*) as cursos_con_horas_invalidas
from public.courses
where end_time <= start_time
   or btrim(start_time) !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
   or btrim(end_time)   !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$';
-- Esperado: 0. Si el CHECK está puesto, no puede ser otra cosa.
