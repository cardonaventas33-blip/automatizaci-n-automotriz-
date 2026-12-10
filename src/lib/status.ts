// Estados del vehículo en el taller (los mismos que permite la base de datos).
export const STATUSES = [
  { value: "recibido", label: "Recibido", tone: "bg-slate-500/15 text-slate-300 ring-slate-500/40" },
  { value: "en_diagnostico", label: "En diagnóstico", tone: "bg-orange-500/15 text-orange-300 ring-orange-500/40" },
  { value: "listo_aprobacion", label: "Listo para aprobación", tone: "bg-sky-500/15 text-sky-300 ring-sky-500/40" },
  { value: "en_reparacion", label: "En reparación", tone: "bg-violet-500/15 text-violet-300 ring-violet-500/40" },
  { value: "listo_entrega", label: "Listo para entrega", tone: "bg-emerald-500/15 text-emerald-300 ring-emerald-500/40" },
  { value: "entregado", label: "Entregado", tone: "bg-slate-700/40 text-slate-400 ring-slate-600" },
] as const;

export type StatusValue = (typeof STATUSES)[number]["value"];

export function statusInfo(value: string) {
  return STATUSES.find((s) => s.value === value) ?? STATUSES[0];
}

export function isStatus(value: unknown): value is StatusValue {
  return STATUSES.some((s) => s.value === value);
}
