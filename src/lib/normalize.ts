// Limpieza de datos que escribe el usuario (se usa en el servidor y en el navegador).

/** "abc-123 " → "ABC123" */
export function normalizePlaca(raw: unknown): string {
  return String(raw ?? "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 8);
}

export function isValidPlaca(placa: string): boolean {
  return /^[A-Z0-9]{4,8}$/.test(placa);
}

/**
 * "300 123 4567" → "573001234567" (agrega el 57 de Colombia a celulares de 10 dígitos).
 * Si ya trae indicativo, se respeta.
 */
export function normalizeWhatsapp(raw: unknown): string {
  const digits = String(raw ?? "").replace(/\D/g, "");
  if (digits.length === 10 && digits.startsWith("3")) return `57${digits}`;
  return digits;
}

export const BODY_TYPES = [
  "Sedán",
  "Hatchback",
  "SUV",
  "Camioneta",
  "Pickup",
  "Van",
  "Moto",
  "Otro",
] as const;
