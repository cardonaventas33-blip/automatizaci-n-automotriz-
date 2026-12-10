"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { card, cardHeader, cardSubtitle, cardTitle, input } from "@/lib/ui";
import { addPin, deletePhoto, deletePin } from "../../photo-actions";

export type Pin = {
  id: string;
  x: number;
  y: number;
  text: string;
  author: string;
  createdAt: string;
  canDelete: boolean;
};

type Props = {
  vehicleId: string;
  photoId: string;
  url: string | null;
  pins: Pin[];
  canDeletePhoto: boolean;
};

export function Annotator({ vehicleId, photoId, url, pins, canDeletePhoto }: Props) {
  const router = useRouter();
  const [marking, setMarking] = useState(false);
  const [draft, setDraft] = useState<{ x: number; y: number } | null>(null);
  const [text, setText] = useState("");
  const [active, setActive] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const textRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (draft) textRef.current?.focus();
  }, [draft]);

  function placeDraft(e: React.MouseEvent<HTMLDivElement>) {
    if (!marking) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 100;
    const y = ((e.clientY - r.top) / r.height) * 100;
    setDraft({ x: Math.min(100, Math.max(0, x)), y: Math.min(100, Math.max(0, y)) });
    setError(null);
  }

  function cancelDraft() {
    setDraft(null);
    setText("");
    setError(null);
  }

  function savePin(e: React.FormEvent) {
    e.preventDefault();
    if (!draft) return;
    startTransition(async () => {
      const res = await addPin({ photoId, x: draft.x, y: draft.y, text });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setDraft(null);
      setText("");
      setMarking(false);
      router.refresh();
    });
  }

  function removePin(id: string) {
    if (!window.confirm("¿Quitar esta marca?")) return;
    startTransition(async () => {
      const res = await deletePin(id);
      if (!res.ok) setError(res.error);
      else router.refresh();
    });
  }

  function removePhoto() {
    if (!window.confirm("¿Borrar esta foto y todas sus marcas? No se puede deshacer.")) return;
    startTransition(async () => {
      const res = await deletePhoto(photoId);
      if (!res.ok) setError(res.error);
      else router.replace(`/vehicle/${vehicleId}`);
    });
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_minmax(300px,360px)]">
      <section className={`${card} overflow-hidden`} aria-label="Foto con marcas">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
          <p className="text-sm text-slate-400" aria-live="polite">
            {marking
              ? draft
                ? "Escribe qué encontraste y guarda."
                : "Toca el punto de la foto donde está el daño."
              : `${pins.length} marca${pins.length === 1 ? "" : "s"} en esta foto`}
          </p>
          <button
            type="button"
            onClick={() => (marking ? (setMarking(false), cancelDraft()) : setMarking(true))}
            aria-pressed={marking}
            className={`inline-flex min-h-12 items-center gap-2 rounded-xl px-5 text-base font-semibold transition active:scale-[0.98] ${
              marking
                ? "border border-line bg-panel-2 text-slate-200 hover:border-slate-500"
                : "bg-accent text-white shadow-[0_8px_24px_-8px_rgba(242,107,29,0.7)] hover:bg-accent-2"
            }`}
          >
            <span aria-hidden>📍</span>
            {marking ? "Cancelar" : "Marcar"}
          </button>
        </div>

        <div className="flex justify-center bg-black/40 p-2 sm:p-4">
          {url ? (
            <div
              className={`relative inline-block max-w-full select-none ${marking ? "cursor-crosshair" : ""}`}
              onClick={placeDraft}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={url}
                alt="Foto del vehículo"
                draggable={false}
                className={`block max-h-[70dvh] max-w-full rounded-lg ${marking ? "ring-2 ring-accent/70" : ""}`}
              />
              {pins.map((p, n) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!marking) setActive(active === p.id ? null : p.id);
                  }}
                  style={{ left: `${p.x}%`, top: `${p.y}%` }}
                  aria-label={`Marca ${n + 1}: ${p.text}`}
                  className="group absolute flex size-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center"
                >
                  <span
                    className={`flex size-8 items-center justify-center rounded-full border-2 border-white text-sm font-bold text-white shadow-[0_0_0_3px_rgba(0,0,0,0.35),0_0_18px_rgba(242,107,29,0.8)] transition-transform ${
                      active === p.id ? "scale-125 bg-accent-2" : "bg-accent group-hover:scale-110"
                    }`}
                  >
                    {n + 1}
                  </span>
                  {active === p.id && (
                    <span className="absolute top-full z-10 mt-1 w-max max-w-56 animate-[fadeIn_150ms_ease-out] rounded-lg bg-black/85 px-2.5 py-1.5 text-left text-xs leading-snug font-medium text-white">
                      {p.text}
                    </span>
                  )}
                </button>
              ))}
              {draft && (
                <span
                  style={{ left: `${draft.x}%`, top: `${draft.y}%` }}
                  className="pointer-events-none absolute flex size-8 -translate-x-1/2 -translate-y-1/2 animate-[popIn_250ms_ease-out] items-center justify-center rounded-full border-2 border-dashed border-white bg-accent/80 text-sm font-bold text-white"
                  aria-hidden
                >
                  +
                </span>
              )}
            </div>
          ) : (
            <p className="py-16 text-sm text-slate-400">No se pudo cargar la foto. Recarga la página.</p>
          )}
        </div>

        {draft && (
          <form onSubmit={savePin} className="flex flex-col gap-3 border-t border-line p-4 sm:flex-row sm:items-end">
            <label className="flex flex-1 flex-col gap-1.5 text-sm font-medium text-slate-200">
              ¿Qué encontraste en ese punto?
              <input
                ref={textRef}
                value={text}
                onChange={(e) => setText(e.target.value)}
                maxLength={200}
                required
                placeholder="Ej.: Rayón en la puerta trasera"
                className={input}
              />
              {!text.trim() && (
                <span className="text-xs font-normal text-slate-400">Escribe qué encontraste para poder guardar.</span>
              )}
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={cancelDraft}
                className="min-h-12 rounded-xl border border-line px-4 text-sm font-medium text-slate-300 hover:border-slate-500"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={pending || !text.trim()}
                className="min-h-12 rounded-xl bg-accent px-5 text-sm font-semibold text-white hover:bg-accent-2 disabled:opacity-60"
              >
                {pending ? "Guardando…" : "Guardar marca"}
              </button>
            </div>
          </form>
        )}

        {error && (
          <p role="alert" className="mx-4 mb-4 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">
            {error}
          </p>
        )}
      </section>

      <aside className="flex flex-col gap-5">
        <section className={card}>
          <div className={cardHeader}>
            <h2 className={cardTitle}>Marcas</h2>
            <p className={cardSubtitle}>Lo que verá el cliente sobre esta foto</p>
          </div>
          {pins.length === 0 ? (
            <p className="p-5 text-sm text-slate-400">
              Todavía no hay marcas. Toca <strong className="text-slate-200">Marcar</strong> y luego el punto de la foto.
            </p>
          ) : (
            <ol className="flex flex-col gap-2 p-4">
              {pins.map((p, n) => (
                <li
                  key={p.id}
                  onMouseEnter={() => setActive(p.id)}
                  onMouseLeave={() => setActive(null)}
                  className={`flex items-start gap-3 rounded-lg border px-3 py-2.5 transition ${
                    active === p.id ? "border-accent/60 bg-accent/10" : "border-line bg-panel-2"
                  }`}
                >
                  <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-bold text-white">
                    {n + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm break-words text-white">{p.text}</p>
                    <p className="text-xs text-slate-500">
                      {p.author} ·{" "}
                      {new Date(p.createdAt).toLocaleString("es-CO", {
                        dateStyle: "short",
                        timeStyle: "short",
                        timeZone: "America/Bogota",
                      })}
                    </p>
                  </div>
                  {p.canDelete && (
                    <button
                      type="button"
                      onClick={() => removePin(p.id)}
                      disabled={pending}
                      aria-label={`Quitar marca ${n + 1}`}
                      className="flex size-11 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-red-500/10 hover:text-red-300"
                    >
                      ✕
                    </button>
                  )}
                </li>
              ))}
            </ol>
          )}
        </section>

        {canDeletePhoto && (
          <button
            type="button"
            onClick={removePhoto}
            disabled={pending}
            className="min-h-11 self-start rounded-xl border border-red-500/30 px-4 text-sm font-medium text-red-300 hover:bg-red-500/10 disabled:opacity-60"
          >
            Borrar esta foto
          </button>
        )}
      </aside>
    </div>
  );
}
