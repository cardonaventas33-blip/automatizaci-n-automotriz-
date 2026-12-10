import Link from "next/link";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { btnPrimary, card } from "@/lib/ui";

const pasos = [
  {
    titulo: "Recepción rápida",
    texto: "Registra cliente y vehículo en segundos. La placa avisa si el carro ya estuvo aquí.",
  },
  {
    titulo: "Diagnóstico 3D",
    texto: "Toca las zonas del carro en 3D y arma la orden de servicio con un clic.",
  },
  {
    titulo: "Seguimiento en vivo",
    texto: "Tu cliente recibe un link por WhatsApp y ve el estado de su carro sin llamar.",
  },
];

export default function Home() {
  return (
    <main className="flex flex-1 flex-col">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Logo />
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link href="/login" className="min-h-11 content-center rounded-lg px-4 text-sm font-medium text-slate-200 hover:text-ink">
              Iniciar sesión
            </Link>
          </div>
        </div>
      </header>

      <section className="bg-[radial-gradient(ellipse_at_top_right,rgba(242,107,29,0.16),transparent_55%)]">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-6 py-20 sm:py-28">
          <p className="text-sm font-medium tracking-widest text-accent uppercase">
            Plataforma para asesores automotrices
          </p>
          <h1 className="font-display text-4xl leading-tight font-semibold text-balance text-ink sm:text-6xl">
            Tu cliente ve su carro en el taller, paso a paso.
          </h1>
          <p className="max-w-2xl text-lg text-pretty text-slate-300">
            Recibe el vehículo, diagnostica en 3D y comparte el avance por WhatsApp. Menos llamadas, más confianza.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/login" className={`${btnPrimary} px-6`}>
              Iniciar sesión →
            </Link>
            <span className="inline-flex items-center gap-2 text-sm text-slate-400">
              <span className="size-2 rounded-full bg-ok" aria-hidden="true" />
              Versión de prueba
            </span>
          </div>
        </div>
      </section>

      <section className="mx-auto grid w-full max-w-6xl gap-4 px-6 pb-16 sm:grid-cols-3">
        {pasos.map((paso, i) => (
          <article key={paso.titulo} className={`${card} p-6`}>
            <span className="font-display text-sm font-semibold text-accent">0{i + 1}</span>
            <h2 className="mt-2 font-display text-lg font-semibold text-ink">{paso.titulo}</h2>
            <p className="mt-2 text-slate-400">{paso.texto}</p>
          </article>
        ))}
      </section>

      <footer className="mt-auto border-t border-line px-6 py-6 text-center text-sm text-slate-500">
        Seguimiento Taller
      </footer>
    </main>
  );
}
