-- ============================================================================
-- Comprobación posterior a schema.sql.
--
-- No modifica nada: solo lee el catálogo de Postgres y devuelve una tabla que
-- dice OK o REVISAR en cada punto.
--
-- Es UNA sola consulta a propósito: el SQL Editor de Supabase solo muestra el
-- resultado de la última sentencia, así que un archivo con varios SELECT
-- separados ejecutaría todo pero solo dejaría ver el último.
--
-- Cómo usarlo: SQL Editor -> pega este archivo -> Run. Todas las filas deben
-- salir en OK.
-- ============================================================================

select comprobacion, resultado, estado
from (

  -- Row Level Security activo Y forzado en las tres tablas.
  -- (relforcerowsecurity vive en pg_class, no en la vista pg_tables.)
  select
    1 as orden,
    'RLS · ' || c.relname as comprobacion,
    'activo=' || c.relrowsecurity::text || '  forzado=' || c.relforcerowsecurity::text as resultado,
    case when c.relrowsecurity and c.relforcerowsecurity then 'OK' else 'REVISAR' end as estado
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public'
    and c.relkind = 'r'
    and c.relname in ('profiles', 'courses', 'tasks')

  union all

  -- Número de políticas por tabla. profiles no tiene DELETE a propósito: el
  -- perfil se borra en cascada con la cuenta, no a mano.
  select
    2,
    'Políticas · ' || p.tablename,
    count(*)::text || ' políticas',
    case
      when p.tablename = 'profiles' and count(*) = 3 then 'OK'
      when p.tablename in ('courses', 'tasks') and count(*) = 4 then 'OK'
      else 'REVISAR'
    end
  from pg_policies p
  where p.schemaname = 'public'
    and p.tablename in ('profiles', 'courses', 'tasks')
  group by p.tablename

  union all

  -- Columnas que la app necesita y que el esquema original no tenía. Si faltan,
  -- falla al guardar tareas o preferencias.
  select
    3,
    'Columnas nuevas',
    count(*)::text || ' de 7',
    case when count(*) = 7 then 'OK' else 'REVISAR' end
  from information_schema.columns
  where table_schema = 'public'
    and (
      (table_name = 'tasks' and column_name in ('estimate_min', 'notes'))
      or (table_name = 'profiles' and column_name in
          ('day_start_min', 'day_end_min', 'min_focus_min', 'buffer_min', 'study_on_sunday'))
    )

  union all

  -- El trigger que da de alta el perfil de cada usuario nuevo.
  select
    4,
    'Trigger de perfil',
    'on_auth_user_created',
    case when exists (
      select 1 from pg_trigger
      where tgname = 'on_auth_user_created' and not tgisinternal
    ) then 'OK' else 'FALTA' end

  union all

  -- El RPC que vacía el espacio propio desde Ajustes.
  select
    5,
    'Función de vaciado',
    'reset_my_workspace',
    case when exists (
      select 1 from pg_proc pr
      join pg_namespace ns on ns.oid = pr.pronamespace
      where ns.nspname = 'public' and pr.proname = 'reset_my_workspace'
    ) then 'OK' else 'FALTA' end

  union all

  -- Cuentas anteriores a la migración: el trigger solo actúa en altas nuevas,
  -- por eso el schema hace un backfill.
  select
    6,
    'Cuentas sin perfil',
    count(*)::text,
    case when count(*) = 0 then 'OK' else 'REVISAR' end
  from auth.users u
  left join public.profiles pf on pf.id = u.id
  where pf.id is null

  union all

  -- Con el CHECK puesto esto no puede ser otra cosa que 0, pero confirma que la
  -- reparación de las horas invertidas se aplicó.
  select
    7,
    'Cursos con horas inválidas',
    count(*)::text,
    case when count(*) = 0 then 'OK' else 'REVISAR' end
  from public.courses
  where end_time <= start_time
     or btrim(start_time) !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
     or btrim(end_time)   !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'

) t
order by orden, comprobacion;
