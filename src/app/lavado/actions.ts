"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin, requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isValidPlaca, normalizePlaca, normalizeWhatsapp } from "@/lib/normalize";

export type ActionResult = { ok: true } | { ok: false; error: string };

// ---------- Registrar un lavado ----------

const NewWash = z.object({
  placa: z.string(),
  customerName: z.string().trim().max(80).default(""),
  whatsapp: z.string().max(20).default(""),
  comboId: z.string().uuid({ message: "Elige un combo." }),
  note: z.string().trim().max(200).default(""),
  washerId: z.string().uuid().nullable().default(null),
});

/** El lavador debe existir, ser lavador y estar activo. */
async function checkWasher(supabase: Awaited<ReturnType<typeof createClient>>, washerId: string | null) {
  if (!washerId) return true;
  const { data: w } = await supabase.from("workers").select("trade, active").eq("id", washerId).maybeSingle();
  return !!w && w.trade === "lavador" && w.active;
}

export async function createWash(input: unknown): Promise<ActionResult> {
  await requireStaff();
  const parsed = NewWash.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Revisa los datos." };
  const d = parsed.data;

  const placa = normalizePlaca(d.placa);
  if (!isValidPlaca(placa)) return { ok: false, error: "Escribe una placa válida (4 a 8 letras y números)." };
  const whatsapp = normalizeWhatsapp(d.whatsapp);
  if (whatsapp && (whatsapp.length < 10 || whatsapp.length > 15))
    return { ok: false, error: "El WhatsApp no parece válido. Déjalo vacío si no lo tienes." };

  const supabase = await createClient();
  // El precio se toma de la base de datos, nunca del navegador.
  const { data: combo } = await supabase
    .from("wash_combos")
    .select("id, name, price, active")
    .eq("id", d.comboId)
    .maybeSingle();
  if (!combo || !combo.active) return { ok: false, error: "Ese combo ya no está disponible. Recarga la página." };
  if (!(await checkWasher(supabase, d.washerId))) return { ok: false, error: "Ese lavador no está disponible." };

  const { data: claims } = await supabase.auth.getClaims();
  const { error } = await supabase.from("wash_orders").insert({
    placa,
    customer_name: d.customerName,
    whatsapp,
    combo_id: combo.id,
    combo_name: combo.name,
    price: combo.price,
    note: d.note,
    washer_id: d.washerId,
    created_by: claims?.claims?.sub,
  });
  if (error) {
    console.error("createWash", error.message);
    return { ok: false, error: "No pudimos guardar el lavado. Intenta de nuevo." };
  }
  revalidatePath("/lavado");
  return { ok: true };
}

// ---------- Cambiar estado ----------

const Status = z.object({
  id: z.string().uuid(),
  status: z.enum(["en_espera", "lavando", "listo", "entregado"]),
});

export async function setWashStatus(input: unknown): Promise<ActionResult> {
  await requireStaff();
  const parsed = Status.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Estado no válido." };
  const supabase = await createClient();
  // Para empezar a lavar hay que saber quién lava (si hay lavadores en la lista).
  if (parsed.data.status === "lavando") {
    const [{ data: order }, { count }] = await Promise.all([
      supabase.from("wash_orders").select("washer_id").eq("id", parsed.data.id).maybeSingle(),
      supabase.from("workers").select("id", { count: "exact", head: true }).eq("trade", "lavador").eq("active", true),
    ]);
    if (order && !order.washer_id && (count ?? 0) > 0) return { ok: false, error: "Primero elige quién lo lava." };
  }
  const { error } = await supabase.from("wash_orders").update({ status: parsed.data.status }).eq("id", parsed.data.id);
  if (error) return { ok: false, error: "No pudimos cambiar el estado." };
  revalidatePath("/lavado");
  return { ok: true };
}

// ---------- Cambiar el lavador ----------

const Washer = z.object({ id: z.string().uuid(), washerId: z.string().uuid().nullable() });

export async function setWasher(input: unknown): Promise<ActionResult> {
  await requireStaff();
  const parsed = Washer.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Datos no válidos." };
  const supabase = await createClient();
  if (!(await checkWasher(supabase, parsed.data.washerId))) return { ok: false, error: "Ese lavador no está disponible." };
  const { error } = await supabase
    .from("wash_orders")
    .update({ washer_id: parsed.data.washerId })
    .eq("id", parsed.data.id);
  if (error) return { ok: false, error: "No pudimos guardar el lavador." };
  revalidatePath("/lavado");
  return { ok: true };
}

// ---------- Combos (solo admin) ----------

const Combo = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1, "Ponle nombre al combo.").max(60),
  description: z.string().trim().max(200).default(""),
  price: z.coerce
    .number({ message: "Escribe el precio en números." })
    .int("El precio va sin decimales.")
    .min(0, "El precio no puede ser negativo.")
    .max(10_000_000, "El precio es demasiado alto."),
  active: z.boolean().default(true),
});

export async function saveCombo(input: unknown): Promise<ActionResult> {
  await requireAdmin();
  const parsed = Combo.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Revisa los datos." };
  const { id, ...data } = parsed.data;
  const supabase = await createClient();

  if (id) {
    const { error } = await supabase.from("wash_combos").update(data).eq("id", id);
    if (error) return { ok: false, error: "No pudimos guardar el combo." };
  } else {
    const { data: last } = await supabase
      .from("wash_combos")
      .select("sort")
      .order("sort", { ascending: false })
      .limit(1)
      .maybeSingle();
    const { error } = await supabase.from("wash_combos").insert({ ...data, sort: (last?.sort ?? 0) + 1 });
    if (error) return { ok: false, error: "No pudimos crear el combo." };
  }
  revalidatePath("/lavado");
  return { ok: true };
}
