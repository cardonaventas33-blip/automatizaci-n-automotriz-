"use client";

import { useState, useTransition } from "react";
import type { Worker } from "@/lib/workers";
import { setServiceWork } from "./work-actions";

/** Debajo de cada servicio: quién lo hace y si ya quedó hecho. */
export function ServiceWork({
  serviceId,
  technicianId,
  done,
  doneAt,
  technicians,
}: {
  serviceId: string;
  technicianId: string | null;
  done: boolean;
  doneAt: string | null;
  technicians: Worker[];
}) {
  const [tech, setTech] = useState(technicianId ?? "");
  const [isDone, setIsDone] = useState(done);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  // Los activos para elegir, más el asignado aunque ya esté desactivado (para no perder el dato).
  const options = technicians.filter((t) => t.active || t.id === technicianId);

  const save = (nextTech: string, nextDone: boolean) => {
    if (nextDone && !nextTech) return setError("Primero elige qué técnico lo hizo.");
    const before = { tech, isDone };
    setTech(nextTech);
    setIsDone(nextDone);
    setError(null);
    start(async () => {
      const res = await setServiceWork({ serviceId, technicianId: nextTech || null, done: nextDone });
      if (!res.ok) {
        setTech(before.tech);
        setIsDone(before.isDone);
        setError(res.error);
      }
    });
  };

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap items-center gap-2">
        <label className="sr-only" htmlFor={`tec-${serviceId}`}>Técnico</label>
        <select
          id={`tec-${serviceId}`}
          value={tech}
          disabled={pending || isDone}
          onChange={(e) => save(e.target.value, false)}
          className="min-h-11 min-w-0 flex-1 rounded-lg border border-line bg-panel px-3 text-sm text-slate-100 outline-none focus:border-accent disabled:opacity-70"
        >
          <option value="">🔧 Elegir técnico…</option>
          {options.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
              {!t.active ? " (inactivo)" : ""}
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={pending}
          aria-pressed={isDone}
          onClick={() => save(tech, !isDone)}
          className={`min-h-11 shrink-0 rounded-lg px-3 text-sm font-semibold transition active:scale-95 disabled:opacity-60 ${
            isDone ? "bg-ok text-white" : "border border-line bg-panel text-slate-200 hover:border-ok"
          }`}
        >
          {isDone ? "✓ Hecho" : "Marcar hecho"}
        </button>
      </div>
      {technicians.filter((t) => t.active).length === 0 && !technicianId && (
        <p className="text-xs text-slate-500">No hay técnicos en la lista. El administrador los agrega en «Personal».</p>
      )}
      {isDone && doneAt && !pending && (
        <p className="text-xs text-slate-500">Terminado: {doneAt}</p>
      )}
      {error && <p role="alert" className="text-xs text-red-400">{error}</p>}
    </div>
  );
}
