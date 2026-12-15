// Convierte el texto que leyó el lector (con errores típicos) en una placa colombiana.
// Carros: ABC123 · Motos: ABC12D

const TO_LETTER: Record<string, string> = { "0": "O", "1": "I", "2": "Z", "4": "A", "5": "S", "6": "G", "8": "B" };
const TO_DIGIT: Record<string, string> = { O: "0", Q: "0", D: "0", U: "0", I: "1", L: "1", T: "1", Z: "2", A: "4", S: "5", G: "6", B: "8" };

const letter = (c: string) => (/[A-Z]/.test(c) ? c : TO_LETTER[c] ?? null);
const digit = (c: string) => (/[0-9]/.test(c) ? c : TO_DIGIT[c] ?? null);

/** Intenta leer una placa en 6 caracteres seguidos. Devuelve la placa y cuántos caracteres hubo que corregir. */
function fit(chunk: string): { placa: string; fixes: number } | null {
  let out = "";
  let fixes = 0;
  for (let i = 0; i < 6; i++) {
    const c = chunk[i];
    const want = i < 3 ? letter(c) : i < 5 ? digit(c) : /[A-Z0-9]/.test(c) ? c : null;
    if (!want) return null;
    // Confundir O/0 o I/1 es muy común: cuenta medio error. Lo demás cuenta uno.
    if (want !== c) fixes += "O0I1".includes(c) ? 0.5 : 1;
    out += want;
  }
  return { placa: out, fixes };
}

export function extractPlate(text: string): string | null {
  let best: { placa: string; fixes: number } | null = null;
  for (const raw of text.toUpperCase().split(/\n/)) {
    const line = raw.replace(/[^A-Z0-9]/g, "");
    for (let i = 0; i + 6 <= line.length; i++) {
      const r = fit(line.slice(i, i + 6));
      if (r && r.fixes <= 1.5 && (!best || r.fixes < best.fixes)) best = r;
    }
  }
  return best?.placa ?? null;
}
