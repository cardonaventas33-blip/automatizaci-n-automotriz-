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
  const [inked, setInked] = useState(false);
  const [name, setName] = useState(defaultName);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  // Prepara el lienzo con buena nitidez (pantallas de alta resolución).
  useEffect(() => {
    const c = canvasRef.current!;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    // offsetWidth = tamaño real, sin contar la animación de apertura (que encoge el recuadro un instante).
    c.width = Math.round(c.offsetWidth * ratio);
    c.height = Math.round(c.offsetHeight * ratio);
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

  // Trazo tipo lapicero: curvas suaves y la línea se adelgaza cuando el dedo va rápido.
  type Pt = { x: number; y: number; t: number };
  type Stroke = { last: Pt; mid: { x: number; y: number }; w: number; v: number };
  const stroke = useRef<Stroke | null>(null);
  const INK = "#0f172a";
  const MAX_W = 3.4;
  const MIN_W = 1.1;

  // Convierte la posición del dedo a coordenadas del recuadro (aunque esté animándose o con zoom).
  const toPt = (e: { clientX: number; clientY: number; timeStamp: number }, r: DOMRect): Pt => {
    const c = canvasRef.current!;
    return {
      x: ((e.clientX - r.left) * c.offsetWidth) / r.width,
      y: ((e.clientY - r.top) * c.offsetHeight) / r.height,
      t: e.timeStamp,
    };
  };
  const down = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = toPt(e, e.currentTarget.getBoundingClientRect());
    drawing.current = true;
    stroke.current = { last: p, mid: { x: p.x, y: p.y }, w: MAX_W * 0.8, v: 0 };
    const ctx = e.currentTarget.getContext("2d")!;
    ctx.beginPath();
    ctx.arc(p.x, p.y, MAX_W * 0.45, 0, Math.PI * 2);
    ctx.fillStyle = INK;
    ctx.fill();
  };
  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current || !stroke.current) return;
    const r = e.currentTarget.getBoundingClientRect();
    const ctx = e.currentTarget.getContext("2d")!;
    // Los celulares agrupan varios puntos por evento: los usamos todos para que la curva salga fina.
    const events = e.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const ev of events.length ? events : [e.nativeEvent]) {
      const s: Stroke = stroke.current;
      const p = toPt(ev, r);
      const dist = Math.hypot(p.x - s.last.x, p.y - s.last.y);
      if (dist < 1.5) continue;
      const dt = Math.max(1, p.t - s.last.t);
      const v = 0.7 * s.v + 0.3 * (dist / dt);
      const target = Math.max(MIN_W, Math.min(MAX_W, MAX_W - v * 1.3));
      const w = s.w + (target - s.w) * 0.35;
      const mid: Stroke["mid"] = { x: (s.last.x + p.x) / 2, y: (s.last.y + p.y) / 2 };
      ctx.beginPath();
      ctx.moveTo(s.mid.x, s.mid.y);
      ctx.quadraticCurveTo(s.last.x, s.last.y, mid.x, mid.y);
      ctx.lineWidth = w;
      ctx.strokeStyle = INK;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.stroke();
      stroke.current = { last: p, mid, w, v };
    }
    if (!inked) setInked(true);
  };
  const up = () => {
    const s = stroke.current;
    const ctx = canvasRef.current?.getContext("2d");
    // Termina la curva hasta el último punto.
    if (s && ctx) {
      ctx.beginPath();
      ctx.moveTo(s.mid.x, s.mid.y);
      ctx.lineTo(s.last.x, s.last.y);
      ctx.lineWidth = s.w;
      ctx.stroke();
    }
    drawing.current = false;
    stroke.current = null;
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
              className="h-56 w-full cursor-crosshair touch-none rounded-xl bg-white select-none sm:h-64"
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
