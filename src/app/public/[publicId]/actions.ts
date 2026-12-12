"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/lib/database.types";

const Input = z.object({
  publicId: z.string().uuid(),
  responses: z
    .array(z.object({ id: z.string().uuid(), approval: z.enum(["aprobado", "rechazado"]) }))
    .min(1)
    .max(60),
});

export type RespondResult = { ok: true } | { ok: false; error: string };

/** El cliente (sin cuenta) aprueba o rechaza servicios. Solo sirve con el link de su propio carro. */
export async function respondServices(input: unknown): Promise<RespondResult> {
  const parsed = Input.safeParse(input);
  if (!parsed.success) return { ok: false, error: "La respuesta no es válida. Recarga la página e intenta de nuevo." };
  const { publicId, responses } = parsed.data;

  const supabase = createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  const { error } = await supabase.rpc("respond_services", { p_public_id: publicId, p_responses: responses });
  if (error) {
    if (error.code === "55000") return { ok: false, error: "El taller ya empezó el trabajo. Escríbeles para hacer cambios." };
    if (error.code === "P0002") return { ok: false, error: "Este link ya no es válido." };
    console.error("respond_services", error.message);
    return { ok: false, error: "No pudimos guardar tu respuesta. Intenta de nuevo en un momento." };
  }
  revalidatePath(`/public/${publicId}`);
  return { ok: true };
}
