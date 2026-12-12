"use client";

import { Component, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { COMPONENTS } from "@/lib/services";
import type { SceneProps } from "./scene";

// El 3D solo se carga en el navegador y solo en las pantallas que lo usan.
const Scene = dynamic(() => import("./scene"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-[#0a0f1a]">
      <p className="animate-pulse text-sm text-slate-400">Cargando vista 3D…</p>
    </div>
  ),
});

/** Si el 3D falla, atrapa el error para que el resto de la página siga funcionando. */
class Guard extends Component<
  { fallback: (reason: string) => ReactNode; children: ReactNode },
  { reason: string | null }
> {
  state = { reason: null as string | null };
  static getDerivedStateFromError(error: unknown) {
    return { reason: (error instanceof Error ? error.message : String(error)).slice(0, 140) || "Error desconocido" };
  }
  componentDidCatch(error: unknown) {
    console.warn("La vista 3D no se pudo mostrar:", error);
  }
  render() {
    return this.state.reason ? this.props.fallback(this.state.reason) : this.props.children;
  }
}

/** Plan B sin 3D: botones con las zonas del carro, para seguir añadiendo servicios. */
function NoThreeD({ selected, onSelect, onRetry, reason }: SceneProps & { onRetry: () => void; reason: string }) {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-[#0a0f1a] px-4 pt-4 pb-16 text-center">
      <p className="text-sm font-semibold text-white">Este celular no pudo mostrar el carro en 3D.</p>
      <p className="max-w-xs text-xs text-slate-400">
        Elige la zona aquí abajo. Para ver el 3D, cierra otras pestañas y toca Reintentar.
      </p>
      {onSelect && (
        <div className="flex max-w-sm flex-wrap justify-center gap-2">
          {COMPONENTS.map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={() => onSelect(c.key)}
              aria-pressed={selected === c.key}
              className={`min-h-11 rounded-full px-3.5 text-xs font-semibold ${
                selected === c.key ? "bg-accent text-white" : "bg-white/10 text-white hover:bg-white/20"
              }`}
            >
              {c.title}
            </button>
          ))}
        </div>
      )}
      <button
        type="button"
        onClick={onRetry}
        className="min-h-11 rounded-full px-4 text-xs font-semibold text-slate-300 underline underline-offset-4"
      >
        Reintentar 3D
      </button>
      {/* Detalle técnico pequeño: si nos mandas una captura, sabemos qué pasó. */}
      <p className="max-w-xs text-[10px] break-words text-slate-500">Detalle: {reason}</p>
    </div>
  );
}

export function CarViewer(props: SceneProps) {
  const [attempt, setAttempt] = useState(0);
  const [lost, setLost] = useState<string | null>(null);
  // No revisamos antes si el celular "puede": algunos iPhone fallan esa prueba aunque sí pueden.
  // Intentamos de una vez; si de verdad falla, Guard muestra el plan B con el motivo real.
  const retry = () => {
    setLost(null);
    setAttempt((n) => n + 1);
  };
  const fallback = (reason: string) => <NoThreeD {...props} onRetry={retry} reason={reason} />;
  return (
    <div className="absolute inset-0 touch-none select-none">
      {lost ? (
        fallback(lost)
      ) : (
        <Guard key={attempt} fallback={fallback}>
          <Scene {...props} onFail={setLost} />
        </Guard>
      )}
    </div>
  );
}
