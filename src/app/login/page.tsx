import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Iniciar sesión · Seguimiento de Taller",
};

export default function LoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center bg-navy px-4 py-12">
      <div className="w-full max-w-sm">
        <Link href="/" className="mb-8 block text-center font-display text-xl font-semibold text-paper">
          Seguimiento de <span className="text-amber">Taller</span>
        </Link>
        <div className="rounded-2xl bg-paper p-6 shadow-xl sm:p-8">
          <h1 className="font-display text-2xl font-semibold text-navy">Iniciar sesión</h1>
          <p className="mt-1 mb-6 text-sm text-slate-600">Solo para asesores y administradores.</p>
          <Suspense fallback={<div className="h-64" aria-hidden="true" />}>
            <LoginForm />
          </Suspense>
        </div>
      </div>
    </main>
  );
}
