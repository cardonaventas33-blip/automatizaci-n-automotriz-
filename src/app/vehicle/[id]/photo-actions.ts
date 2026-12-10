"use server";

import { z } from "zod";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const BUCKET = "vehicle-photos";
const MAX_BYTES = 3.5 * 1024 * 1024; // Vercel acepta hasta ~4,5 MB por envío

export type ActionResult = { ok: true } | { ok: false; error: string };

const uuid = z.string().uuid();

/** Revisa los primeros bytes del archivo para saber si de verdad es una imagen. */
function detectImage(bytes: Uint8Array): { ext: "jpg" | "png" | "webp"; type: string } | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { ext: "jpg", type: "image/jpeg" };
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47)
    return { ext: "png", type: "image/png" };
  const ascii = (a: number, b: number) => String.fromCharCode(...bytes.slice(a, b));
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return { ext: "webp", type: "image/webp" };
  return null;
}

export async function uploadPhoto(formData: FormData): Promise<ActionResult> {
  const user = await requireStaff();
  const vehicleId = formData.get("vehicleId");
  const file = formData.get("file");

  if (!uuid.safeParse(vehicleId).success) return { ok: false, error: "Vehículo no válido." };
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "No llegó ninguna foto." };
  if (file.size > MAX_BYTES) return { ok: false, error: "La foto pesa demasiado (máximo 3,5 MB)." };

  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = detectImage(bytes);
  if (!kind) return { ok: false, error: "El archivo no es una foto JPG, PNG o WebP." };

  const supabase = await createClient();
  const { data: vehicle } = await supabase.from("vehicles").select("id").eq("id", vehicleId as string).maybeSingle();
  if (!vehicle) return { ok: false, error: "No encontramos ese vehículo." };

  const photoId = crypto.randomUUID();
  const path = `${vehicle.id}/${photoId}.${kind.ext}`;

  const { error: upErr } = await supabase.storage
    .from(BUCKET)
    .upload(path, bytes, { contentType: kind.type, upsert: false });
  if (upErr) {
    console.error("uploadPhoto storage", upErr.message);
    return { ok: false, error: "No se pudo guardar la foto. Intenta de nuevo." };
  }

  const { error: dbErr } = await supabase
    .from("photos")
    .insert({ id: photoId, vehicle_id: vehicle.id, storage_path: path, taken_by: user.id });
  if (dbErr) {
    console.error("uploadPhoto db", dbErr.message);
    await supabase.storage.from(BUCKET).remove([path]);
    return { ok: false, error: "No se pudo registrar la foto. Intenta de nuevo." };
  }
  return { ok: true };
}

export async function deletePhoto(photoId: string): Promise<ActionResult> {
  await requireStaff();
  if (!uuid.safeParse(photoId).success) return { ok: false, error: "Foto no válida." };

  const supabase = await createClient();
  // Las reglas de la base solo dejan borrar al autor de la foto o a un admin.
  const { data, error } = await supabase.from("photos").delete().eq("id", photoId).select("storage_path");
  if (error || !data?.length) return { ok: false, error: "Solo quien tomó la foto o un administrador puede borrarla." };

  const { error: rmErr } = await supabase.storage.from(BUCKET).remove(data.map((d) => d.storage_path));
  if (rmErr) console.error("deletePhoto storage", rmErr.message);
  return { ok: true };
}

const pinSchema = z.object({
  photoId: uuid,
  x: z.number().finite().min(0).max(100),
  y: z.number().finite().min(0).max(100),
  text: z
    .string()
    .trim()
    .min(1, "Escribe qué encontraste en ese punto.")
    .max(200, "Máximo 200 letras."),
});

export async function addPin(input: { photoId: string; x: number; y: number; text: string }): Promise<ActionResult> {
  const user = await requireStaff();
  const parsed = pinSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos no válidos." };

  const supabase = await createClient();
  const { error } = await supabase.from("annotations").insert({
    photo_id: parsed.data.photoId,
    x_pct: Math.round(parsed.data.x * 100) / 100,
    y_pct: Math.round(parsed.data.y * 100) / 100,
    text: parsed.data.text,
    author_id: user.id,
  });
  if (error) {
    console.error("addPin", error.message);
    return { ok: false, error: "No se pudo guardar la marca. Intenta de nuevo." };
  }
  return { ok: true };
}

export async function deletePin(pinId: string): Promise<ActionResult> {
  await requireStaff();
  if (!uuid.safeParse(pinId).success) return { ok: false, error: "Marca no válida." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("annotations").delete().eq("id", pinId).select("id");
  if (error || !data?.length) return { ok: false, error: "Solo quien puso la marca o un administrador puede quitarla." };
  return { ok: true };
}
