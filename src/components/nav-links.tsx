"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/dashboard", label: "Panel de control" },
  { href: "/vehicle/new", label: "Recepción y diagnóstico 3D" },
];

export function NavLinks() {
  const path = usePathname();
  return (
    <nav aria-label="Principal" className="flex items-stretch gap-1 overflow-x-auto">
      {LINKS.map((l) => {
        const active = path === l.href;
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? "page" : undefined}
            className={`relative flex min-h-11 items-center px-3 text-sm font-medium whitespace-nowrap transition ${
              active ? "text-accent" : "text-slate-300 hover:text-white"
            }`}
          >
            {l.label}
            {active && <span className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-accent" />}
          </Link>
        );
      })}
    </nav>
  );
}
