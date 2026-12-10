"use client";

import { setTheme, useTheme } from "@/lib/theme";

/** Botón para cambiar entre modo claro y oscuro. */
export function ThemeToggle() {
  const theme = useTheme();
  const light = theme === "light";
  return (
    <button
      type="button"
      onClick={() => setTheme(light ? "dark" : "light")}
      aria-label={light ? "Cambiar a modo oscuro" : "Cambiar a modo claro"}
      title={light ? "Modo oscuro" : "Modo claro"}
      className="flex size-11 shrink-0 items-center justify-center rounded-lg border border-line text-lg transition hover:bg-panel-2"
    >
      <span aria-hidden>{light ? "🌙" : "☀️"}</span>
    </button>
  );
}
