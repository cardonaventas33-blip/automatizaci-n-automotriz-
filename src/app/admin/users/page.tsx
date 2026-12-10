import type { Metadata } from "next";
import { Suspense } from "react";
import { AppHeader, AppHeaderSkeleton } from "@/components/app-header";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { NewUserForm, UserRow } from "./users-ui";

export const metadata: Metadata = {
  title: "Usuarios · Seguimiento Taller",
};

export default function UsersPage() {
  return (
    <div className="flex flex-1 flex-col">
      <Suspense fallback={<AppHeaderSkeleton />}>
        <AppHeader />
      </Suspense>
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6">
        <div>
          <h1 className="font-display text-2xl font-semibold text-white">Usuarios</h1>
          <p className="text-sm text-slate-400">Crea cuentas para tus asesores y desactiva las que ya no se usan.</p>
        </div>
        <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-panel" />}>
          <UsersList />
        </Suspense>
      </main>
    </div>
  );
}

async function UsersList() {
  const me = await requireAdmin();
  const supabase = await createClient();
  const { data: users } = await supabase
    .from("profiles")
    .select("id, name, email, role, active, created_at")
    .order("active", { ascending: false })
    .order("created_at");

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <section className="rounded-2xl border border-line bg-panel" aria-labelledby="lista-usuarios">
        <h2 id="lista-usuarios" className="border-b border-line px-5 py-4 text-sm font-semibold tracking-wide text-white uppercase">
          Cuentas ({users?.length ?? 0})
        </h2>
        <ul className="divide-y divide-line">
          {(users ?? []).map((u) => (
            <UserRow
              key={u.id}
              user={{
                id: u.id,
                name: u.name || u.email,
                email: u.email,
                role: u.role === "admin" ? "admin" : "asesor",
                active: u.active,
              }}
              isMe={u.id === me.id}
            />
          ))}
        </ul>
      </section>
      <NewUserForm />
    </div>
  );
}
