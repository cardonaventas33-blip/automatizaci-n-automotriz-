"use server";

import { z } from "zod";
import { requireStaff } from "@/lib/auth";
import { isStatus } from "@/lib/status";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({
  vehicleId: z.string().uuid(),
  status: z.string().refine(isStatus, "Estado no válido."),
  note: z.string().trim().max(300, "La nota puede tener máximo 300 letras."),
});

export async function changeStatus(input: {
  vehicleId: string;
  status: string;
  note: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  await requireStaff();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos no válidos." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("change_status", {
    p_vehicle_id: parsed.data.vehicleId,
    p_status: parsed.data.status,
    p_note: parsed.data.note,
  });
  if (error) {
    if (error.code === "42501")
      return { ok: false, error: "Solo quien recibió el carro o un administrador puede cambiar su estado." };
    console.error("changeStatus", error.message);
    return { ok: false, error: "No se pudo cambiar el estado. Intenta de nuevo." };
  }
  return { ok: true };
}
