"use client";

import { useState, useTransition } from "react";
import { btnGhost, btnPrimary, card, cardHeader, cardSubtitle, cardTitle, input, label } from "@/lib/ui";
import { TRADE_LABEL, type Trade, type Worker } from "@/lib/workers";
import { saveWorker } from "./actions";

export function WorkersEditor({ workers }: { workers: Worker[] }) {
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <section className={card} aria-labelledby="lista-personal">
        <div className={cardHeader}>
          <h2 id="lista-personal" className={cardTitle}>Personal ({workers.length})</h2>
          <p className={cardSubtitle}>Toca un nombre para editarlo o desactivarlo.</p>
        </div>
        {workers.length === 0 ? (
          <p className="p-5 text-sm text-slate-400">Todavía no hay nadie. Agrega tus técnicos y lavadores con el formulario.</p>
        ) : (
          <ul className="flex flex-col gap-2 p-5">
            {workers.map((w) => (
              <WorkerRow key={w.id} worker={w} />
            ))}
          </ul>
        )}
      </section>
      <section className={`${card} self-start`} aria-labelledby="nuevo-personal">
        <div className={cardHeader}>
          <h2 id="nuevo-personal" className={cardTitle}>Agregar persona</h2>
        </div>
        <WorkerForm />
      </section>
    </div>
  );
}

function WorkerRow({ worker }: { worker: Worker }) {
  const [editing, setEditing] = useState(false);
  if (editing) {
    return (
      <li className="rounded-xl border border-accent/50 bg-panel-2">
        <WorkerForm worker={worker} onDone={() => setEditing(false)} />
      </li>
    );
  }
  return (
    <li>
      <button
        type="button"
        onClick={() => setEditing(true)}
        className="flex min-h-14 w-full items-center gap-3 rounded-xl border border-line bg-panel-2 px-4 py-2 text-left transition hover:border-slate-500"
      >
        <span aria-hidden className="text-xl">{worker.trade === "tecnico" ? "🔧" : "🧽"}</span>
        <span className="min-w-0 flex-1">
          <span className={`block font-medium break-words ${worker.active ? "text-ink" : "text-slate-500 line-through"}`}>
            {worker.name}
          </span>
          <span className="block text-xs text-slate-400">
            {TRADE_LABEL[worker.trade]}
            {!worker.active && " · Desactivado"}
          </span>
        </span>
        <span className="shrink-0 text-xs text-accent">Editar</span>
      </button>
    </li>
  );
}

function WorkerForm({ worker, onDone }: { worker?: Worker; onDone?: () => void }) {
  const [trade, setTrade] = useState<Trade>(worker?.trade ?? "tecnico");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const [formKey, setFormKey] = useState(0);
  const idp = worker?.id ?? "nuevo";

  const submit = (fd: FormData) => {
    setMsg(null);
    start(async () => {
      const res = await saveWorker({
        id: worker?.id,
        name: String(fd.get("name") ?? ""),
        trade,
        active: worker ? fd.get("active") === "on" : true,
      });
      if (!res.ok) return setMsg({ ok: false, text: res.error });
      if (onDone) onDone();
      else {
        setMsg({ ok: true, text: "Agregado ✓" });
        setFormKey((k) => k + 1);
      }
    });
  };

  return (
    <form key={formKey} action={submit} className="flex flex-col gap-4 p-5">
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`w-name-${idp}`} className={label}>Nombre</label>
        <input id={`w-name-${idp}`} name="name" required defaultValue={worker?.name} placeholder="Ej. Carlos Gómez" className={input} maxLength={80} />
      </div>
      <fieldset className="flex flex-col gap-1.5">
        <legend className={`${label} mb-1.5`}>Oficio</legend>
        <div className="grid grid-cols-2 gap-2">
          {(["tecnico", "lavador"] as const).map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={trade === t}
              onClick={() => setTrade(t)}
              className={`min-h-12 rounded-lg border px-3 font-medium transition ${
                trade === t ? "border-accent bg-accent/10 text-ink ring-2 ring-accent/30" : "border-line bg-panel-2 text-slate-300"
              }`}
            >
              {t === "tecnico" ? "🔧 " : "🧽 "}
              {TRADE_LABEL[t]}
            </button>
          ))}
        </div>
      </fieldset>
      {worker && (
        <label className="flex min-h-11 items-center gap-3 text-sm text-slate-300">
          <input type="checkbox" name="active" defaultChecked={worker.active} className="size-5 accent-[var(--color-accent)]" />
          Activo (desmárcalo si ya no trabaja aquí)
        </label>
      )}
      <div className="flex gap-2">
        <button type="submit" disabled={pending} className={`${btnPrimary} flex-1`}>
          {pending ? "Guardando…" : worker ? "Guardar" : "Agregar"}
        </button>
        {onDone && (
          <button type="button" onClick={onDone} className={btnGhost}>
            Cancelar
          </button>
        )}
      </div>
      <p aria-live="polite" className={`min-h-5 text-sm ${msg?.ok ? "text-ok" : "text-red-400"}`}>{msg?.text}</p>
    </form>
  );
}
