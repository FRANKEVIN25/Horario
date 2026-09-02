# Bitácora

Horario semanal y gestor de tareas con un asistente por voz que analiza tus huecos libres y te dice cuándo trabajar cada cosa. React + Vite + Tailwind CSS 4, con Supabase (Auth + Postgres) para el login y la persistencia.

**Demo:** https://frankevin25.github.io/Horario/

## Funcionalidad

- Login, registro y recuperación de contraseña por correo.
- **Espacio privado por cuenta.** Cada usuario ve solo sus cursos y sus tareas; el aislamiento lo garantiza Row Level Security en Postgres, no el código del frontend.
- Vista semanal (lunes a domingo) con los cursos ubicados por día y hora, solapes en columnas paralelas y línea de "ahora" sobre el día actual. En móvil, agenda de un día a ancho completo.
- Franja "Ahora / A continuación": qué clase tienes, cuánto le queda y cuál sigue.
- Alta, edición y borrado de cursos, con aviso cuando un bloque nuevo choca con otro.
- Tareas con fecha/hora límite, curso asociado, prioridad y estimación de duración.
- Panel de fechas límite que separa vencidas, urgentes (< 24 h) y próximas (< 3 días).
- **Plan sugerido**: reparte tus tareas pendientes en tus huecos libres reales, respetando tu jornada y tus plazos, y avisa de lo que no cabe.
- **Asistente por voz.** Le hablas o le escribes y te dice qué huecos tienes, qué es lo más urgente y en qué horario conviene trabajar cada tarea. El reconocimiento y la síntesis de voz corren en el navegador: no se envía audio a ningún servicio.
- Modo claro y oscuro.

## Estructura

```
src/
├── lib/          reglas de dominio puras, sin React ni red
│   ├── time.js       minutos desde medianoche, formatos, fechas locales
│   ├── schedule.js   validación, rango de la rejilla, solapes, ahora/siguiente
│   ├── tasks.js      estado de una tarea, orden, etiquetas relativas
│   ├── planner.js    huecos libres, carga por día, plan sugerido
│   ├── constants.js  días, paleta, colores por curso
│   └── supabase.js   cliente y traducción de errores
├── api/          acceso a datos (courses, tasks, profile) y al asistente
├── hooks/        estado (useSession, useWorkspace, useProfile, usePlanner,
│                 useNow, useTheme, useToast, useSpeech, useMediaQuery)
├── components/   UI reutilizable (Modal, Toast, EmptyState, Spinner, AppHeader)
├── features/     auth / schedule / tasks / planner / assistant / settings
├── data/         horario de ejemplo, opcional
└── styles/       design tokens y utilidades
```

La regla que mantiene esto ordenado: `lib/` no importa React ni Supabase, `api/` no importa React, y los componentes no hablan directamente con Supabase — pasan por `api/` a través de un hook.

## Aislamiento entre usuarios

Cada fila de `courses` y `tasks` lleva un `user_id`, y las políticas de Row Level Security solo dejan leer y escribir filas propias:

- Las tablas usan `force row level security`, así que las políticas aplican incluso al dueño de la tabla.
- Las políticas de `UPDATE` llevan `USING` **y** `WITH CHECK`: sin el segundo, una cuenta podría reasignar una fila suya a otro `user_id` y colarle datos a otra persona.
- El rol `anon` no tiene permisos sobre estas tablas: sin sesión no hay lectura posible.
- La app envía el `user_id` explícito en cada escritura en vez de confiar en el `DEFAULT auth.uid()` de la columna.

En la práctica: si alguien se registra con otro correo, entra a un espacio completamente vacío y nada de lo que cree es visible para ti, ni al revés.

## Configuración de Supabase

1. Crea un proyecto en [supabase.com](https://supabase.com).
2. En **SQL Editor**, pega y ejecuta [supabase/schema.sql](supabase/schema.sql). Crea las tablas, los índices, las políticas de RLS y el trigger que da de alta el perfil de cada usuario nuevo. El archivo es idempotente: puedes volver a ejecutarlo entero cuando cambie.
3. Comprueba que quedó bien: pega [supabase/verify.sql](supabase/verify.sql) en el SQL Editor. No modifica nada, solo lee el catálogo de Postgres y marca OK o REVISAR en cada punto.
4. En **Settings → API**, copia la **Project URL** y la key **anon / public** (es segura de exponer en el frontend; RLS es lo que protege los datos).
5. En **Authentication → URL Configuration**, agrega la URL de despliegue (`https://frankevin25.github.io/Horario/`) como Site URL y como Redirect URL, para que los correos de confirmación y de recuperación vuelvan a la app.

## Desarrollo local

```bash
cp .env.example .env.local   # completa con tu Project URL y anon key
npm install
npm run dev
```

## El asistente

La clave de Gemini **no** va en el `.env`: acabaría en el bundle público. Se guarda como secreto del proyecto Supabase, y la app solo habla con una Edge Function que exige sesión iniciada.

```bash
npx supabase login
npx supabase link --project-ref TU_PROJECT_REF
npx supabase secrets set GEMINI_API_KEY=tu_clave   # aistudio.google.com/apikey
npx supabase functions deploy ai-coach
```

Los detalles están en [supabase/functions/README.md](supabase/functions/README.md).

Lo importante del diseño: **el modelo no calcula horarios.** Los huecos libres y el plan los resuelve [src/lib/planner.js](src/lib/planner.js) con aritmética sobre tu horario real, y llegan ya resueltos como contexto. El modelo solo los pone en palabras. Un modelo de lenguaje razonando por su cuenta sobre horas inventa huecos que no existen.

## Build de producción

```bash
npm run build
npm run preview
```

## Stack

- [React 18](https://react.dev/) + [Vite 5](https://vitejs.dev/)
- [Tailwind CSS 4](https://tailwindcss.com/) vía `@tailwindcss/vite`
- [Supabase](https://supabase.com/) — Auth, Postgres con RLS y Edge Functions
- [Google Gemini](https://ai.google.dev/) para el asistente, tras la Edge Function
- Web Speech API del navegador para la voz (sin dependencias ni claves)
- [lucide-react](https://lucide.dev/) para los íconos

## Despliegue

[.github/workflows/deploy.yml](.github/workflows/deploy.yml) compila y publica en GitHub Pages en cada push a `main`. Las credenciales se inyectan desde los *secrets* del repositorio (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`), configurables en **Settings → Secrets and variables → Actions**.

Las Edge Functions se despliegan aparte, con `npx supabase functions deploy`.
