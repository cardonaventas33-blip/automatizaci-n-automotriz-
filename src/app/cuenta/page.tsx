import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AppHeader, AppHeaderSkeleton } from "@/components/app-header";
import { requireStaff } from "@/lib/auth";
import { card, cardHeader, cardSubtitle, cardTitle } from "@/lib/ui";
import { PasswordForm } from "./password-form";

export const metadata: Metadata = {
  title: "Mi cuenta · Seguimiento Taller",
};

export default function CuentaPage() {
  return (
    <div className="flex flex-1 flex-col">
      <Suspense fallback={<AppHeaderSkeleton />}>
        <AppHeader />
      </Suspense>
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6">
        <h1 className="font-display text-2xl font-semibold text-ink">Mi cuenta</h1>
        <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-panel" />}>
          <CuentaContent />
        </Suspense>
      </main>
    </div>
  );
}

async function CuentaContent() {
  const me = await requireStaff();
  return (
    <>
      <section className={card}>
        <dl className="grid gap-y-3 p-5 text-sm">
          <div>
            <dt className="text-xs text-slate-500">Nombre</dt>
            <dd className="text-ink">{me.name}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Correo</dt>
            <dd className="text-ink">{me.email}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Rol</dt>
            <dd className="text-ink">{me.role === "admin" ? "Administrador" : "Asesor"}</dd>
          </div>
        </dl>
      </section>

      <section className={card}>
        <div className={cardHeader}>
          <h2 className={cardTitle}>Cambiar contraseña</h2>
          <p className={cardSubtitle}>Si el administrador te dio una contraseña temporal, cámbiala aquí por una tuya.</p>
        </div>
        <PasswordForm />
      </section>

      <Link href="/guia" className="text-sm font-medium text-accent hover:underline">
        📖 Ver la guía de uso →
      </Link>
    </>
  );
}
