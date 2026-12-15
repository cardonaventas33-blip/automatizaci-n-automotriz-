"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type ActionResult = { ok: true } | { ok: false; error: string };

// ---------- Técnico y "hecho" de cada servicio ----------

const ServiceWork = z.object({
  serviceId: z.string().uuid(),
  technicianId: z.string().uuid().nullable(),
  done: z.boolean(),
});

export async function setServiceWork(input: unknown): Promise<ActionResult> {
  await requireStaff();
  const parsed = ServiceWork.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Datos no válidos." };
  const { serviceId, technicianId, done } = parsed.data;
  if (done && !technicianId) return { ok: false, error: "Primero elige qué técnico lo hizo." };

  const supabase = await createClient();
  if (technicianId) {
    const { data: w } = await supabase.from("workers").select("trade, active").eq("id", technicianId).maybeSingle();
    if (!w || w.trade !== "tecnico" || !w.active) return { ok: false, error: "Ese técnico no está disponible." };
  }
  const { data, error } = await supabase
    .from("service_items")
    .update({ technician_id: technicianId, done, done_at: done ? new Date().toISOString() : null })
    .eq("id", serviceId)
    .select("vehicle_id")
    .maybeSingle();
  if (error || !data) {
    if (error) console.error("setServiceWork", error.message);
    return { ok: false, error: "No pudimos guardar. Intenta de nuevo." };
  }
  revalidatePath(`/vehicle/${data.vehicle_id}`);
  return { ok: true };
}

// ---------- Firma del cliente ----------

const Signature = z.object({
  vehicleId: z.string().uuid(),
  kind: z.enum(["recepcion", "entrega"]),
  signerName: z.string().trim().min(2, "Escribe el nombre de quien firma.").max(80, "El nombre es muy largo."),
  image: z
    .string()
    .startsWith("data:image/png;base64,", "La firma no es válida.")
    .max(400_000, "La firma es demasiado grande. Bórrala y fírmala otra vez."),
});

export async function saveSignature(input: unknown): Promise<ActionResult> {
  const user = await requireStaff();
  const parsed = Signature.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos no válidos." };
  const { vehicleId, kind, signerName, image } = parsed.data;
  // Una firma casi vacía (un punto) no sirve.
  if (image.length < 1500) return { ok: false, error: "La firma está vacía. Pide al cliente que firme en el recuadro." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("vehicle_signatures")
    .insert({ vehicle_id: vehicleId, kind, signer_name: signerName, image, signed_by: user.id });
  if (error) {
    console.error("saveSignature", error.message);
    return { ok: false, error: "No pudimos guardar la firma. Intenta de nuevo." };
  }
  revalidatePath(`/vehicle/${vehicleId}`);
  return { ok: true };
}
