import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AppHeader, AppHeaderSkeleton } from "@/components/app-header";
import { ReceptionForm } from "./reception-form";

export const metadata: Metadata = {
  title: "Recepción rápida · Seguimiento de Taller",
};

export default function NewVehiclePage() {
  return (
    <div className="flex flex-1 flex-col">
      <Suspense fallback={<AppHeaderSkeleton />}>
        <AppHeader />
      </Suspense>
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6">
        <div>
          <Link href="/dashboard" className="inline-flex min-h-11 items-center text-sm font-medium text-slate-600 hover:text-navy">
            ← Volver al panel
          </Link>
          <h1 className="font-display text-3xl font-semibold text-navy">Recepción rápida</h1>
          <p className="mt-1 text-slate-600">Empieza por la placa: si el carro ya estuvo aquí, te lo mostramos.</p>
        </div>
        <ReceptionForm />
      </main>
    </div>
  );
}
