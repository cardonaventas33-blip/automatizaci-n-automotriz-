import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { AppHeader, AppHeaderSkeleton } from "@/components/app-header";
import { requireStaff } from "@/lib/auth";
import { formatFecha, formatFechaHora, formatHora } from "@/lib/dates";
import { COMPONENTS } from "@/lib/services";
import { createClient } from "@/lib/supabase/server";
import { statusInfo } from "@/lib/status";
import { card, cardHeader, cardSubtitle, cardTitle } from "@/lib/ui";
import { OrderViewer } from "./order-viewer";
import { PhotosCard, type PhotoThumb } from "./photos-card";
import { ServiceWork } from "./service-work";
import { SignaturesCard, type SignatureView } from "./signatures-card";
import { VehicleActions } from "./vehicle-actions";
import type { Worker } from "@/lib/workers";

export const metadata: Metadata = {
  title: "Ficha del vehículo · Seguimiento Taller",
};

type Params = Promise<{ id: string }>;
type Search = Promise<{ creada?: string | string[] }>;

export default function VehiclePage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Search;
}) {
  return (
    <div className="flex flex-1 flex-col">
      <Suspense fallback={<AppHeaderSkeleton />}>
        <AppHeader />
      </Suspense>
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-5 px-4 py-6 sm:px-6">
        <Link
          href="/dashboard"
          className="inline-flex min-h-11 items-center self-start text-sm font-medium text-slate-400 hover:text-ink"
        >
          ← Volver al panel
        </Link>
        <Suspense
          fallback={<div className="h-72 animate-pulse rounded-2xl bg-panel" />}
        >
          <VehicleDetail params={params} searchParams={searchParams} />
        </Suspense>
      </main>
    </div>
  );
}

async function VehicleDetail({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Search;
}) {
  await requireStaff();
  const { id } = await params;
  const { creada } = await searchParams;
  if (!z.string().uuid().safeParse(id).success) notFound();

  const supabase = await createClient();
  const [
    { data: v },
    { data: items },
    { data: photoRows },
    { data: events },
    { data: techRows },
  ] = await Promise.all([
    supabase
      .from("vehicles")
      .select(
        "id, public_id, placa, brand, model, year, mileage, body_type, status, created_at, received_at, customer:customers(name, whatsapp, email), creator:profiles(name, email)",
      )
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("service_items")
      .select(
        "id, component, service_label, note, done, done_at, technician_id, approval, responded_at, created_at",
      )
      .eq("vehicle_id", id)
      .order("created_at"),
    supabase
      .from("photos")
      .select("id, storage_path, annotations(count)")
      .eq("vehicle_id", id)
      .order("created_at"),
    supabase
      .from("vehicle_events")
      .select("id, status, note, created_at, actor:profiles(name, email)")
      .eq("vehicle_id", id)
      .order("created_at", { ascending: false }),
    supabase
      .from("workers")
      .select("id, name, trade, active")
      .eq("trade", "tecnico")
      .order("name"),
  ]);

  if (!v) notFound();

  // Firmas de ESTA visita (desde la última recepción).
  const { data: sigRows } = await supabase
    .from("vehicle_signatures")
    .select(
      "kind, signer_name, image, created_at, collector:profiles(name, email)",
    )
    .eq("vehicle_id", v.id)
    .gte("created_at", v.received_at)
    .order("created_at", { ascending: false });
  const signatures: SignatureView[] = (sigRows ?? []).map((r) => ({
    kind: r.kind,
    signerName: r.signer_name,
    image: r.image,
    when: formatFechaHora(r.created_at),
    collectedBy: r.collector?.name || r.collector?.email || "—",
  }));
  const technicians: Worker[] = (techRows ?? []).map((t) => ({
    ...t,
    trade: "tecnico" as const,
  }));

  // Las fotos son privadas: se muestran con enlaces temporales (1 hora).
  const photoList = photoRows ?? [];
  const { data: signed } = photoList.length
    ? await supabase.storage.from("vehicle-photos").createSignedUrls(
        photoList.map((p) => p.storage_path),
        3600,
      )
    : { data: [] };
  const urlByPath = new Map((signed ?? []).map((u) => [u.path, u.signedUrl]));
  const photos: PhotoThumb[] = photoList.map((p) => ({
    id: p.id,
    url: urlByPath.get(p.storage_path) ?? null,
    pins: p.annotations?.[0]?.count ?? 0,
  }));
  const s = statusInfo(v.status);
  const services = items ?? [];
  const marked = [...new Set(services.map((i) => i.component))];
  const justCreated = creada === "1";
  const orderNo = v.id.slice(0, 6).toUpperCase();

  return (
    <>
      {justCreated && (
        <section
          role="status"
          className="flex flex-col items-center gap-3 rounded-2xl border border-ok/30 bg-[radial-gradient(ellipse_at_center,rgba(34,197,94,0.18),transparent_70%)] px-6 py-8 text-center"
        >
          <span className="flex size-20 animate-[popIn_500ms_ease-out] items-center justify-center rounded-full border-4 border-ok text-4xl text-ok shadow-[0_0_40px_rgba(34,197,94,0.45)]">
            ✓
          </span>
          <h1 className="font-display text-2xl font-semibold text-ink sm:text-3xl">
            ¡Orden de servicio generada con éxito!
          </h1>
          <p className="text-sm text-slate-400">
            Orden #{orderNo} <span className="mx-1 text-slate-600">|</span>{" "}
            Cliente: {v.customer?.name ?? "—"}
            <span className="mx-1 text-slate-600">|</span> Placa: {v.placa}
          </p>
          <p className="text-sm text-slate-400">
            Recibido el{" "}
            <strong className="text-ink">{formatFecha(v.received_at)}</strong> a
            las{" "}
            <strong className="text-ink">{formatHora(v.received_at)}</strong>
          </p>
        </section>
      )}

      <section
        className={`${card} flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between`}
      >
        <div className="flex items-center gap-4">
          <p className="rounded-lg bg-accent px-3 py-1 font-display text-2xl font-semibold tracking-wider text-white sm:text-3xl">
            {v.placa}
          </p>
          <div>
            <p className="font-display text-lg font-semibold text-ink">
              {[v.brand, v.model, v.year].filter(Boolean).join(" ") ||
                "Sin datos del vehículo"}
            </p>
            <p className="text-sm text-slate-400">Orden #{orderNo}</p>
            <p className="text-sm text-slate-400">
              <span aria-hidden>🕒 </span>Recibido:{" "}
              <span className="text-ink">{formatFechaHora(v.received_at)}</span>
            </p>
          </div>
        </div>
        <span
          className={`self-start rounded-full px-3 py-1.5 text-sm font-medium ring-1 sm:self-center ${s.tone}`}
        >
          {s.label}
        </span>
      </section>

      <VehicleActions
        vehicleId={v.id}
        publicId={v.public_id}
        placa={v.placa}
        status={v.status}
        customerName={v.customer?.name ?? null}
        customerWhatsapp={v.customer?.whatsapp ?? null}
      />

      <SignaturesCard
        vehicleId={v.id}
        customerName={v.customer?.name ?? null}
        signatures={signatures}
        highlight={
          v.status === "listo_entrega" || v.status === "entregado"
            ? "entrega"
            : "recepcion"
        }
      />

      <PhotosCard vehicleId={v.id} photos={photos} />

      <div className="grid gap-5 lg:grid-cols-[minmax(320px,400px)_1fr]">
        <div className="flex flex-col gap-5">
          <section className={card}>
            <div className={cardHeader}>
              <h2 className={cardTitle}>Servicios de la orden</h2>
              <p className={cardSubtitle}>
                {services.length} en total
                {services.length > 0 &&
                  ` · Cliente: ${services.filter((x) => x.approval === "aprobado").length} aprobados, ${
                    services.filter((x) => x.approval === "rechazado").length
                  } rechazados, ${services.filter((x) => x.approval === "pendiente").length} sin responder`}
              </p>
            </div>
            {services.length === 0 ? (
              <p className="p-5 text-sm text-slate-400">
                Esta orden todavía no tiene servicios marcados.
              </p>
            ) : (
              <ol className="flex flex-col gap-2 p-5">
                {services.map((it, n) => (
                  <li
                    key={it.id}
                    className="flex flex-col gap-2.5 rounded-lg border border-line bg-panel-2 px-3 py-2.5"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-sm text-slate-500 tabular-nums">
                        {n + 1}.
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-ink">
                          {it.service_label}
                        </p>
                        <p className="text-xs text-slate-400">
                          {COMPONENTS.find((c) => c.key === it.component)
                            ?.title ?? it.component}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${
                            it.approval === "aprobado"
                              ? "bg-ok/10 text-ok ring-ok/40"
                              : it.approval === "rechazado"
                                ? "bg-red-500/10 text-red-400 ring-red-400/40"
                                : "text-slate-400 ring-line"
                          }`}
                          title={
                            it.responded_at
                              ? `Respondió: ${formatDate(it.responded_at)}`
                              : undefined
                          }
                        >
                          {it.approval === "aprobado"
                            ? "✓ Aprobado"
                            : it.approval === "rechazado"
                              ? "✗ Rechazado"
                              : "Sin respuesta"}
                        </span>
                      </div>
                    </div>
                    {it.approval !== "rechazado" && (
                      <ServiceWork
                        serviceId={it.id}
                        technicianId={it.technician_id}
                        done={it.done}
                        doneAt={it.done_at ? formatFechaHora(it.done_at) : null}
                        technicians={technicians}
                      />
                    )}
                  </li>
                ))}
              </ol>
            )}
          </section>

          <section className={card}>
            <div className={cardHeader}>
              <h2 className={cardTitle}>Cliente</h2>
            </div>
            {v.customer ? (
              <dl className="grid gap-y-3 p-5 text-sm">
                <Item label="Nombre" value={v.customer.name} />
                <Item label="WhatsApp" value={`+${v.customer.whatsapp}`} />
                {v.customer.email && (
                  <Item label="Correo" value={v.customer.email} />
                )}
              </dl>
            ) : (
              <p className="p-5 text-sm text-slate-400">
                Sin cliente asociado.
              </p>
            )}
          </section>

          <section className={card}>
            <div className={cardHeader}>
              <h2 className={cardTitle}>Vehículo</h2>
            </div>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 p-5 text-sm">
              <Item label="Carrocería" value={v.body_type || "—"} />
              <Item
                label="Kilometraje"
                value={
                  v.mileage != null
                    ? `${v.mileage.toLocaleString("es-CO")} km`
                    : "—"
                }
              />
              <Item label="Ingresó" value={formatFechaHora(v.received_at)} />
              <Item
                label="Recibió"
                value={v.creator?.name || v.creator?.email || "—"}
              />
            </dl>
          </section>

          <section className={card}>
            <div className={cardHeader}>
              <h2 className={cardTitle}>Historial</h2>
              <p className={cardSubtitle}>Cambios de estado y notas</p>
            </div>
            <ol className="flex flex-col gap-4 p-5">
              {(events ?? []).map((e) => (
                <li key={e.id} className="relative border-l-2 border-line pl-4">
                  <span
                    className="absolute top-1 -left-[7px] size-3 rounded-full bg-accent"
                    aria-hidden
                  />
                  <p className="text-sm font-medium text-ink">
                    {statusInfo(e.status).label}
                  </p>
                  {e.note && <p className="text-sm text-slate-300">{e.note}</p>}
                  <p className="text-xs text-slate-500">
                    {e.actor?.name || e.actor?.email || "Cliente"} ·{" "}
                    {formatDate(e.created_at)}
                  </p>
                </li>
              ))}
              <li className="relative border-l-2 border-line pl-4">
                <span
                  className="absolute top-1 -left-[7px] size-3 rounded-full bg-slate-500"
                  aria-hidden
                />
                <p className="text-sm font-medium text-ink">
                  Recibido en el taller
                </p>
                <p className="text-xs text-slate-500">
                  {formatDate(v.created_at)}
                </p>
              </li>
            </ol>
          </section>
        </div>

        <section
          className={`${card} flex flex-col overflow-hidden lg:sticky lg:top-24 lg:self-start`}
        >
          <div className={cardHeader}>
            <h2 className={cardTitle}>Vista 3D de la orden</h2>
            <p className={cardSubtitle}>En naranja: zonas con servicios</p>
          </div>
          <div className="relative h-[360px] sm:h-[460px] lg:h-[min(600px,calc(100dvh-190px))]">
            <OrderViewer marked={marked} />
          </div>
        </section>
      </div>
    </>
  );
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleString("es-CO", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/Bogota",
  });
}

function Item({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-slate-500">{label}</dt>
      <dd className="font-medium text-slate-100">{value}</dd>
    </div>
  );
}
