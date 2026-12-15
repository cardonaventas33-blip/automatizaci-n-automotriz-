import type { Metadata } from "next";
import { Suspense } from "react";
import { AppHeader, AppHeaderSkeleton } from "@/components/app-header";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Worker } from "@/lib/workers";
import { CombosEditor, WashForm, WashList } from "./lavado-ui";

export const metadata: Metadata = {
  title: "Lavado · Seguimiento Taller",
};

export default function LavadoPage() {
  return (
    <div className="flex flex-1 flex-col">
      <Suspense fallback={<AppHeaderSkeleton />}>
        <AppHeader />
      </Suspense>
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-5 px-4 py-6 sm:px-6">
        <div>
          <h1 className="font-display text-2xl font-semibold text-ink sm:text-3xl">Lavado</h1>
          <p className="mt-1 text-slate-400">Registra el carro, elige el combo y sigue cada lavado del día.</p>
        </div>
        <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-panel" />}>
          <LavadoContent />
        </Suspense>
      </main>
    </div>
  );
}

/** Inicio del día de hoy en Colombia (UTC-5, sin horario de verano). */
function startOfTodayBogota(): string {
  const bogota = new Date(Date.now() - 5 * 3600_000);
  return new Date(Date.UTC(bogota.getUTCFullYear(), bogota.getUTCMonth(), bogota.getUTCDate(), 5)).toISOString();
}

async function LavadoContent() {
  const me = await requireStaff();
  const supabase = await createClient();
  const [{ data: combos }, { data: orders }, { data: washers }] = await Promise.all([
    supabase.from("wash_combos").select("id, name, description, price, active, sort").order("sort").order("created_at"),
    supabase
      .from("wash_orders")
      .select("id, placa, customer_name, whatsapp, combo_name, price, status, note, created_at, washer_id")
      .or(`created_at.gte.${startOfTodayBogota()},status.neq.entregado`)
      .order("created_at", { ascending: false })
      .limit(200),
    supabase.from("workers").select("id, name, trade, active").eq("trade", "lavador").order("name"),
  ]);
  const lavadores: Worker[] = (washers ?? []).map((w) => ({ ...w, trade: "lavador" as const }));
  const all = combos ?? [];

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(320px,420px)_1fr]">
      <div className="flex flex-col gap-5">
        <WashForm combos={all.filter((c) => c.active)} washers={lavadores} />
        {me.role === "admin" && <CombosEditor combos={all} />}
      </div>
      <WashList orders={orders ?? []} since={startOfTodayBogota()} washers={lavadores} />
    </div>
  );
}
