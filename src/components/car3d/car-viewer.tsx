"use client";

import dynamic from "next/dynamic";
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

export function CarViewer(props: SceneProps) {
  return (
    <div className="absolute inset-0 touch-none select-none">
      <Scene {...props} />
    </div>
  );
}
