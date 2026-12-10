import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { AppHeader, AppHeaderSkeleton } from "@/components/app-header";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { statusInfo } from "@/lib/status";

export const metadata: Metadata = {
  title: "Ficha del vehículo · Seguimiento de Taller",
};

type Params = Promise<{ id: string }>;

export default function VehiclePage({ params }: { params: Params }) {
  return (
    <div className="flex flex-1 flex-col">
      <Suspense fallback={<AppHeaderSkeleton />}>
        <AppHeader />
      </Suspense>
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6">
        <Link href="/dashboard" className="inline-flex min-h-11 items-center self-start text-sm font-medium text-slate-600 hover:text-navy">
          ← Volver al panel
        </Link>
        <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-slate-200/70" />}>
          <VehicleDetail params={params} />
        </Suspense>
      </main>
    </div>
  );
}

async function VehicleDetail({ params }: { params: Params }) {
  await requireStaff();
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();

  const supabase = await createClient();
  const { data: v } = await supabase
    .from("vehicles")
    .select(
      "id, placa, brand, model, year, mileage, body_type, status, created_at, customer:customers(name, whatsapp, email), creator:profiles(name, email)",
    )
    .eq("id", id)
    .maybeSingle();

  if (!v) notFound();
  const s = statusInfo(v.status);

  return (
    <>
      <section className="flex flex-col gap-4 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2">
          <p className="self-start rounded-md bg-amber px-3 py-1 font-display text-3xl font-semibold tracking-wider text-navy">
            {v.placa}
          </p>
          <h1 className="font-display text-xl font-semibold text-navy">
            {[v.brand, v.model, v.year].filter(Boolean).join(" ") || "Sin datos del vehículo"}
          </h1>
        </div>
        <span className={`self-start rounded-full px-3 py-1.5 text-sm font-medium ring-1 sm:self-center ${s.tone}`}>
          {s.label}
        </span>
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          <h2 className="font-display text-lg font-semibold text-navy">Vehículo</h2>
          <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
            <Item label="Carrocería" value={v.body_type || "—"} />
            <Item label="Kilometraje" value={v.mileage != null ? `${v.mileage.toLocaleString("es-CO")} km` : "—"} />
            <Item
              label="Ingresó"
              value={new Date(v.created_at).toLocaleString("es-CO", {
                dateStyle: "medium",
                timeStyle: "short",
                timeZone: "America/Bogota",
              })}
            />
            <Item label="Recibió" value={v.creator?.name || v.creator?.email || "—"} />
          </dl>
        </section>

        <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          <h2 className="font-display text-lg font-semibold text-navy">Cliente</h2>
          {v.customer ? (
            <dl className="mt-3 grid gap-y-3 text-sm">
              <Item label="Nombre" value={v.customer.name} />
              <Item label="WhatsApp" value={`+${v.customer.whatsapp}`} />
              {v.customer.email && <Item label="Correo" value={v.customer.email} />}
            </dl>
          ) : (
            <p className="mt-3 text-sm text-slate-600">Sin cliente asociado.</p>
          )}
        </section>
      </div>

      <section className="rounded-2xl border-2 border-dashed border-slate-300 p-8 text-center">
        <p className="font-display text-lg font-semibold text-navy">Fotos y diagnóstico</p>
        <p className="mt-1 text-slate-600">
          Aquí podrás tomar fotos y marcar daños. Llega en la siguiente fase.
        </p>
      </section>
    </>
  );
}

function Item({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-slate-500">{label}</dt>
      <dd className="font-medium text-ink">{value}</dd>
    </div>
  );
}
