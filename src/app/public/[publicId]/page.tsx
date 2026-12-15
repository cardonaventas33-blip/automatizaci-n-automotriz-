import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import type { Database } from "@/lib/database.types";
import { formatFechaHora } from "@/lib/dates";
import { COMPONENTS } from "@/lib/services";
import { STATUSES, statusInfo } from "@/lib/status";
import { createAdminClient } from "@/lib/supabase/admin";
import { ServicesApproval } from "./services-approval";
import { card, cardHeader, cardSubtitle, cardTitle } from "@/lib/ui";

export const metadata: Metadata = {
  title: "Seguimiento de tu vehículo",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

type Params = Promise<{ publicId: string }>;

/** Lo que devuelve la función get_tracking de la base de datos. */
type Tracking = {
  placa: string;
  brand: string;
  model: string;
  year: number | null;
  status: string;
  can_respond: boolean;
  received_at: string;
  last_received_at: string;
  updated_at: string;
  customer_first_name: string;
  services: {
    id: string;
    component: string;
    label: string;
    done: boolean;
    approval: "pendiente" | "aprobado" | "rechazado";
  }[];
  events: { status: string; note: string; at: string }[];
  photos: { id: string; path: string; at: string; pins: { x: number; y: number; text: string }[] }[];
  signatures?: { kind: "recepcion" | "entrega"; name: string; image: string; at: string }[];
};

const SIGN_KIND = {
  recepcion: { title: "Firma al recibir", note: "Aceptaste la orden y el estado en que dejaste el vehículo", pending: "" },
  entrega: { title: "Firma al entregar", note: "Recibiste tu vehículo a conformidad", pending: "La firmas cuando recojas tu vehículo" },
} as const;

export default function PublicTrackingPage({ params }: { params: Params }) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b border-line bg-panel/80 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <Logo />
          <ThemeToggle />
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-3xl min-w-0 flex-1 flex-col gap-5 overflow-x-clip px-4 py-6">
        <Suspense fallback={<div className="h-72 animate-pulse rounded-2xl bg-panel" />}>
          <Tracking params={params} />
        </Suspense>
      </main>
    </div>
  );
}

async function Tracking({ params }: { params: Params }) {
  const { publicId } = await params;
  if (!z.string().uuid().safeParse(publicId).success) notFound();

  // Cliente sin sesión: solo puede usar la función pública get_tracking.
  const supabase = createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  const { data, error } = await supabase.rpc("get_tracking", { p_public_id: publicId });
  if (error) console.error("get_tracking", error.message);
  if (!data) notFound();
  const t = data as Tracking;

  // Enlaces temporales (1 hora) para las fotos privadas.
  const admin = createAdminClient();
  const urls = new Map<string, string>();
  if (admin && t.photos.length) {
    const { data: signed } = await admin.storage.from("vehicle-photos").createSignedUrls(
      t.photos.map((p) => p.path),
      3600,
    );
    for (const s of signed ?? []) if (s.path && s.signedUrl) urls.set(s.path, s.signedUrl);
  }

  const signatures = (t.signatures ?? []).filter((g) => g.image?.startsWith("data:image/png;base64,"));
  const current = statusInfo(t.status);
  const stepIndex = STATUSES.findIndex((s) => s.value === t.status);
  const car = [t.brand, t.model, t.year].filter(Boolean).join(" ");
  const tallerWhatsapp = process.env.TALLER_WHATSAPP?.replace(/\D/g, "");
  const timeline = [
    ...t.events.map((e) => ({ title: statusInfo(e.status).label, note: e.note, at: e.at })),
    { title: "Recibido en el taller", note: "", at: t.received_at },
    ...signatures.map((g) => ({ title: `✍️ ${SIGN_KIND[g.kind].title}`, note: g.name, at: g.at })),
  ].sort((a, b) => b.at.localeCompare(a.at));

  return (
    <>
      <section className={`${card} flex flex-col gap-4 p-5`}>
        <div>
          <p className="text-sm text-slate-400">
            {t.customer_first_name ? `Hola ${t.customer_first_name} 👋` : "Hola 👋"}
          </p>
          <h1 className="font-display text-2xl font-semibold text-ink">Así va tu vehículo</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <p className="rounded-lg bg-accent px-3 py-1 font-display text-2xl font-semibold tracking-wider text-white">
            {t.placa}
          </p>
          {car && <p className="min-w-0 font-medium break-words text-slate-200">{car}</p>}
        </div>
        <div>
          <p className="text-xs tracking-wide text-slate-500 uppercase">Estado actual</p>
          <p className={`mt-1 inline-block rounded-full px-4 py-2 text-base font-semibold ring-1 ${current.tone}`}>
            {current.label}
          </p>
        </div>

        <ol className="grid grid-cols-6 gap-1.5" aria-label="Avance del servicio">
          {STATUSES.map((s, i) => (
            <li key={s.value} className="flex min-w-0 flex-col gap-1.5">
              <span
                className={`h-2 rounded-full ${
                  i < stepIndex ? "bg-ok" : i === stepIndex ? "bg-accent" : "bg-line"
                }`}
                aria-hidden
              />
              {/* En celular los nombres no caben debajo de cada barra: se muestran solo en pantallas anchas. */}
              <span
                className={`sr-only sm:not-sr-only sm:text-xs sm:leading-tight sm:break-words ${i === stepIndex ? "font-semibold text-ink" : "text-slate-500"}`}
              >
                <span className="sr-only">{i < stepIndex ? "Hecho: " : i === stepIndex ? "Ahora: " : "Pendiente: "}</span>
                {s.label}
              </span>
            </li>
          ))}
        </ol>
        {stepIndex >= 0 && (
          <p className="text-sm text-slate-300 sm:hidden">
            Paso {stepIndex + 1} de {STATUSES.length}: <strong className="text-ink">{STATUSES[stepIndex].label}</strong>
            {STATUSES[stepIndex + 1] && (
              <span className="block text-xs text-slate-500">Sigue: {STATUSES[stepIndex + 1].label}</span>
            )}
          </p>
        )}
        <p className="text-sm text-slate-400">
          Recibido en el taller: <span className="text-ink">{formatFechaHora(t.last_received_at)}</span>
        </p>
        <p className="text-xs text-slate-500">Última actualización: {formatDate(t.updated_at)}</p>
      </section>

      {t.services.length > 0 && (
        <section className={card}>
          <div className={cardHeader}>
            <h2 className={cardTitle}>Servicios</h2>
            <p className={cardSubtitle}>
              {t.can_respond ? "Revisa y aprueba lo que quieres que hagamos" : "Lo que estamos haciendo en tu vehículo"}
            </p>
          </div>
          <ServicesApproval
            publicId={publicId}
            canRespond={t.can_respond}
            services={t.services.map((s) => ({
              id: s.id,
              label: s.label,
              done: s.done,
              approval: s.approval,
              zone: COMPONENTS.find((c) => c.key === s.component)?.title ?? "",
            }))}
          />
        </section>
      )}

      {t.photos.length > 0 && (
        <section className={card}>
          <div className={cardHeader}>
            <h2 className={cardTitle}>Fotos del diagnóstico</h2>
            <p className={cardSubtitle}>Los números señalan lo que encontramos</p>
          </div>
          <ul className="flex flex-col gap-6 p-5">
            {t.photos.map((p, n) => {
              const url = urls.get(p.path);
              return (
                <li key={p.id} className="flex flex-col gap-3">
                  {url ? (
                    <div className="relative">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={url}
                        alt={`Foto ${n + 1} de tu vehículo`}
                        loading="lazy"
                        className="block w-full rounded-xl border border-line"
                      />
                      {p.pins.map((pin, k) => (
                        <span
                          key={k}
                          style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
                          className="absolute flex size-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-accent text-xs font-bold text-white shadow-[0_0_0_3px_rgba(0,0,0,0.35)]"
                          aria-hidden
                        >
                          {k + 1}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="rounded-xl border border-dashed border-line px-4 py-8 text-center text-sm text-slate-500">
                      Foto no disponible por ahora.
                    </p>
                  )}
                  {p.pins.length > 0 && (
                    <ol className="flex flex-col gap-1.5">
                      {p.pins.map((pin, k) => (
                        <li key={k} className="flex min-w-0 items-start gap-2 text-sm break-words text-slate-200 [overflow-wrap:anywhere]">
                          <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-accent text-[11px] font-bold text-white">
                            {k + 1}
                          </span>
                          {pin.text}
                        </li>
                      ))}
                    </ol>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className={card}>
        <div className={cardHeader}>
          <h2 className={cardTitle}>Línea de tiempo</h2>
        </div>
        <ol className="flex flex-col gap-4 p-5">
          {timeline.map((e, i) => (
            <li key={i} className="relative border-l-2 border-line pl-4">
              <span
                className={`absolute top-1 -left-[7px] size-3 rounded-full ${i === 0 ? "bg-accent" : "bg-slate-500"}`}
                aria-hidden
              />
              <p className="text-sm font-medium text-ink">{e.title}</p>
              {e.note && <p className="text-sm break-words text-slate-300 [overflow-wrap:anywhere]">{e.note}</p>}
              <p className="text-xs text-slate-500">{formatDate(e.at)}</p>
            </li>
          ))}
        </ol>
      </section>

      {signatures.length > 0 && (
        <section className={card}>
          <div className={cardHeader}>
            <h2 className={cardTitle}>Tus firmas</h2>
            <p className={cardSubtitle}>Constancia de lo que firmaste en el taller</p>
          </div>
          <ul className="grid gap-3 p-5 sm:grid-cols-2">
            {(["recepcion", "entrega"] as const).map((k) => {
              const g = signatures.find((x) => x.kind === k);
              if (!g && !SIGN_KIND[k].pending) return null;
              return (
                <li key={k} className="flex flex-col gap-2 rounded-xl border border-line bg-panel-2 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-ink">{SIGN_KIND[k].title}</p>
                    {g ? (
                      <span className="rounded-full bg-ok/10 px-2 py-0.5 text-[11px] font-semibold text-ok ring-1 ring-ok/40">✓ Firmado</span>
                    ) : (
                      <span className="rounded-full px-2 py-0.5 text-[11px] font-semibold text-slate-400 ring-1 ring-line">Pendiente</span>
                    )}
                  </div>
                  {g ? (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={g.image} alt={`Firma de ${g.name}`} className="h-28 w-full rounded-lg bg-white object-contain p-1" />
                      <p className="text-sm break-words text-ink [overflow-wrap:anywhere]">{g.name}</p>
                      <p className="text-xs text-slate-400">
                        {SIGN_KIND[k].note} · {formatDate(g.at)}
                      </p>
                    </>
                  ) : (
                    <p className="text-sm text-slate-400">{SIGN_KIND[k].pending}</p>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {tallerWhatsapp && (
        <a
          href={`https://wa.me/${tallerWhatsapp}?text=${encodeURIComponent(`Hola, tengo una pregunta sobre mi vehículo ${t.placa}.`)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#25D366] px-5 text-base font-semibold text-[#062b16] hover:brightness-105"
        >
          Escribir al taller por WhatsApp
        </a>
      )}
    </>
  );
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Bogota" });
}
