import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AppHeader, AppHeaderSkeleton } from "@/components/app-header";
import { requireAdmin } from "@/lib/auth";
import { statusInfo } from "@/lib/status";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Actividad · Seguimiento Taller",
};

const ACTIONS: Record<string, { label: string; icon: string }> = {
  vehiculo_creado: { label: "Recibió un vehículo", icon: "🚗" },
  estado_cambiado: { label: "Cambió el estado", icon: "🔄" },
  vehiculo_borrado: { label: "Borró un vehículo", icon: "🗑️" },
  cliente_creado: { label: "Registró un cliente", icon: "👤" },
  foto_subida: { label: "Subió una foto", icon: "📷" },
  foto_borrada: { label: "Borró una foto", icon: "🗑️" },
  marca_puesta: { label: "Puso una marca", icon: "📍" },
  marca_quitada: { label: "Quitó una marca", icon: "✖️" },
  usuario_creado: { label: "Se creó una cuenta", icon: "🆕" },
  usuario_activado: { label: "Activó una cuenta", icon: "✅" },
  usuario_desactivado: { label: "Desactivó una cuenta", icon: "⛔" },
  personal_creado: { label: "Agregó a alguien del personal", icon: "👷" },
  personal_editado: { label: "Editó a alguien del personal", icon: "👷" },
  firma_recepcion: { label: "El cliente firmó al recibir", icon: "✍️" },
  firma_entrega: { label: "El cliente firmó al entregar", icon: "✍️" },
  servicio_hecho: { label: "Terminó un servicio", icon: "✅" },
  lavado_creado: { label: "Registró un lavado", icon: "🧽" },
  lavado_estado: { label: "Cambió el estado de un lavado", icon: "🚿" },
  combo_creado: { label: "Creó un combo de lavado", icon: "➕" },
  combo_editado: { label: "Editó un combo de lavado", icon: "✏️" },
  cliente_respondio: { label: "El cliente respondió los servicios", icon: "🙋" },
  rol_cambiado: { label: "Cambió un rol", icon: "🛡️" },
  nombre_cambiado: { label: "Cambió un nombre", icon: "✏️" },
};

const FILTERS = [
  { value: "", label: "Todo" },
  { value: "vehicle", label: "Vehículos" },
  { value: "photo", label: "Fotos" },
  { value: "annotation", label: "Marcas" },
  { value: "customer", label: "Clientes" },
  { value: "user", label: "Cuentas" },
  { value: "wash", label: "Lavados" },
  { value: "worker", label: "Personal" },
];

type SearchParams = Promise<{ tipo?: string | string[] }>;

export default function ActivityPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="flex flex-1 flex-col">
      <Suspense fallback={<AppHeaderSkeleton />}>
        <AppHeader />
      </Suspense>
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6">
        <div>
          <h1 className="font-display text-2xl font-semibold text-ink">Registro de actividad</h1>
          <p className="text-sm text-slate-400">Quién hizo qué y cuándo. Se llena solo; nadie lo puede editar.</p>
        </div>
        <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-panel" />}>
          <ActivityList searchParams={searchParams} />
        </Suspense>
      </main>
    </div>
  );
}

/** Traduce "en_diagnostico → listo_aprobacion" a nombres legibles. */
function prettyDetail(action: string, detail: string) {
  if (action !== "estado_cambiado") return detail;
  return detail.replace(/([a-z_]+) → ([a-z_]+)$/, (_, a: string, b: string) => `${statusInfo(a).label} → ${statusInfo(b).label}`);
}

async function ActivityList({ searchParams }: { searchParams: SearchParams }) {
  await requireAdmin();
  const raw = (await searchParams).tipo;
  const tipo = FILTERS.some((f) => f.value === raw) ? (raw as string) : "";

  const supabase = await createClient();
  let query = supabase
    .from("activity_logs")
    .select("id, action, target_type, target_id, detail, created_at, actor:profiles(name, email)")
    .order("created_at", { ascending: false })
    .limit(200);
  if (tipo) query = query.eq("target_type", tipo);
  const { data: logs } = await query;

  return (
    <>
      <nav aria-label="Filtrar actividad" className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Link
            key={f.value}
            href={f.value ? `/activity?tipo=${f.value}` : "/activity"}
            aria-current={tipo === f.value ? "page" : undefined}
            className={`flex min-h-11 items-center rounded-full px-4 text-sm font-medium ring-1 transition ${
              tipo === f.value ? "bg-accent text-white ring-accent" : "bg-panel text-slate-300 ring-line hover:ring-slate-500"
            }`}
          >
            {f.label}
          </Link>
        ))}
      </nav>

      <section className="rounded-2xl border border-line bg-panel">
        {logs && logs.length > 0 ? (
          <ol className="divide-y divide-line">
            {logs.map((l) => {
              const a = ACTIONS[l.action] ?? { label: l.action, icon: "•" };
              const who = l.actor?.name || l.actor?.email || (l.action === "cliente_respondio" ? "Cliente (link)" : "Sistema");
              const content = (
                <>
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-panel-2 text-lg" aria-hidden>
                    {a.icon}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm text-ink">
                      <span className="font-semibold">{who}</span> · {a.label}
                    </span>
                    {l.detail && (
                      <span className="block truncate text-sm text-slate-300">{prettyDetail(l.action, l.detail)}</span>
                    )}
                    <span className="block text-xs text-slate-500">{formatDate(l.created_at)}</span>
                  </span>
                </>
              );
              return (
                <li key={l.id}>
                  {l.target_type === "vehicle" && l.action !== "vehiculo_borrado" && l.target_id ? (
                    <Link href={`/vehicle/${l.target_id}`} className="flex gap-3 px-5 py-3 transition hover:bg-panel-2">
                      {content}
                    </Link>
                  ) : (
                    <div className="flex gap-3 px-5 py-3">{content}</div>
                  )}
                </li>
              );
            })}
          </ol>
        ) : (
          <p className="px-5 py-10 text-center text-sm text-slate-400">Todavía no hay actividad registrada aquí.</p>
        )}
      </section>
      {logs?.length === 200 && <p className="text-center text-xs text-slate-500">Se muestran los últimos 200 eventos.</p>}
    </>
  );
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Bogota" });
}
