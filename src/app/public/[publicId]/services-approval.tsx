"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { respondServices } from "./actions";

export type PublicService = {
  id: string;
  label: string;
  zone: string;
  done: boolean;
  approval: "pendiente" | "aprobado" | "rechazado";
};
type Choice = "aprobado" | "rechazado";

/** Lista de servicios del link público. Mientras se pueda, el cliente aprueba o rechaza cada uno. */
export function ServicesApproval({
  publicId,
  services,
  canRespond,
}: {
  publicId: string;
  services: PublicService[];
  canRespond: boolean;
}) {
  const router = useRouter();
  const [choices, setChoices] = useState<Record<string, PublicService["approval"]>>(() =>
    Object.fromEntries(services.map((s) => [s.id, s.approval])),
  );
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const pendingCount = services.filter((s) => choices[s.id] === "pendiente").length;
  const approvedCount = services.filter((s) => choices[s.id] === "aprobado").length;

  const save = (changes: { id: string; approval: Choice }[]) => {
    const before = choices;
    setChoices((c) => ({ ...c, ...Object.fromEntries(changes.map((x) => [x.id, x.approval])) }));
    setMessage(null);
    startTransition(async () => {
      const res = await respondServices({ publicId, responses: changes });
      if (res.ok) {
        setMessage({ ok: true, text: "¡Gracias! El taller ya recibió tu respuesta." });
        router.refresh();
      } else {
        setChoices(before); // vuelve a como estaba
        setMessage({ ok: false, text: res.error });
      }
    });
  };

  return (
    <div className="flex flex-col gap-3 p-5">
      {canRespond && (
        <p className="rounded-lg bg-accent/10 px-3 py-2 text-sm text-ink ring-1 ring-accent/30">
          {pendingCount > 0
            ? `Toca ✓ para aprobar o ✗ para rechazar cada servicio. Te faltan ${pendingCount}.`
            : `Respondiste todo: ${approvedCount} aprobado(s). Puedes cambiar tu respuesta mientras el taller no empiece.`}
        </p>
      )}

      <ul className="flex flex-col gap-2">
        {services.map((s) => {
          const c = choices[s.id];
          return (
            <li
              key={s.id}
              className={`flex flex-wrap items-center gap-3 rounded-lg border bg-panel-2 px-3 py-2.5 ${
                c === "aprobado" ? "border-ok/50" : c === "rechazado" ? "border-red-400/40" : "border-line"
              }`}
            >
              <div className="min-w-0 flex-1">
                <p className={`text-sm font-medium break-words ${c === "rechazado" ? "text-slate-500 line-through" : "text-ink"}`}>
                  {s.label}
                </p>
                <p className="text-xs text-slate-400">{s.zone}</p>
              </div>

              {canRespond ? (
                <div className="flex shrink-0 gap-1.5" role="group" aria-label={`Respuesta para ${s.label}`}>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => c !== "aprobado" && save([{ id: s.id, approval: "aprobado" }])}
                    aria-pressed={c === "aprobado"}
                    className={`flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-full px-3 text-sm font-semibold transition active:scale-95 disabled:opacity-60 ${
                      c === "aprobado" ? "bg-ok text-white" : "bg-panel text-slate-300 ring-1 ring-line hover:ring-ok"
                    }`}
                  >
                    ✓ <span className="text-xs">Aprobar</span>
                  </button>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => c !== "rechazado" && save([{ id: s.id, approval: "rechazado" }])}
                    aria-pressed={c === "rechazado"}
                    aria-label={`Rechazar ${s.label}`}
                    className={`flex min-h-11 min-w-11 items-center justify-center rounded-full px-3 text-sm font-semibold transition active:scale-95 disabled:opacity-60 ${
                      c === "rechazado" ? "bg-red-600 text-white" : "bg-panel text-slate-300 ring-1 ring-line hover:ring-red-400"
                    }`}
                  >
                    ✗
                  </button>
                </div>
              ) : (
                <div className="flex shrink-0 flex-col items-end gap-0.5 text-xs font-medium">
                  {c === "rechazado" ? (
                    <span className="text-red-400">No aprobado</span>
                  ) : (
                    <span className={s.done ? "text-ok" : "text-slate-400"}>{s.done ? "✓ Listo" : "En proceso"}</span>
                  )}
                  {c === "aprobado" && <span className="text-[11px] text-slate-500">Aprobado por ti</span>}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {canRespond && pendingCount > 0 && (
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            save(services.filter((s) => choices[s.id] === "pendiente").map((s) => ({ id: s.id, approval: "aprobado" })))
          }
          className="min-h-12 rounded-xl bg-ok px-5 text-base font-semibold text-white transition hover:brightness-110 active:scale-[0.99] disabled:opacity-60"
        >
          ✓ Aprobar todos los que faltan ({pendingCount})
        </button>
      )}

      <p aria-live="polite" className={`min-h-5 text-sm ${message?.ok ? "text-ok" : "text-red-400"}`}>
        {pending ? "Guardando…" : message?.text}
      </p>
    </div>
  );
}
