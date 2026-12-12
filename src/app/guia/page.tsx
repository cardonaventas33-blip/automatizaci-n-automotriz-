import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AppHeader, AppHeaderSkeleton } from "@/components/app-header";
import { STATUSES } from "@/lib/status";
import { card, cardHeader, cardSubtitle, cardTitle } from "@/lib/ui";

export const metadata: Metadata = {
  title: "Guía de uso · Seguimiento Taller",
};

type Step = { title: string; steps: string[]; tip?: string };

const SECTIONS: { id: string; icon: string; title: string; intro: string; items: Step[] }[] = [
  {
    id: "recepcion",
    icon: "🚗",
    title: "1. Recibir un carro",
    intro: "Cuando el carro llega al taller. Toma menos de 2 minutos.",
    items: [
      {
        title: "Datos del carro y del cliente",
        steps: [
          "Toca «Recepción» en el menú.",
          "Escribe la placa (solo letras y números). La app busca mientras escribes.",
          "Si el carro ya está en el taller, toca «Usar este vehículo». Si ya se había entregado antes, toca «Recibirlo de nuevo». Si es otro carro, toca «Es otra placa».",
          "Si es un carro nuevo, escribe el nombre y el WhatsApp del cliente (10 dígitos). Si el cliente ya vino antes, la app lo reconoce por su WhatsApp.",
        ],
      },
      {
        title: "Diagnóstico en el carro 3D",
        steps: [
          "Toca la parte del carro que tiene el problema (llantas, frenos, motor, luces, vidrios, carrocería, batería o rines). Se pinta de naranja.",
          "En la tarjeta que se abre, toca «+ Añadir» en cada servicio que necesita.",
          "Cuando termines, toca «Iniciar orden de servicio →». Queda guardada la fecha y la hora de recepción.",
        ],
        tip: "Si el 3D no abre en tu celular, sale un plan B con botones por zona. Funciona igual.",
      },
    ],
  },
  {
    id: "fotos",
    icon: "📷",
    title: "2. Fotos y marcas",
    intro: "Las fotos protegen al taller: muestran cómo llegó el carro.",
    items: [
      {
        title: "Tomar fotos",
        steps: [
          "En la ficha del carro, toca «Agregar foto». Puedes usar la cámara o elegir varias de la galería.",
          "Toma fotos de los 4 lados y de cualquier golpe o rayón que ya traiga.",
        ],
      },
      {
        title: "Marcar lo que encontraste",
        steps: [
          "Abre una foto y toca «Marcar».",
          "Toca el punto exacto en la foto y escribe qué encontraste (ej.: «rayón en la puerta»).",
          "Toca «Guardar marca». El cliente verá el número sobre la foto en su link.",
        ],
      },
    ],
  },
  {
    id: "estado",
    icon: "🔄",
    title: "3. Avisar al cliente",
    intro: "El cliente sigue su carro desde un link, sin crear cuenta.",
    items: [
      {
        title: "Enviar el link",
        steps: [
          "En la ficha del carro, toca «Enviar por WhatsApp». El mensaje ya va escrito; solo tócale enviar.",
          "También puedes «Copiar link» o tocar «Ver como cliente» para ver lo mismo que ve él.",
        ],
      },
      {
        title: "Cambiar el estado",
        steps: [
          "Toca «Cambiar estado», elige el nuevo y escribe una nota corta si quieres (ej.: «revisando frenos»).",
          "Toca «Guardar estado». El cliente lo ve de una vez en su link.",
        ],
        tip: "Solo puede cambiar el estado quien recibió el carro, o un administrador.",
      },
      {
        title: "El cliente aprueba los servicios",
        steps: [
          "Mientras el carro esté en Recibido, En diagnóstico o Listo para aprobación, el cliente puede aprobar o rechazar cada servicio desde su link.",
          "En la ficha verás «✓ Aprobado», «✗ Rechazado» o «Sin respuesta» en cada servicio.",
        ],
      },
    ],
  },
  {
    id: "lavado",
    icon: "🧽",
    title: "4. Lavado",
    intro: "Para los carros que solo vienen a lavarse.",
    items: [
      {
        title: "Registrar un lavado",
        steps: [
          "Toca «Lavado» en el menú. Escribe la placa, elige el combo y toca «Registrar lavado».",
          "Ve cambiando el estado: En espera → Lavando → Listo → Entregado.",
          "Cuando esté listo, toca «Avisar por WhatsApp» para avisarle al cliente.",
        ],
      },
    ],
  },
  {
    id: "cuenta",
    icon: "🔑",
    title: "5. Tu cuenta",
    intro: "Cada asesor tiene su propia cuenta. No la compartas.",
    items: [
      {
        title: "Cambiar tu contraseña",
        steps: [
          "Toca tus iniciales arriba a la derecha (Mi cuenta).",
          "Escribe tu contraseña actual y la nueva dos veces. Toca «Cambiar contraseña».",
        ],
        tip: "Si el administrador te dio una contraseña temporal, cámbiala el primer día.",
      },
      {
        title: "Si olvidaste la contraseña",
        steps: ["Pídele al administrador que te cree una contraseña temporal nueva."],
      },
    ],
  },
];

export default function GuiaPage() {
  return (
    <div className="flex flex-1 flex-col">
      <Suspense fallback={<AppHeaderSkeleton />}>
        <AppHeader />
      </Suspense>
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6">
        <div>
          <h1 className="font-display text-2xl font-semibold text-ink sm:text-3xl">Guía de uso</h1>
          <p className="mt-1 text-slate-400">Todo lo que necesitas para atender un carro, paso a paso.</p>
        </div>

        <nav aria-label="Temas de la guía" className="flex flex-wrap gap-2">
          {SECTIONS.map((s) => (
            <a
              key={s.id}
              href={`#${s.id}`}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line bg-panel px-4 text-sm font-medium text-slate-200 transition hover:border-accent hover:text-ink"
            >
              <span aria-hidden>{s.icon}</span> {s.title.replace(/^\d+\.\s*/, "")}
            </a>
          ))}
        </nav>

        {SECTIONS.map((s) => (
          <section key={s.id} id={s.id} className={`${card} scroll-mt-28`}>
            <div className={cardHeader}>
              <h2 className={cardTitle}>
                <span aria-hidden>{s.icon} </span>
                {s.title}
              </h2>
              <p className={cardSubtitle}>{s.intro}</p>
            </div>
            <div className="flex flex-col gap-5 p-5">
              {s.items.map((it) => (
                <div key={it.title} className="flex flex-col gap-2">
                  <h3 className="font-semibold text-ink">{it.title}</h3>
                  <ol className="flex list-decimal flex-col gap-1.5 pl-5 text-sm leading-relaxed text-slate-300 marker:text-accent">
                    {it.steps.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                  {it.tip && (
                    <p className="rounded-lg border border-accent/30 bg-accent/10 px-3 py-2 text-sm text-slate-200">
                      <span aria-hidden>💡 </span>
                      {it.tip}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        ))}

        <section className={card}>
          <div className={cardHeader}>
            <h2 className={cardTitle}>Los estados del carro</h2>
            <p className={cardSubtitle}>En este orden. El cliente ve en qué paso va.</p>
          </div>
          <ol className="flex flex-col gap-2 p-5">
            {STATUSES.map((st, i) => (
              <li key={st.value} className="flex items-center gap-3 text-sm">
                <span className="w-5 text-right text-slate-500 tabular-nums">{i + 1}.</span>
                <span className={`rounded-full px-2.5 py-1 text-xs font-medium ring-1 ${st.tone}`}>{st.label}</span>
              </li>
            ))}
          </ol>
        </section>

        <Link href="/dashboard" className="self-start text-sm font-medium text-accent hover:underline">
          ← Volver al panel
        </Link>
      </main>
    </div>
  );
}
