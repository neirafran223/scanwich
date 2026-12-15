import { createClient } from "@supabase/supabase-js";

// Solo para usar en el servidor. Salta las reglas de seguridad.
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } },
  );
}
