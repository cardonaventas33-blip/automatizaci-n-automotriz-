import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { signOut } from "@/app/login/actions";

/** Barra superior de las pantallas privadas. Debe ir dentro de un <Suspense>. */
export async function AppHeader() {
  const user = await requireStaff();
  return (
    <header className="bg-navy text-paper">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <Link href="/dashboard" className="font-display text-lg font-semibold">
          Seguimiento de <span className="text-amber">Taller</span>
        </Link>
        <div className="flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <p className="text-sm font-medium">{user.name}</p>
            <p className="text-xs text-slate-400">{user.role === "admin" ? "Administrador" : "Asesor"}</p>
          </div>
          <form action={signOut}>
            <button
              type="submit"
              className="min-h-11 rounded-lg px-4 text-sm font-medium text-paper ring-1 ring-slate-600 transition hover:bg-ink"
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
  return <div className="h-[76px] bg-navy" aria-hidden="true" />;
}
