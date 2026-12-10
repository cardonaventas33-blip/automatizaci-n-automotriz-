"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { card, cardHeader, cardSubtitle, cardTitle } from "@/lib/ui";
import { uploadPhoto } from "./photo-actions";

export type PhotoThumb = { id: string; url: string | null; pins: number };

const MAX_SIDE = 1600;

/** Achica la foto en el mismo celular antes de subirla (más rápido y gasta menos datos). */
async function compress(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob"))), "image/jpeg", 0.82),
  );
}

export function PhotosCard({ vehicleId, photos }: { vehicleId: string; photos: PhotoThumb[] }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const busy = progress !== null || pending;

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setError(null);
    const list = [...files].slice(0, 10);
    let failed = 0;
    for (let i = 0; i < list.length; i++) {
      setProgress(list.length > 1 ? `Subiendo ${i + 1} de ${list.length}…` : "Subiendo foto…");
      try {
        const blob = await compress(list[i]);
        const fd = new FormData();
        fd.set("vehicleId", vehicleId);
        fd.set("file", blob, "foto.jpg");
        const res = await uploadPhoto(fd);
        if (!res.ok) {
          failed++;
          setError(res.error);
        }
      } catch {
        failed++;
        setError("No pudimos leer esa foto. Prueba con otra o tómala de nuevo.");
      }
    }
    setProgress(null);
    if (input.current) input.current.value = "";
    if (failed < list.length) startTransition(() => router.refresh());
  }

  return (
    <section className={card} aria-labelledby="fotos-title">
      <div className={`${cardHeader} flex flex-wrap items-center justify-between gap-3`}>
        <div>
          <h2 id="fotos-title" className={cardTitle}>
            Fotos del vehículo
          </h2>
          <p className={cardSubtitle}>
            {photos.length === 0
              ? "Toma fotos del estado del carro"
              : `${photos.length} foto${photos.length === 1 ? "" : "s"} · toca una para marcar`}
          </p>
        </div>
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={busy}
          className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-accent px-5 text-base font-semibold text-white shadow-[0_8px_24px_-8px_rgba(242,107,29,0.7)] transition hover:bg-accent-2 active:scale-[0.98] disabled:opacity-60"
        >
          <span aria-hidden className="text-xl leading-none">
            📷
          </span>
          {progress ?? (pending ? "Actualizando…" : "Agregar foto")}
        </button>
        <input
          ref={input}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(e) => onFiles(e.target.files)}
        />
      </div>

      {error && (
        <p role="alert" className="mx-5 mt-4 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">
          {error}
        </p>
      )}

      {photos.length === 0 ? (
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={busy}
          className="m-5 flex w-[calc(100%-2.5rem)] flex-col items-center gap-2 rounded-xl border-2 border-dashed border-line px-4 py-10 text-slate-400 transition hover:border-accent/60 hover:text-slate-200"
        >
          <span className="text-3xl" aria-hidden>
            📷
          </span>
          <span className="text-sm">Aún no hay fotos. Toca aquí para tomar la primera.</span>
        </button>
      ) : (
        <ul className="grid grid-cols-2 gap-3 p-5 sm:grid-cols-3 lg:grid-cols-4">
          {photos.map((p, n) => (
            <li key={p.id}>
              <Link
                href={`/vehicle/${vehicleId}/foto/${p.id}`}
                className="group relative block aspect-[4/3] overflow-hidden rounded-xl border border-line bg-panel-2"
              >
                {p.url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={p.url}
                    alt={`Foto ${n + 1} del vehículo`}
                    loading="lazy"
                    className="size-full object-cover transition duration-300 group-hover:scale-105"
                  />
                ) : (
                  <span className="flex size-full items-center justify-center text-xs text-slate-500">Sin vista</span>
                )}
                {p.pins > 0 && (
                  <span className="absolute top-2 right-2 rounded-full bg-accent px-2 py-0.5 text-xs font-semibold text-white shadow">
                    📍 {p.pins}
                  </span>
                )}
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-3 pt-6 pb-2 text-xs font-medium text-white opacity-0 transition group-hover:opacity-100">
                  Marcar en esta foto →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
