// Estados del vehículo en el taller (los mismos que permite la base de datos).
export const STATUSES = [
  { value: "recibido", label: "Recibido", tone: "bg-slate-100 text-slate-700 ring-slate-300" },
  { value: "en_diagnostico", label: "En diagnóstico", tone: "bg-amber/15 text-amber-900 ring-amber/50" },
  { value: "listo_aprobacion", label: "Listo para aprobación", tone: "bg-sky-100 text-sky-900 ring-sky-300" },
  { value: "en_reparacion", label: "En reparación", tone: "bg-violet-100 text-violet-900 ring-violet-300" },
  { value: "listo_entrega", label: "Listo para entrega", tone: "bg-ok/15 text-emerald-900 ring-ok/50" },
  { value: "entregado", label: "Entregado", tone: "bg-slate-200 text-slate-600 ring-slate-300" },
] as const;

export type StatusValue = (typeof STATUSES)[number]["value"];

export function statusInfo(value: string) {
  return STATUSES.find((s) => s.value === value) ?? STATUSES[0];
}

export function isStatus(value: unknown): value is StatusValue {
  return STATUSES.some((s) => s.value === value);
}
