import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type StaffUser = {
  id: string;
  name: string;
  email: string;
  role: "asesor" | "admin";
};

/**
 * Devuelve el asesor/admin con sesión iniciada.
 * - Sin sesión → /login
 * - Cuenta sin activar → /login?estado=inactiva
 * Úsalo en cada página privada y en cada acción del servidor.
 */
export async function requireStaff(): Promise<StaffUser> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, name, email, role, active")
    .eq("id", userId)
    .single();

  if (!profile || !profile.active) redirect("/login?estado=inactiva");

  return {
    id: profile.id,
    name: profile.name || profile.email,
    email: profile.email,
    role: profile.role === "admin" ? "admin" : "asesor",
  };
}

/** Como requireStaff, pero solo deja pasar administradores (los asesores van al panel). */
export async function requireAdmin(): Promise<StaffUser> {
  const user = await requireStaff();
  if (user.role !== "admin") redirect("/dashboard");
  return user;
}
