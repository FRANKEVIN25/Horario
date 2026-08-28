# Bitácora

Horario semanal y lista de tareas con fechas límite, hecho con React + Vite + Tailwind CSS. Cada usuario inicia sesión con su correo y contraseña (Supabase Auth), y sus cursos/tareas se guardan en una base de datos Postgres (Supabase) protegida por Row Level Security — accesibles desde cualquier dispositivo con esas credenciales.

**Demo:** https://frankevin25.github.io/bitacora-horario/

## Funcionalidad

- Login / registro con correo y contraseña.
- Datos por usuario, sincronizados en la nube (no locales): mismos cursos y tareas en cualquier dispositivo.
- Vista semanal (lunes a sábado) con los cursos ubicados por día y hora.
- Alta, edición y borrado de cursos (nombre, día, horario, ubicación).
- Lista de tareas con fecha/hora límite, curso asociado y prioridad.
- Panel de "fechas límite" que resalta tareas vencidas, urgentes (< 24 h) y próximas (< 3 días).
- Línea de "ahora" sobre el horario del día actual.

## Configuración de Supabase (una sola vez)

1. Crea un proyecto en [supabase.com](https://supabase.com).
2. En **SQL Editor**, pega y ejecuta [supabase/schema.sql](supabase/schema.sql) — crea las tablas `courses`/`tasks` y las políticas de Row Level Security (cada usuario solo ve sus propias filas).
3. En **Settings → API**, copia la **Project URL** y la key **anon / public** (segura de exponer en el frontend).
4. En **Authentication → URL Configuration**, agrega la URL de despliegue (p. ej. `https://frankevin25.github.io/bitacora-horario/`) como Site URL / Redirect URL, para que los correos de confirmación redirijan bien.

## Desarrollo local

```bash
cp .env.example .env.local   # completa con tu Project URL y anon key
npm install
npm run dev
```

## Build de producción

```bash
npm run build
npm run preview
```

## Stack

- [React 18](https://react.dev/)
- [Vite 5](https://vitejs.dev/)
- [Tailwind CSS 4](https://tailwindcss.com/) (vía `@tailwindcss/vite`)
- [Supabase](https://supabase.com/) (Auth + Postgres) para login y persistencia
- [lucide-react](https://lucide.dev/) para íconos

## Despliegue

El repositorio incluye un workflow de GitHub Actions ([.github/workflows/deploy.yml](.github/workflows/deploy.yml)) que compila el proyecto y lo publica en GitHub Pages en cada push a `main`. Las credenciales de Supabase se inyectan en el build desde los *secrets* del repositorio (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) — configúralos en **Settings → Secrets and variables → Actions** si necesitas cambiarlas.
