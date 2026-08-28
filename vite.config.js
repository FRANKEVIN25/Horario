import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Base path must match the GitHub Pages project URL: https://<user>.github.io/<repo>/
export default defineConfig({
  base: "/bitacora-horario/",
  plugins: [react(), tailwindcss()],
});