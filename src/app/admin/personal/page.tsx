import type { Metadata } from "next";
import { Suspense } from "react";
import { AppHeader, AppHeaderSkeleton } from "@/components/app-header";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { WorkersEditor } from "./workers-ui";

export const metadata: Metadata = {
  title: "Personal · Seguimiento Taller",
};

export default function PersonalPage() {
  return (
    <div className="flex flex-1 flex-col">
      <Suspense fallback={<AppHeaderSkeleton />}>
        <AppHeader />
      </Suspense>
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6">
        <div>
          <h1 className="font-display text-2xl font-semibold text-ink">Personal del taller</h1>
          <p className="text-sm text-slate-400">
            Técnicos y lavadores. No necesitan cuenta: el asesor elige de esta lista quién hizo cada trabajo.
          </p>
        </div>
        <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-panel" />}>
          <WorkersList />
        </Suspense>
      </main>
    </div>
  );
}

async function WorkersList() {
  await requireAdmin();
  const supabase = await createClient();
  const { data } = await supabase
    .from("workers")
    .select("id, name, trade, active")
    .order("active", { ascending: false })
    .order("name");
  return <WorkersEditor workers={data ?? []} />;
}
