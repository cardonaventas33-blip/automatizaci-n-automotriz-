"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Worker as OcrWorker } from "tesseract.js";
import { btnGhost, btnPrimary } from "@/lib/ui";
import { extractPlate } from "@/lib/plate-text";

type Box = { x: number; y: number; w: number; h: number }; // en píxeles de la foto
type Phase =
  | { kind: "reading"; text: string }
  | { kind: "found"; placa: string }
  | { kind: "manual"; failed: boolean };

// El lector se descarga una sola vez (≈ 3 MB) y se reutiliza.
let workerPromise: Promise<OcrWorker> | null = null;
function getWorker() {
  workerPromise ??= (async () => {
    const { createWorker } = await import("tesseract.js");
    return createWorker("eng", 1);
  })().catch((e) => {
    workerPromise = null;
    throw e;
  });
  return workerPromise;
}

/** Botón "Leer placa con foto": el lector corre en el mismo celular, gratis y sin enviar la foto a nadie. */
export function PlateScanner({ onPlate }: { onPlate: (placa: string) => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [photo, setPhoto] = useState<HTMLCanvasElement | null>(null);

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setPhoto(await loadPhoto(file));
    if (fileRef.current) fileRef.current.value = "";
  };

  return (
    <>
      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-accent/60 bg-accent/10 px-3 text-sm font-semibold text-accent transition hover:bg-accent/20 active:scale-95"
      >
        📷 Leer placa con foto
      </button>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => pick(e.target.files?.[0])}
      />
      {photo && (
        <ScanDialog
          photo={photo}
          onClose={() => setPhoto(null)}
          onUse={(p) => {
            onPlate(p);
            setPhoto(null);
          }}
          onRetake={() => {
            setPhoto(null);
            fileRef.current?.click();
          }}
        />
      )}
    </>
  );
}

function ScanDialog({
  photo,
  onClose,
  onUse,
  onRetake,
}: {
  photo: HTMLCanvasElement;
  onClose: () => void;
  onUse: (placa: string) => void;
  onRetake: () => void;
}) {
  const [phase, setPhase] = useState<Phase>({ kind: "reading", text: "Preparando el lector…" });
  const [box, setBox] = useState<Box | null>(null);
  const [draft, setDraft] = useState<Box | null>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const [src] = useState(() => photo.toDataURL("image/jpeg", 0.85));

  const readBox = useCallback(
    async (b: Box) => {
      setBox(b);
      setPhase({ kind: "reading", text: "Leyendo la placa…" });
      try {
        const w = await getWorker();
        const placa = await readPlate(w, photo, b);
        setPhase(placa ? { kind: "found", placa } : { kind: "manual", failed: true });
      } catch {
        setPhase({ kind: "manual", failed: true });
      }
    },
    [photo],
  );

  // Al abrir: busca sola la placa amarilla; si no la encuentra, lee toda la foto.
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const w = await getWorker();
        if (!alive) return;
        const yellow = findYellowPlate(photo);
        if (yellow) {
          setBox(yellow);
          setPhase({ kind: "reading", text: "Leyendo la placa…" });
          const p = await readPlate(w, photo, yellow);
          if (!alive) return;
          if (p) return setPhase({ kind: "found", placa: p });
        }
        setBox(null);
        setPhase({ kind: "reading", text: "Buscando la placa en toda la foto…" });
        const p = await readWhole(w, photo);
        if (!alive) return;
        setPhase(p ? { kind: "found", placa: p } : { kind: "manual", failed: true });
      } catch {
        if (alive) setPhase({ kind: "manual", failed: true });
      }
    })();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      alive = false;
      window.removeEventListener("keydown", onKey);
    };
  }, [photo, onClose]);

  // Marcar la placa arrastrando el dedo sobre la foto.
  const toPhoto = (e: React.PointerEvent) => {
    const r = imgRef.current!.getBoundingClientRect();
    return {
      x: Math.min(Math.max(((e.clientX - r.left) / r.width) * photo.width, 0), photo.width),
      y: Math.min(Math.max(((e.clientY - r.top) / r.height) * photo.height, 0), photo.height),
    };
  };
  const canDraw = phase.kind === "manual";
  const down = (e: React.PointerEvent) => {
    if (!canDraw) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    start.current = toPhoto(e);
    setDraft(null);
  };
  const move = (e: React.PointerEvent) => {
    if (!start.current) return;
    const p = toPhoto(e);
    const s = start.current;
    setDraft({ x: Math.min(s.x, p.x), y: Math.min(s.y, p.y), w: Math.abs(p.x - s.x), h: Math.abs(p.y - s.y) });
  };
  const up = () => {
    start.current = null;
    if (draft && draft.w > photo.width * 0.04 && draft.h > photo.height * 0.02) {
      setDraft(null);
      readBox(draft);
    } else setDraft(null);
  };

  const shown = draft ?? box;
  const pct = (b: Box) => ({
    left: `${(b.x / photo.width) * 100}%`,
    top: `${(b.y / photo.height) * 100}%`,
    width: `${(b.w / photo.width) * 100}%`,
    height: `${(b.h / photo.height) * 100}%`,
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="scan-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-3 backdrop-blur-sm sm:items-center"
    >
      <div className="flex max-h-full w-full max-w-xl animate-[popIn_200ms_ease-out] flex-col gap-4 overflow-y-auto rounded-2xl border border-line bg-panel p-5">
        <h2 id="scan-title" className="font-display text-lg font-semibold text-ink">
          Leer placa con foto
        </h2>

        <div
          className={`relative mx-auto w-fit overflow-hidden rounded-xl select-none ${canDraw ? "cursor-crosshair touch-none" : ""}`}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img ref={imgRef} src={src} alt="Foto para leer la placa" draggable={false} className="block max-h-[45vh] w-auto max-w-full" />
          {shown && (
            <div
              className={`pointer-events-none absolute rounded-md border-2 ${draft ? "border-accent" : phase.kind === "found" ? "border-ok" : "border-accent"} shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]`}
              style={pct(shown)}
            />
          )}
          {phase.kind === "reading" && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-black/60 py-2 text-center text-sm text-white">
              <span className="inline-block animate-pulse">{phase.text}</span>
            </div>
          )}
        </div>

        {phase.kind === "found" && (
          <div className="flex flex-col items-center gap-3">
            <p className="text-sm text-slate-400">Leímos esta placa. Revisa que esté bien:</p>
            <p className="rounded-lg bg-[#f5c518] px-5 py-2 font-display text-3xl font-bold tracking-[0.2em] text-black ring-2 ring-black/60">
              {phase.placa}
            </p>
            <div className="flex w-full flex-wrap gap-2">
              <button type="button" onClick={() => onUse(phase.placa)} className={`${btnPrimary} flex-1`}>
                ✓ Usar esta placa
              </button>
              <button
                type="button"
                onClick={() => {
                  setBox(null);
                  setPhase({ kind: "manual", failed: false });
                }}
                className={btnGhost}
              >
                No es, marcarla
              </button>
            </div>
          </div>
        )}

        {phase.kind === "manual" && (
          <p role="status" className="rounded-lg border border-accent/40 bg-accent/10 p-3 text-sm text-slate-200">
            {phase.failed ? "No pudimos leerla sola. " : ""}
            <strong className="text-ink">Arrastra el dedo sobre la placa</strong> para encerrarla en un recuadro y la leemos otra vez.
          </p>
        )}

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={onRetake} className={`${btnGhost} flex-1`}>
            📷 Tomar otra foto
          </button>
          <button type="button" onClick={onClose} className={`${btnGhost} flex-1`}>
            Cancelar
          </button>
        </div>
        <p className="text-center text-xs text-slate-500">
          La foto no se guarda ni se envía: se lee aquí mismo. Si falla, escribe la placa a mano.
        </p>
      </div>
    </div>
  );
}

// ---------------- Imagen ----------------

/** Carga la foto (girada bien) y la reduce a máx. 1600 px para que el celular no se trabe. */
async function loadPhoto(file: File): Promise<HTMLCanvasElement> {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale);
  c.height = Math.round(bmp.height * scale);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return c;
}

/** Busca el rectángulo amarillo más grande con forma de placa (las placas particulares en Colombia son amarillas). */
function findYellowPlate(photo: HTMLCanvasElement): Box | null {
  const W = 320;
  const s = W / photo.width;
  const H = Math.max(1, Math.round(photo.height * s));
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(photo, 0, 0, W, H);
  const d = ctx.getImageData(0, 0, W, H).data;
  const mask = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) {
    const r = d[i * 4],
      g = d[i * 4 + 1],
      b = d[i * 4 + 2];
    mask[i] = r > 110 && g > 90 && b < Math.min(r, g) * 0.62 && Math.abs(r - g) < 85 ? 1 : 0;
  }
  // Grupos de puntos amarillos que se tocan.
  const seen = new Uint8Array(W * H);
  const stack: number[] = [];
  let best: { box: Box; n: number } | null = null;
  for (let i = 0; i < W * H; i++) {
    if (!mask[i] || seen[i]) continue;
    let n = 0,
      x0 = W,
      y0 = H,
      x1 = 0,
      y1 = 0;
    stack.push(i);
    seen[i] = 1;
    while (stack.length) {
      const j = stack.pop()!;
      const x = j % W,
        y = (j / W) | 0;
      n++;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      for (const k of [j - 1, j + 1, j - W, j + W]) {
        if (k < 0 || k >= W * H || seen[k] || !mask[k]) continue;
        if ((k === j - 1 && x === 0) || (k === j + 1 && x === W - 1)) continue;
        seen[k] = 1;
        stack.push(k);
      }
    }
    const w = x1 - x0 + 1,
      h = y1 - y0 + 1;
    const aspect = w / h;
    const fill = n / (w * h);
    if (n >= 40 && aspect > 1.3 && aspect < 5 && fill > 0.3 && (!best || n > best.n)) {
      best = { n, box: { x: x0, y: y0, w, h } };
    }
  }
  if (!best) return null;
  const { x, y, w, h } = best.box;
  const px = w * 0.06,
    py = h * 0.1;
  const bx = Math.max(0, (x - px) / s),
    by = Math.max(0, (y - py) / s);
  return {
    x: bx,
    y: by,
    w: Math.min(photo.width - bx, (w + 2 * px) / s),
    h: Math.min(photo.height - by, (h + 2 * py) / s),
  };
}

/** Recorta, agranda y pasa a gris la zona de la placa para que el lector la vea mejor. */
function prepare(photo: HTMLCanvasElement, b: Box, keepTop = 1): HTMLCanvasElement {
  const h = b.h * keepTop;
  const scale = Math.max(1, 180 / h);
  const c = document.createElement("canvas");
  c.width = Math.round(b.w * scale);
  c.height = Math.round(h * scale);
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(photo, b.x, b.y, b.w, h, 0, 0, c.width, c.height);
  const img = ctx.getImageData(0, 0, c.width, c.height);
  const d = img.data;
  let lo = 255,
    hi = 0;
  const gray = new Uint8ClampedArray(d.length / 4);
  for (let i = 0; i < gray.length; i++) {
    // El azul casi no aporta en una placa amarilla: así las letras negras resaltan más.
    const v = d[i * 4] * 0.45 + d[i * 4 + 1] * 0.45 + d[i * 4 + 2] * 0.1;
    gray[i] = v;
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  const span = Math.max(1, hi - lo);
  for (let i = 0; i < gray.length; i++) {
    const v = ((gray[i] - lo) / span) * 255;
    d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

const WHITELIST = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 -";

async function readPlate(w: OcrWorker, photo: HTMLCanvasElement, b: Box): Promise<string | null> {
  await w.setParameters({ tessedit_char_whitelist: WHITELIST, tessedit_pageseg_mode: "6" as never });
  const a = await w.recognize(prepare(photo, b));
  const p = extractPlate(a.data.text);
  if (p) return p;
  // Segundo intento: solo la parte de arriba (sin el nombre de la ciudad), como una sola línea.
  await w.setParameters({ tessedit_pageseg_mode: "7" as never });
  const r = await w.recognize(prepare(photo, b, 0.72));
  return extractPlate(r.data.text);
}

async function readWhole(w: OcrWorker, photo: HTMLCanvasElement): Promise<string | null> {
  await w.setParameters({ tessedit_char_whitelist: WHITELIST, tessedit_pageseg_mode: "11" as never });
  const r = await w.recognize(photo);
  return extractPlate(r.data.text);
}
