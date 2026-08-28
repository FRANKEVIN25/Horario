import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import Bitacora from "./horario.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Bitacora />
  </StrictMode>,
);