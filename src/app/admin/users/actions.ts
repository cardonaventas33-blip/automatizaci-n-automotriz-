"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

type Result = { ok: true } | { ok: false; error: string };

const NO_KEY = "Falta la clave secreta del servidor (SUPABASE_SERVICE_ROLE_KEY).";

const newUserSchema = z.object({
  name: z.string().trim().min(2, "Escribe el nombre (mínimo 2 letras).").max(80, "El nombre es muy largo."),
  email: z.string().trim().toLowerCase().email("El correo no es válido."),
  role: z.enum(["asesor", "admin"]),
  password: z
    .string()
    .min(8, "La contraseña temporal debe tener mínimo 8 caracteres.")
    .max(72, "La contraseña es muy larga."),
});

/** Crea una cuenta nueva ya activa. La contraseña la maneja Supabase (nunca se guarda en nuestra base). */
export async function createStaffUser(input: z.input<typeof newUserSchema>): Promise<Result> {
  await requireAdmin();
  try {
    return await createStaffUserInner(input);
  } catch (e) {
    const err = e as { name?: string; message?: string };
    console.error("createStaffUser EXCEPCION", err?.name, err?.message);
    return { ok: false, error: `Error inesperado del servidor (${err?.name ?? "desconocido"}: ${(err?.message ?? "").slice(0, 120)}).` };
  }
}

async function createStaffUserInner(input: z.input<typeof newUserSchema>): Promise<Result> {
  const parsed = newUserSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos no válidos." };
  const { name, email, role, password } = parsed.data;

  const admin = createAdminClient();
  if (!admin) return { ok: false, error: NO_KEY };

  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { name },
  });
  if (error || !data.user) {
    if (error?.code === "email_exists" || /already/i.test(error?.message ?? ""))
      return { ok: false, error: "Ya existe una cuenta con ese correo." };
    if (error?.code === "weak_password") return { ok: false, error: "Esa contraseña es muy débil. Usa una más larga." };
    console.error("createStaffUser", error?.message);
    return { ok: false, error: "No se pudo crear la cuenta. Intenta de nuevo." };
  }

  // Se activa con la sesión del admin, así el registro de actividad sabe quién lo hizo.
  const supabase = await createClient();
  const { error: upd } = await supabase
    .from("profiles")
    .update({ name, role, active: true })
    .eq("id", data.user.id);
  if (upd) {
    await admin.auth.admin.deleteUser(data.user.id);
    console.error("createStaffUser profile", upd.message);
    return { ok: false, error: "No se pudo activar la cuenta. Intenta de nuevo." };
  }

  revalidatePath("/admin/users");
  return { ok: true };
}

const idSchema = z.string().uuid();

/** Activa o desactiva una cuenta. Desactivada: no puede entrar ni ver nada. */
export async function setUserActive(userId: string, active: boolean): Promise<Result> {
  const me = await requireAdmin();
  if (!idSchema.safeParse(userId).success) return { ok: false, error: "Usuario no válido." };
  if (userId === me.id) return { ok: false, error: "No puedes desactivar tu propia cuenta." };

  const admin = createAdminClient();
  if (!admin) return { ok: false, error: NO_KEY };

  const supabase = await createClient();
  const { data, error } = await supabase.from("profiles").update({ active }).eq("id", userId).select("id");
  if (error || !data?.length) {
    console.error("setUserActive", error?.message);
    return { ok: false, error: "No se pudo cambiar la cuenta." };
  }

  // Además se bloquea el inicio de sesión en Supabase (y se desbloquea al reactivar).
  const { error: ban } = await admin.auth.admin.updateUserById(userId, {
    ban_duration: active ? "none" : "876000h",
  });
  if (ban) console.error("setUserActive ban", ban.message);

  revalidatePath("/admin/users");
  return { ok: true };
}

/** Cambia el rol entre asesor y administrador. */
export async function setUserRole(userId: string, role: "asesor" | "admin"): Promise<Result> {
  const me = await requireAdmin();
  if (!idSchema.safeParse(userId).success || !["asesor", "admin"].includes(role))
    return { ok: false, error: "Datos no válidos." };
  if (userId === me.id) return { ok: false, error: "No puedes cambiar tu propio rol." };

  const supabase = await createClient();
  const { data, error } = await supabase.from("profiles").update({ role }).eq("id", userId).select("id");
  if (error || !data?.length) {
    console.error("setUserRole", error?.message);
    return { ok: false, error: "No se pudo cambiar el rol." };
  }
  revalidatePath("/admin/users");
  return { ok: true };
}
