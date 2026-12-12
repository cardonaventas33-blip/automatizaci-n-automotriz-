import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AppHeader, AppHeaderSkeleton } from "@/components/app-header";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { STATUSES, isStatus } from "@/lib/status";
import { btnPrimary, card, input } from "@/lib/ui";
import { VehicleCard } from "./vehicle-card";

export const metadata: Metadata = {
  title: "Panel de control · Seguimiento Taller",
};

type SearchParams = Promise<{
  q?: string | string[];
  estado?: string | string[];
}>;

export default function DashboardPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <div className="flex flex-1 flex-col">
      <Suspense fallback={<AppHeaderSkeleton />}>
        <AppHeader />
      </Suspense>
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6">
        <Suspense fallback={<ListSkeleton />}>
          <VehicleBoard searchParams={searchParams} />
        </Suspense>
      </main>
    </div>
  );
}

function first(v: string | string[] | undefined) {
  return Array.isArray(v) ? v[0] : v;
}

/** Medianoche de hoy en Colombia (UTC-5), sin importar dónde corra el servidor. */
function startOfTodayBogota() {
  const now = new Date(Date.now() - 5 * 3600_000);
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 5),
  );
}

async function VehicleBoard({ searchParams }: { searchParams: SearchParams }) {
  await requireStaff();
  const params = await searchParams;
  // Limpiamos lo que llega en la dirección antes de usarlo en la consulta
  const q = (first(params.q) ?? "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 8);
  const estadoRaw = first(params.estado);
  const estado = isStatus(estadoRaw) ? estadoRaw : "";

  const supabase = await createClient();

  let query = supabase
    .from("vehicles")
    .select(
      "id, placa, brand, model, year, status, received_at, customer:customers(name), service_items(count), photos(storage_path, created_at)",
    )
    .order("received_at", { ascending: false })
    .limit(100)
    // Solo la primera foto de cada carro (la de recepción), para la miniatura.
    .order("created_at", { referencedTable: "photos", ascending: true })
    .limit(1, { referencedTable: "photos" });

  if (q) query = query.ilike("placa", `%${q}%`);
  if (estado) query = query.eq("status", estado);
  else query = query.neq("status", "entregado");

  const [{ data: vehicles, error }, inPlant, newToday, diag] =
    await Promise.all([
      query,
      supabase
        .from("vehicles")
        .select("id", { count: "exact", head: true })
        .neq("status", "entregado"),
      supabase
        .from("vehicles")
        .select("id", { count: "exact", head: true })
        .gte("received_at", startOfTodayBogota().toISOString()),
      supabase
        .from("vehicles")
        .select("id", { count: "exact", head: true })
        .eq("status", "en_diagnostico"),
    ]);

  // Las fotos son privadas: pedimos enlaces temporales (1 hora) para las miniaturas.
  const paths = (vehicles ?? []).flatMap(
    (v) => v.photos?.[0]?.storage_path ?? [],
  );
  const { data: signed } = paths.length
    ? await supabase.storage
        .from("vehicle-photos")
        .createSignedUrls(paths, 3600)
    : { data: [] };
  const thumbByPath = new Map((signed ?? []).map((u) => [u.path, u.signedUrl]));

  return (
    <>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-ink sm:text-3xl">
            Panel de control
          </h1>
          <p className="mt-1 text-slate-400">
            Vehículos en planta y su estado.
          </p>
        </div>
        <Link
          href="/vehicle/new"
          className={`${btnPrimary} min-h-14 px-6 text-lg`}
        >
          <span aria-hidden="true" className="text-2xl leading-none">
            +
          </span>{" "}
          Nueva recepción
        </Link>
      </div>

      <section
        aria-label="Resumen"
        className="grid grid-cols-3 gap-3 sm:max-w-2xl"
      >
        <Kpi label="En planta" value={inPlant.count ?? 0} />
        <Kpi label="Nuevos hoy" value={newToday.count ?? 0} accent />
        <Kpi label="En diagnóstico" value={diag.count ?? 0} />
      </section>

      <form className="flex flex-col gap-3 sm:flex-row" role="search">
        <label className="sr-only" htmlFor="q">
          Buscar por placa
        </label>
        <input
          id="q"
          name="q"
          defaultValue={q}
          placeholder="Buscar por placa (ej. ABC123)"
          autoComplete="off"
          className={`${input} flex-1 uppercase placeholder:normal-case`}
        />
        <label className="sr-only" htmlFor="estado">
          Filtrar por estado
        </label>
        <select
          id="estado"
          name="estado"
          defaultValue={estado}
          className={`${input} sm:w-56`}
        >
          <option value="">En planta (todos)</option>
          {STATUSES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
        <button type="submit" className={`${btnPrimary} px-6`}>
          Buscar
        </button>
      </form>

      {error ? (
        <p
          role="alert"
          className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-red-300"
        >
          No pudimos cargar los vehículos. Intenta de nuevo en un momento.
        </p>
      ) : !vehicles || vehicles.length === 0 ? (
        <div className={`${card} p-10 text-center`}>
          <p className="font-display text-lg font-semibold text-ink">
            {q || estado
              ? "No hay vehículos con esa búsqueda"
              : "Todavía no hay vehículos en planta"}
          </p>
          <p className="mt-1 text-slate-400">
            {q || estado
              ? "Prueba con otra placa o quita el filtro."
              : "Toca «Nueva recepción» para registrar el primero."}
          </p>
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {vehicles.map((v) => {
            const count = v.service_items?.[0]?.count ?? 0;
            const photoPath = v.photos?.[0]?.storage_path;
            const thumb = photoPath ? thumbByPath.get(photoPath) : undefined;
            return (
              <li key={v.id}>
                <VehicleCard
                  id={v.id}
                  placa={v.placa}
                  description={[v.brand, v.model, v.year]
                    .filter(Boolean)
                    .join(" ")}
                  customerName={v.customer?.name ?? null}
                  status={v.status}
                  createdAt={v.received_at}
                  services={count}
                  thumb={thumb ?? null}
                />
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

function Kpi({
  label,
  value,
  accent = false,
}: {
  label: string;
  value: number;
  accent?: boolean;
}) {
  return (
    <div className={`${card} p-4`}>
      <p className="text-xs text-slate-400 sm:text-sm">{label}</p>
      <p
        className={`font-display text-3xl font-semibold tabular-nums ${accent ? "text-accent" : "text-ink"}`}
      >
        {value}
      </p>
    </div>
  );
}

function ListSkeleton() {
  return (
    <div
      className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
      aria-label="Cargando vehículos"
    >
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-40 animate-pulse rounded-2xl bg-panel" />
      ))}
    </div>
  );
}
