import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";

/**
 * Cliente con la clave SECRETA de Supabase. Solo corre en el servidor (nunca llega al navegador).
 * Se usa únicamente para firmar enlaces temporales de fotos en la página pública del cliente.
 * Devuelve null si la clave no está configurada (la página sigue funcionando, sin fotos).
 */
export function createAdminClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) return null;
  return createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
