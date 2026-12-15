"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/dashboard", label: "Panel de control", short: "Panel" },
  { href: "/vehicle/new", label: "Recepción y diagnóstico 3D", short: "Recepción" },
  { href: "/lavado", label: "Lavado", short: "Lavado" },
  { href: "/guia", label: "Guía", short: "Guía" },
];

const ADMIN_LINKS = [
  { href: "/admin/users", label: "Usuarios", short: "Usuarios" },
  { href: "/admin/personal", label: "Personal", short: "Personal" },
  { href: "/activity", label: "Actividad", short: "Actividad" },
];

export function NavLinks({ isAdmin = false }: { isAdmin?: boolean }) {
  const path = usePathname();
  return (
    <nav aria-label="Principal" className="flex items-stretch gap-1 overflow-x-auto">
      {(isAdmin ? [...LINKS, ...ADMIN_LINKS] : LINKS).map((l) => {
        const active = path === l.href;
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? "page" : undefined}
            className={`relative flex min-h-11 items-center px-2.5 text-sm sm:px-3 font-medium whitespace-nowrap transition ${
              active ? "text-accent" : "text-slate-300 hover:text-ink"
            }`}
          >
            <span className="sm:hidden">{l.short}</span>
            <span className="hidden sm:inline">{l.label}</span>
            {active && <span className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-accent" />}
          </Link>
        );
      })}
    </nav>
  );
}
