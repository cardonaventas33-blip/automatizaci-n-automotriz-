import type { Metadata } from "next";
import { Suspense } from "react";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { STATUSES, isStatus, statusInfo } from "@/lib/status";
import { signOut } from "@/app/login/actions";

export const metadata: Metadata = {
  title: "Panel · Seguimiento de Taller",
};

type SearchParams = Promise<{ q?: string | string[]; estado?: string | string[] }>;

export default function DashboardPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="flex flex-1 flex-col">
      <Suspense fallback={<HeaderSkeleton />}>
        <Header />
      </Suspense>
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6">
        <Suspense fallback={<ListSkeleton />}>
          <VehicleBoard searchParams={searchParams} />
        </Suspense>
      </main>
    </div>
  );
}

async function Header() {
  const user = await requireStaff();
  return (
    <header className="bg-navy text-paper">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <p className="font-display text-lg font-semibold">
          Seguimiento de <span className="text-amber">Taller</span>
        </p>
        <div className="flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <p className="text-sm font-medium">{user.name}</p>
            <p className="text-xs text-slate-400">{user.role === "admin" ? "Administrador" : "Asesor"}</p>
          </div>
          <form action={signOut}>
            <button
              type="submit"
              className="min-h-11 rounded-lg px-4 text-sm font-medium text-paper ring-1 ring-slate-600 transition hover:bg-ink"
            >
              Salir
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}

function first(v: string | string[] | undefined) {
  return Array.isArray(v) ? v[0] : v;
}

async function VehicleBoard({ searchParams }: { searchParams: SearchParams }) {
  await requireStaff();
  const params = await searchParams;
  // Limpiamos lo que llega en la dirección antes de usarlo en la consulta
  const q = (first(params.q) ?? "").toUpperCase().replace(/[^A-Z0-9ÁÉÍÓÚÑ ]/g, "").trim().slice(0, 40);
  const estadoRaw = first(params.estado);
  const estado = isStatus(estadoRaw) ? estadoRaw : "";

  const supabase = await createClient();

  let query = supabase
    .from("vehicles")
    .select("id, placa, brand, model, year, status, created_at, customer:customers(name)")
    .order("created_at", { ascending: false })
    .limit(100);

  if (q) query = query.ilike("placa", `%${q.replace(/ /g, "")}%`);
  if (estado) query = query.eq("status", estado);
  else query = query.neq("status", "entregado");

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const [{ data: vehicles, error }, inPlant, newToday] = await Promise.all([
    query,
    supabase.from("vehicles").select("id", { count: "exact", head: true }).neq("status", "entregado"),
    supabase
      .from("vehicles")
      .select("id", { count: "exact", head: true })
      .gte("created_at", startOfDay.toISOString()),
  ]);

  return (
    <>
      <section aria-label="Resumen" className="grid grid-cols-2 gap-3 sm:max-w-md">
        <Kpi label="En planta" value={inPlant.count ?? 0} />
        <Kpi label="Nuevos hoy" value={newToday.count ?? 0} />
      </section>

      <form className="flex flex-col gap-3 sm:flex-row" role="search">
        <label className="sr-only" htmlFor="q">Buscar por placa</label>
        <input
          id="q"
          name="q"
          defaultValue={q}
          placeholder="Buscar por placa (ej. ABC123)"
          autoComplete="off"
          className="min-h-12 flex-1 rounded-lg border border-slate-300 bg-white px-4 text-base uppercase outline-none placeholder:normal-case focus:border-navy focus:ring-2 focus:ring-amber/60"
        />
        <label className="sr-only" htmlFor="estado">Filtrar por estado</label>
        <select
          id="estado"
          name="estado"
          defaultValue={estado}
          className="min-h-12 rounded-lg border border-slate-300 bg-white px-4 text-base outline-none focus:border-navy focus:ring-2 focus:ring-amber/60"
        >
          <option value="">En planta (todos)</option>
          {STATUSES.map((s) => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </select>
        <button
          type="submit"
          className="min-h-12 rounded-lg bg-navy px-6 font-semibold text-paper transition hover:bg-ink active:scale-[0.98]"
        >
          Buscar
        </button>
      </form>

      {error ? (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-red-800 ring-1 ring-red-200">
          No pudimos cargar los vehículos. Intenta de nuevo en un momento.
        </p>
      ) : !vehicles || vehicles.length === 0 ? (
        <div className="rounded-2xl bg-white p-10 text-center ring-1 ring-slate-200">
          <p className="font-display text-lg font-semibold text-navy">
            {q || estado ? "No hay vehículos con esa búsqueda" : "Todavía no hay vehículos en planta"}
          </p>
          <p className="mt-1 text-slate-600">
            {q || estado ? "Prueba con otra placa o quita el filtro." : "En la siguiente fase podrás registrar la primera recepción."}
          </p>
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {vehicles.map((v) => {
            const s = statusInfo(v.status);
            return (
              <li key={v.id} className="flex flex-col gap-3 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
                <div className="flex items-start justify-between gap-3">
                  <p className="rounded-md bg-amber px-2.5 py-1 font-display text-lg font-semibold tracking-wider text-navy">
                    {v.placa}
                  </p>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-medium ring-1 ${s.tone}`}>{s.label}</span>
                </div>
                <div>
                  <p className="font-medium text-ink">
                    {[v.brand, v.model, v.year].filter(Boolean).join(" ") || "Sin datos del vehículo"}
                  </p>
                  <p className="text-sm text-slate-600">{v.customer?.name ?? "Sin cliente"}</p>
                </div>
                <p className="text-xs text-slate-500">
                  Ingresó el{" "}
                  {new Date(v.created_at).toLocaleDateString("es-CO", { day: "numeric", month: "short", timeZone: "America/Bogota" })}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

function Kpi({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
      <p className="text-sm text-slate-600">{label}</p>
      <p className="font-display text-3xl font-semibold text-navy tabular-nums">{value}</p>
    </div>
  );
}

function HeaderSkeleton() {
  return <div className="h-[76px] bg-navy" aria-hidden="true" />;
}

function ListSkeleton() {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-label="Cargando vehículos">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-40 animate-pulse rounded-2xl bg-slate-200/70" />
      ))}
    </div>
  );
}
