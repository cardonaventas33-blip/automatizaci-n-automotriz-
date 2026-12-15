"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type ActionResult = { ok: true } | { ok: false; error: string };

const WorkerInput = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2, "Escribe el nombre (mínimo 2 letras).").max(80, "El nombre es muy largo."),
  trade: z.enum(["tecnico", "lavador"], { message: "Elige si es técnico o lavador." }),
  active: z.boolean().default(true),
});

/** Crea o edita un técnico/lavador. Solo el administrador. */
export async function saveWorker(input: unknown): Promise<ActionResult> {
  await requireAdmin();
  const parsed = WorkerInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Revisa los datos." };
  const { id, ...data } = parsed.data;
  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("workers").update(data).eq("id", id)
    : await supabase.from("workers").insert(data);
  if (error) {
    console.error("saveWorker", error.message);
    return { ok: false, error: "No pudimos guardar. Intenta de nuevo." };
  }
  revalidatePath("/admin/personal");
  return { ok: true };
}
