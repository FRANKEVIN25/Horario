import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// `base` debe coincidir con la URL de GitHub Pages: https://<usuario>.github.io/<repo>/
// En desarrollo se sirve desde la raíz para que las rutas de Supabase Auth funcionen.
export default defineConfig(({ command }) => ({
  base: command === "build" ? "/Horario/" : "/",
  plugins: [react(), tailwindcss()],
  build: {
    outDir: "dist",
    sourcemap: false,
  },
  server: {
    host: "127.0.0.1",
    port: 5173,
  },
}));
