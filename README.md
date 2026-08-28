# Bitácora

Horario semanal y lista de tareas con fechas límite, hecho con React + Vite + Tailwind CSS. Guarda los cursos y las tareas en el `localStorage` del navegador, así que los datos persisten entre sesiones sin necesidad de backend.

**Demo:** https://frankevin25.github.io/bitacora-horario/

## Funcionalidad

- Vista semanal (lunes a sábado) con los cursos ubicados por día y hora.
- Alta, edición y borrado de cursos (nombre, día, horario, ubicación).
- Lista de tareas con fecha/hora límite, curso asociado y prioridad.
- Panel de "fechas límite" que resalta tareas vencidas, urgentes (< 24 h) y próximas (< 3 días).
- Línea de "ahora" sobre el horario del día actual.

## Desarrollo local

```bash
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
- [lucide-react](https://lucide.dev/) para íconos

## Despliegue

El repositorio incluye un workflow de GitHub Actions ([.github/workflows/deploy.yml](.github/workflows/deploy.yml)) que compila el proyecto y lo publica en GitHub Pages en cada push a `main`.
