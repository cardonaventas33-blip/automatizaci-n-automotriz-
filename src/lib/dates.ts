// Fechas y horas siempre en hora de Colombia, se abra la app desde donde se abra.
const TZ = "America/Bogota";

/** "12 dic 2026" */
export function formatFecha(iso: string) {
  return new Date(iso).toLocaleDateString("es-CO", { day: "numeric", month: "short", year: "numeric", timeZone: TZ });
}

/** "10:52 a. m." */
export function formatHora(iso: string) {
  return new Date(iso).toLocaleTimeString("es-CO", { hour: "numeric", minute: "2-digit", timeZone: TZ });
}

/** "12 dic 2026 · 10:52 a. m." */
export function formatFechaHora(iso: string) {
  return `${formatFecha(iso)} · ${formatHora(iso)}`;
}
