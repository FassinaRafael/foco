import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app/App";
import { loadSeed } from "./data/seed";
import { toDateKey } from "./lib/dates";
import { initTheme } from "./lib/theme";
import "./styles/index.css";

initTheme();

const root = document.getElementById("root");
if (!root) throw new Error("Root element #root not found");

// In development, start with example data (only when the local database is empty).
if (import.meta.env.DEV) {
  void loadSeed(toDateKey(new Date()));
}

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
