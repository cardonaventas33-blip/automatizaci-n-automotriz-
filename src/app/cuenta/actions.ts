"use server";

import { createClient as createPlainClient } from "@supabase/supabase-js";
import { z } from "zod";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type PasswordState = { ok?: boolean; error?: string };

const PasswordSchema = z
  .object({
    current: z.string().min(1, "Escribe tu contraseña actual.").max(200),
    next: z.string().min(8, "La nueva contraseña debe tener mínimo 8 caracteres.").max(72, "La contraseña es muy larga."),
    confirm: z.string(),
  })
  .refine((d) => d.next === d.confirm, { message: "Las dos contraseñas nuevas no son iguales.", path: ["confirm"] })
  .refine((d) => d.next !== d.current, { message: "La nueva contraseña debe ser distinta a la actual.", path: ["next"] });

/** El asesor (o admin) cambia su propia contraseña. Pide la actual para confirmar que es él. */
export async function changePassword(_prev: PasswordState, formData: FormData): Promise<PasswordState> {
  const me = await requireStaff();

  const parsed = PasswordSchema.safeParse({
    current: formData.get("current"),
    next: formData.get("next"),
    confirm: formData.get("confirm"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Revisa los datos." };

  // Revisar la contraseña actual con un cliente aparte, sin tocar la sesión abierta.
  const checker = createPlainClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error: wrong } = await checker.auth.signInWithPassword({ email: me.email, password: parsed.data.current });
  if (wrong) return { error: "La contraseña actual no es correcta." };
  await checker.auth.signOut({ scope: "local" });

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.next });
  if (error) {
    if (error.code === "weak_password") return { error: "Esa contraseña es muy débil. Usa una más larga o con números." };
    if (error.code === "same_password") return { error: "La nueva contraseña debe ser distinta a la actual." };
    return { error: "No se pudo cambiar la contraseña. Intenta de nuevo." };
  }
  return { ok: true };
}
