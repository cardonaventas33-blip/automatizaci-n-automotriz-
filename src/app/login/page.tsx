import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { card } from "@/lib/ui";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Iniciar sesión · Seguimiento Taller",
};

export default function LoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center bg-[radial-gradient(ellipse_at_top,rgba(242,107,29,0.12),transparent_60%)] px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex items-center justify-between gap-3">
          <Link href="/">
            <Logo />
          </Link>
          <ThemeToggle />
        </div>
        <div className={`${card} p-6 sm:p-8`}>
          <h1 className="font-display text-2xl font-semibold text-ink">Iniciar sesión</h1>
          <p className="mt-1 mb-6 text-sm text-slate-400">Solo para asesores y administradores.</p>
          <Suspense fallback={<div className="h-64" aria-hidden="true" />}>
            <LoginForm />
          </Suspense>
        </div>
      </div>
    </main>
  );
}
