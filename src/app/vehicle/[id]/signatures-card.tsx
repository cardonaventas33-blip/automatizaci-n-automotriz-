"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { btnGhost, btnPrimary, card, cardHeader, cardSubtitle, cardTitle, input, label } from "@/lib/ui";
import { saveSignature } from "./work-actions";

export type SignatureView = {
  kind: "recepcion" | "entrega";
  signerName: string;
  image: string;
  when: string;
  collectedBy: string;
};

const KIND = {
  recepcion: { title: "Al recibir", help: "El cliente acepta la orden y el estado en que deja el carro." },
  entrega: { title: "Al entregar", help: "El cliente recibe el carro a conformidad." },
} as const;

/** Firmas del cliente de esta visita: al recibir y al entregar. */
export function SignaturesCard({
  vehicleId,
  customerName,
  signatures,
  highlight,
}: {
  vehicleId: string;
  customerName: string | null;
  signatures: SignatureView[];
  highlight?: "recepcion" | "entrega";
}) {
  const [open, setOpen] = useState<"recepcion" | "entrega" | null>(null);
  return (
    <section className={card} aria-labelledby="firmas">
      <div className={cardHeader}>
        <h2 id="firmas" className={cardTitle}>Firmas del cliente</h2>
        <p className={cardSubtitle}>El cliente firma con el dedo en esta pantalla</p>
      </div>
      <div className="grid gap-3 p-5 sm:grid-cols-2">
        {(["recepcion", "entrega"] as const).map((k) => {
          const sig = signatures.find((s) => s.kind === k);
          return (
            <div
              key={k}
              className={`flex flex-col gap-2 rounded-xl border bg-panel-2 p-4 ${
                !sig && highlight === k ? "border-accent ring-2 ring-accent/30" : "border-line"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold text-ink">{KIND[k].title}</p>
                {sig ? (
                  <span className="rounded-full bg-ok/10 px-2 py-0.5 text-[11px] font-semibold text-ok ring-1 ring-ok/40">✓ Firmado</span>
                ) : (
                  <span className="rounded-full px-2 py-0.5 text-[11px] font-semibold text-slate-400 ring-1 ring-line">Pendiente</span>
                )}
              </div>
              {sig ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={sig.image} alt={`Firma de ${sig.signerName}`} className="h-24 w-full rounded-lg bg-white object-contain" />
                  <p className="text-sm text-ink break-words">{sig.signerName}</p>
                  <p className="text-xs text-slate-400">
                    {sig.when} · Tomó la firma: {sig.collectedBy}
                  </p>
                </>
              ) : (
                <>
                  <p className="text-xs text-slate-400">{KIND[k].help}</p>
                  <button type="button" onClick={() => setOpen(k)} className={`${btnPrimary} mt-auto min-h-12`}>
                    ✍️ Firmar ahora
                  </button>
                </>
              )}
            </div>
          );
        })}
      </div>
      {open && (
        <SignatureDialog
          vehicleId={vehicleId}
          kind={open}
          defaultName={customerName ?? ""}
          onClose={() => setOpen(null)}
        />
      )}
    </section>
  );
}

function SignatureDialog({
  vehicleId,
  kind,
  defaultName,
  onClose,
}: {
  vehicleId: string;
  kind: "recepcion" | "entrega";
  defaultName: string;
  onClose: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);
  const [inked, setInked] = useState(false);
  const [name, setName] = useState(defaultName);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  // Prepara el lienzo con buena nitidez (pantallas de alta resolución).
  useEffect(() => {
    const c = canvasRef.current!;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const rect = c.getBoundingClientRect();
    c.width = Math.round(rect.width * ratio);
    c.height = Math.round(rect.height * ratio);
    const ctx = c.getContext("2d")!;
    ctx.scale(ratio, ratio);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = "#0f172a";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const point = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const down = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawing.current = true;
    last.current = point(e);
    const ctx = e.currentTarget.getContext("2d")!;
    ctx.beginPath();
    ctx.arc(last.current.x, last.current.y, 1.2, 0, Math.PI * 2);
    ctx.fillStyle = "#0f172a";
    ctx.fill();
  };
  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current || !last.current) return;
    const p = point(e);
    const ctx = e.currentTarget.getContext("2d")!;
    ctx.beginPath();
    ctx.moveTo(last.current.x, last.current.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    last.current = p;
    setInked(true);
  };
  const up = () => {
    drawing.current = false;
    last.current = null;
  };
  const clear = () => {
    const c = canvasRef.current!;
    c.getContext("2d")!.clearRect(0, 0, c.width, c.height);
    setInked(false);
  };
  const save = () => {
    setError(null);
    if (!inked) return setError("El cliente todavía no ha firmado.");
    const image = canvasRef.current!.toDataURL("image/png");
    start(async () => {
      const res = await saveSignature({ vehicleId, kind, signerName: name, image });
      if (res.ok) onClose();
      else setError(res.error);
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="firma-titulo"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-3 backdrop-blur-sm sm:items-center"
    >
      <div className="flex w-full max-w-xl animate-[popIn_200ms_ease-out] flex-col gap-4 rounded-2xl border border-line bg-panel p-5">
        <div>
          <h2 id="firma-titulo" className="font-display text-lg font-semibold text-ink">
            Firma del cliente · {KIND[kind].title}
          </h2>
          <p className="text-sm text-slate-400">{KIND[kind].help}</p>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="firma-nombre" className={label}>Nombre de quien firma</label>
          <input id="firma-nombre" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} className={input} />
        </div>
        <div className="flex flex-col gap-1.5">
          <p className={label}>Firme aquí con el dedo</p>
          <div className="relative">
            <canvas
              ref={canvasRef}
              aria-label="Recuadro para firmar"
              onPointerDown={down}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={up}
              className="h-48 w-full cursor-crosshair touch-none rounded-xl bg-white sm:h-56"
            />
            {!inked && (
              <p className="pointer-events-none absolute inset-x-0 bottom-6 mx-6 border-t border-dashed border-slate-300 pt-1 text-center text-xs text-slate-400">
                Firma del cliente
              </p>
            )}
          </div>
        </div>
        {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={save} disabled={pending} className={`${btnPrimary} flex-1`}>
            {pending ? "Guardando…" : "Guardar firma"}
          </button>
          <button type="button" onClick={clear} disabled={pending} className={btnGhost}>
            Borrar
          </button>
          <button type="button" onClick={onClose} disabled={pending} className={btnGhost}>
            Cancelar
          </button>
        </div>
      </div>
    </div>
  );
}
