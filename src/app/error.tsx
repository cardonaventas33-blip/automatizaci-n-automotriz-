"use client";

import Link from "next/link";
import { useEffect } from "react";

/** Pantalla cuando algo falla: muestra la causa para poder arreglarla, en vez del mensaje genérico. */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center gap-4 px-4 py-16 text-center">
      <p className="text-4xl" aria-hidden>
        ⚠️
      </p>
      <h1 className="font-display text-xl font-semibold text-white">Algo falló al abrir esta página</h1>
      <p className="text-sm text-slate-400">Toma una captura de esta pantalla y envíasela a soporte.</p>
      <p className="w-full rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-left text-xs break-words text-red-300">
        {error.name}: {error.message || "(sin detalle)"}
        {error.digest ? ` · código ${error.digest}` : ""}
        <br />
        Página: {typeof window !== "undefined" ? window.location.pathname : ""}
      </p>
      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="min-h-12 rounded-xl bg-accent px-5 font-semibold text-white hover:bg-accent-2"
        >
          Reintentar
        </button>
        <Link
          href="/dashboard"
          className="inline-flex min-h-12 items-center rounded-xl border border-line px-5 font-medium text-slate-200 hover:bg-panel-2"
        >
          Ir al panel
        </Link>
      </div>
    </main>
  );
}
