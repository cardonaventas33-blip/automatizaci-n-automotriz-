import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { signOut } from "@/app/login/actions";
import { Logo } from "./logo";
import { NavLinks } from "./nav-links";
import { ThemeToggle } from "./theme-toggle";

/** Barra superior de las pantallas privadas. Debe ir dentro de un <Suspense>. */
export async function AppHeader() {
  const user = await requireStaff();
  const initials = user.name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-bg/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
        <Link href="/dashboard" aria-label="Ir al panel">
          <Logo />
        </Link>
        <div className="order-3 w-full border-t border-line pt-1 md:order-none md:w-auto md:flex-1 md:border-0 md:pt-0">
          <NavLinks isAdmin={user.role === "admin"} />
        </div>
        <div className="ml-auto flex items-center gap-3">
          <div className="hidden items-center gap-3 rounded-xl border border-line bg-panel px-3 py-1.5 sm:flex">
            <span className="flex size-8 items-center justify-center rounded-full bg-accent/20 text-xs font-semibold text-accent">
              {initials || "U"}
            </span>
            <span className="leading-tight">
              <span className="block text-sm font-medium text-ink">{user.name}</span>
              <span className="block text-xs text-slate-400">
                {user.role === "admin" ? "Administrador" : "Asesor"} · <span className="text-ok">Conectado</span>
              </span>
            </span>
          </div>
          <ThemeToggle />
          <form action={signOut}>
            <button
              type="submit"
              className="min-h-11 rounded-lg border border-line px-4 text-sm font-medium text-slate-200 transition hover:bg-panel-2"
            >
              Salir
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}

export function AppHeaderSkeleton() {
  return <div className="h-[65px] border-b border-line bg-bg" aria-hidden="true" />;
}
