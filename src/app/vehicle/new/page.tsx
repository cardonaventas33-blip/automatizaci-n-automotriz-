import type { Metadata } from "next";
import { Suspense } from "react";
import { AppHeader, AppHeaderSkeleton } from "@/components/app-header";
import { ReceptionForm } from "./reception-form";

export const metadata: Metadata = {
  title: "Recepción y diagnóstico 3D · Seguimiento Taller",
};

export default function NewVehiclePage() {
  return (
    <div className="flex flex-1 flex-col">
      <Suspense fallback={<AppHeaderSkeleton />}>
        <AppHeader />
      </Suspense>
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-5 px-4 py-6 sm:px-6">
        <div>
          <h1 className="font-display text-2xl font-semibold text-white sm:text-3xl">Recepción rápida</h1>
          <p className="mt-1 text-slate-400">Empieza por la placa. Luego marca en el carro lo que necesita.</p>
        </div>
        <ReceptionForm />
      </main>
    </div>
  );
}
