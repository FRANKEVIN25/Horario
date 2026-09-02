# Edge Functions

## `ai-coach` — el asistente

Proxy entre la app y la API de Google Gemini.

### Por qué no se llama a Gemini desde el navegador

Bitácora es un sitio estático en GitHub Pages: todo lo que entra en el bundle es
público. Una API key ahí la puede leer cualquiera abriendo las herramientas de
desarrollo, y gastarla o hacerse pasar por ti.

Aquí la clave vive como **secreto del proyecto Supabase**. El navegador solo
habla con esta función, y Supabase verifica el JWT de la sesión antes de
invocarla — así que solo responde a usuarios con sesión iniciada.

### Puesta en marcha

**1. Consigue una API key de Gemini**

En [aistudio.google.com/apikey](https://aistudio.google.com/apikey), con tu
cuenta de Google. La capa gratuita no pide tarjeta.

**2. Guárdala como secreto del proyecto**

```bash
npx supabase login
npx supabase link --project-ref TU_PROJECT_REF
npx supabase secrets set GEMINI_API_KEY=tu_clave_aqui
```

El `project-ref` es la parte del medio de tu Project URL:
`https://<project-ref>.supabase.co`.

**3. Despliega la función**

```bash
npx supabase functions deploy ai-coach
```

**4. Compruébalo**

Abre la app, inicia sesión y pregúntale algo al asistente. Si algo falla:

```bash
npx supabase functions logs ai-coach
```

### Variables de entorno

| Variable | Obligatoria | Por defecto | Para qué |
|---|---|---|---|
| `GEMINI_API_KEY` | sí | — | Autenticación contra la API de Gemini |
| `GEMINI_MODEL` | no | `gemini-2.5-flash` | Modelo a usar |

Si Google renombra o retira el modelo por defecto, no hace falta tocar el
código: mira los modelos disponibles para tu clave y cambia el secreto.

```bash
# Modelos que tu clave puede usar
curl "https://generativelanguage.googleapis.com/v1beta/models?key=TU_CLAVE"

npx supabase secrets set GEMINI_MODEL=el-que-elijas
npx supabase functions deploy ai-coach
```

### Qué recibe el modelo

**No calcula horarios.** Los huecos libres y el plan los resuelve
[`src/lib/planner.js`](../../src/lib/planner.js) en el navegador, con aritmética
sobre el horario real del usuario, y llegan ya resueltos en el bloque
`CONTEXTO`. El modelo solo los pone en palabras.

Esa separación es deliberada: un modelo de lenguaje razonando solo sobre horas
inventa huecos que no existen. Así, cualquier hora que diga el asistente está en
los datos que se le pasaron.

El contexto incluye el horario, las tareas pendientes con sus plazos, las
preferencias de jornada y el plan calculado. No incluye el correo del usuario ni
ningún identificador de cuenta.

### Límites defensivos

El cuerpo de la petición lo controla el cliente, y un cliente puede mentir:

- 64 KB de cuerpo máximo
- 20 mensajes de historial
- 2000 caracteres por mensaje
- 30 s de timeout contra Gemini

### Coste

La capa gratuita de Gemini cubre de sobra el uso de una persona. Si se agota,
la función devuelve un 429 y la app muestra "Se agotó la cuota gratuita de
Gemini por ahora" en vez de un error opaco.
