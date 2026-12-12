import Link from "next/link";
import { statusInfo } from "@/lib/status";
import { card } from "@/lib/ui";

/** Tarjeta de un vehículo en el Panel de control: foto, placa, estado, cliente y servicios. */
export function VehicleCard({
  id,
  placa,
  description,
  customerName,
  status,
  createdAt,
  services,
  thumb,
}: {
  id: string;
  placa: string;
  description: string;
  customerName: string | null;
  status: string;
  createdAt: string;
  services: number;
  /** Enlace temporal a la primera foto del carro (o null si no tiene). */
  thumb: string | null;
}) {
  const s = statusInfo(status);
  return (
    <Link
      href={`/vehicle/${id}`}
      className={`${card} flex h-full flex-col gap-3 p-5 transition hover:border-accent/50 active:scale-[0.99]`}
    >
      <div className="flex items-start gap-3">
        {/* Foto del carro (la primera que se tomó). Si no tiene, un dibujo de carro. */}
        <div className="size-20 shrink-0 overflow-hidden rounded-xl border border-line bg-panel-2">
          {thumb ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={thumb}
              alt={`Foto del vehículo ${placa}`}
              loading="lazy"
              decoding="async"
              className="size-full object-cover"
            />
          ) : (
            <div className="flex size-full flex-col items-center justify-center gap-0.5 text-slate-500">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="size-8"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
              >
                <path d="M5 16h14M3 16v-3l2-5a2 2 0 0 1 1.9-1.4h10.2A2 2 0 0 1 19 8l2 5v3a1 1 0 0 1-1 1h-1M3 16a1 1 0 0 0 1 1h1" />
                <circle cx="7.5" cy="16.5" r="1.8" />
                <circle cx="16.5" cy="16.5" r="1.8" />
              </svg>
              <span className="text-[10px]">Sin foto</span>
            </div>
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
          <p className="rounded-md bg-accent px-2.5 py-1 font-display text-lg font-semibold tracking-wider text-white">
            {placa}
          </p>
          <span
            className={`rounded-full px-2.5 py-1 text-xs font-medium ring-1 ${s.tone}`}
          >
            {s.label}
          </span>
        </div>
      </div>
      <div>
        <p className="font-medium text-ink">
          {description || "Sin datos del vehículo"}
        </p>
        <p className="text-sm text-slate-400">
          {customerName ?? "Sin cliente"}
        </p>
      </div>
      <div className="mt-auto flex items-center justify-between text-xs text-slate-500">
        <span>
          Ingresó el{" "}
          {new Date(createdAt).toLocaleDateString("es-CO", {
            day: "numeric",
            month: "short",
            timeZone: "America/Bogota",
          })}
        </span>
        <span className={services ? "text-accent" : ""}>
          {services} {services === 1 ? "servicio" : "servicios"}
        </span>
      </div>
    </Link>
  );
}
