"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { BODY_TYPES, isValidPlaca, normalizePlaca, normalizeWhatsapp } from "@/lib/normalize";
import { statusInfo } from "@/lib/status";
import { findService } from "@/lib/services";

// ---------- Buscar placa ----------

export type PlacaMatch = {
  id: string;
  placa: string;
  description: string;
  customerName: string | null;
  status: string;
  statusLabel: string;
  inPlant: boolean;
};

export async function lookupPlaca(raw: string): Promise<PlacaMatch | null> {
  await requireStaff();
  const placa = normalizePlaca(raw);
  if (!isValidPlaca(placa)) return null;

  const supabase = await createClient();
  const { data } = await supabase
    .from("vehicles")
    .select("id, placa, brand, model, year, status, customer:customers(name)")
    .eq("placa", placa)
    .maybeSingle();

  if (!data) return null;
  return {
    id: data.id,
    placa: data.placa,
    description: [data.brand, data.model, data.year].filter(Boolean).join(" ") || "Sin datos del vehículo",
    customerName: data.customer?.name ?? null,
    status: data.status,
    statusLabel: statusInfo(data.status).label,
    inPlant: data.status !== "entregado",
  };
}

// ---------- Usar vehículo existente ----------

export async function openExistingVehicle(vehicleId: string): Promise<{ error?: string }> {
  await requireStaff();
  if (!z.string().uuid().safeParse(vehicleId).success) return { error: "Vehículo no válido." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("receive_again", { p_vehicle_id: vehicleId, p_mileage: null });
  if (error) return { error: "No pudimos abrir este vehículo. Intenta de nuevo." };

  redirect(`/vehicle/${vehicleId}`);
}

const ItemSchema = z.object({
  component: z.string().max(40),
  service: z.string().max(60),
  note: z.string().trim().max(300).optional().default(""),
});

function parseItems(raw: unknown) {
  const list = z.array(z.unknown()).max(40).safeParse(raw);
  if (!list.success) return [];
  const seen = new Set<string>();
  const out: { component: string; service: string; label: string; note: string }[] = [];
  for (const entry of list.data) {
    const item = ItemSchema.safeParse(entry);
    if (!item.success) continue;
    const found = findService(item.data.component, item.data.service);
    const key = `${item.data.component}:${item.data.service}`;
    if (!found || seen.has(key)) continue;
    seen.add(key);
    out.push({
      component: found.component.key,
      service: found.service.key,
      label: found.service.label,
      note: item.data.note,
    });
  }
  return out;
}

// ---------- Crear recepción ----------

export type ReceptionState = {
  error?: string;
  fieldErrors?: Partial<Record<string, string>>;
  values?: Record<string, string>;
};

const optionalInt = (min: number, max: number, msg: string) =>
  z
    .string()
    .trim()
    .transform((v) => v.replace(/[.\s]/g, ""))
    .refine((v) => v === "" || /^\d+$/.test(v), msg)
    .transform((v) => (v === "" ? null : Number(v)))
    .refine((v) => v === null || (v >= min && v <= max), msg);

const ReceptionSchema = z.object({
  placa: z
    .string()
    .transform(normalizePlaca)
    .refine(isValidPlaca, "La placa debe tener entre 4 y 8 letras o números."),
  brand: z.string().trim().max(60, "Máximo 60 caracteres."),
  model: z.string().trim().max(60, "Máximo 60 caracteres."),
  year: optionalInt(1950, new Date().getFullYear() + 1, "Escribe un año válido (ej. 2019)."),
  mileage: optionalInt(0, 3_000_000, "Escribe el kilometraje solo con números."),
  body_type: z
    .string()
    .refine((v) => v === "" || (BODY_TYPES as readonly string[]).includes(v), "Elige un tipo de la lista."),
  customer_name: z.string().trim().min(2, "Escribe el nombre del cliente.").max(120, "Máximo 120 caracteres."),
  customer_whatsapp: z
    .string()
    .transform(normalizeWhatsapp)
    .refine((v) => /^[0-9]{7,15}$/.test(v), "Escribe un WhatsApp válido (ej. 300 123 4567)."),
  customer_email: z
    .string()
    .trim()
    .toLowerCase()
    .refine((v) => v === "" || z.string().email().safeParse(v).success, "Escribe un correo válido o déjalo vacío."),
});

const FIELDS = [
  "placa",
  "brand",
  "model",
  "year",
  "mileage",
  "body_type",
  "customer_name",
  "customer_whatsapp",
  "customer_email",
] as const;

export async function createReception(_prev: ReceptionState, formData: FormData): Promise<ReceptionState> {
  await requireStaff();

  const values = Object.fromEntries(FIELDS.map((f) => [f, String(formData.get(f) ?? "")]));
  const parsed = ReceptionSchema.safeParse(values);

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0]);
      fieldErrors[key] ??= issue.message;
    }
    return { error: "Revisa los campos marcados.", fieldErrors, values };
  }

  // Servicios elegidos en el 3D: solo se aceptan los del catálogo, sin repetidos.
  let rawItems: unknown = [];
  try {
    rawItems = JSON.parse(String(formData.get("items") ?? "[]"));
  } catch {
    rawItems = [];
  }
  const items = parseItems(rawItems);
  values.items = JSON.stringify(items.map(({ component, service, note }) => ({ component, service, note })));

  const d = parsed.data;
  const supabase = await createClient();
  const { data: vehicleId, error } = await supabase.rpc("create_reception", {
    p_placa: d.placa,
    p_brand: d.brand,
    p_model: d.model,
    p_year: d.year,
    p_mileage: d.mileage,
    p_body_type: d.body_type,
    p_customer_name: d.customer_name,
    p_customer_whatsapp: d.customer_whatsapp,
    p_customer_email: d.customer_email,
    p_items: items,
  });

  if (error || !vehicleId) {
    if (error?.code === "23505") {
      return {
        error: "Esa placa ya está registrada. Búscala de nuevo para usar el registro existente.",
        fieldErrors: { placa: "Esta placa ya existe." },
        values,
      };
    }
    return { error: "No pudimos guardar la recepción. Intenta de nuevo.", values };
  }

  redirect(`/vehicle/${vehicleId}?creada=1`);
}
