import Link from "next/link";

const pasos = [
  {
    titulo: "Recepción rápida",
    texto: "Registra cliente y vehículo en segundos. La placa avisa si el carro ya estuvo aquí.",
  },
  {
    titulo: "Diagnóstico con fotos",
    texto: "Toma fotos desde la tablet y marca cada detalle con un punto y una nota.",
  },
  {
    titulo: "Seguimiento en vivo",
    texto: "Tu cliente recibe un link por WhatsApp y ve el estado de su carro sin llamar.",
  },
];

export default function Home() {
  return (
    <main className="flex flex-1 flex-col">
      <section className="bg-navy text-paper">
        <div className="mx-auto flex max-w-5xl flex-col gap-6 px-6 py-20 sm:py-28">
          <p className="text-sm font-medium uppercase tracking-widest text-amber">
            Plataforma para asesores automotrices
          </p>
          <h1 className="font-display text-4xl font-semibold leading-tight text-balance sm:text-5xl">
            Tu cliente ve su carro en el taller, paso a paso.
          </h1>
          <p className="max-w-2xl text-lg text-slate-300 text-pretty">
            Recibe el vehículo, diagnostica con fotos y comparte el avance por WhatsApp.
            Menos llamadas, más confianza.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/login"
              className="inline-flex min-h-11 items-center rounded-lg bg-amber px-5 font-semibold text-navy transition hover:brightness-105 active:scale-[0.98]"
            >
              Iniciar sesión
            </Link>
            <span className="inline-flex items-center gap-2 text-sm text-slate-300">
              <span className="size-2 rounded-full bg-ok" aria-hidden="true" />
              Versión de prueba
            </span>
          </div>
        </div>
      </section>

      <section className="mx-auto grid w-full max-w-5xl gap-4 px-6 py-14 sm:grid-cols-3">
        {pasos.map((paso, i) => (
          <article
            key={paso.titulo}
            className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200"
          >
            <span className="font-display text-sm font-semibold text-amber">
              0{i + 1}
            </span>
            <h2 className="mt-2 font-display text-lg font-semibold text-navy">
              {paso.titulo}
            </h2>
            <p className="mt-2 text-slate-600">{paso.texto}</p>
          </article>
        ))}
      </section>

      <footer className="mt-auto border-t border-slate-200 px-6 py-6 text-center text-sm text-slate-500">
        Seguimiento de Taller · Fase 0
      </footer>
    </main>
  );
}
