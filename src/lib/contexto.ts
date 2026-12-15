import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// Devuelve la conexión del usuario con sesión y su perfil (rol y restaurante).
export async function obtenerContexto() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: perfil } = await supabase
    .from("profiles")
    .select("name, role, restaurant_id")
    .eq("id", user.id)
    .single();

  if (!perfil) redirect("/login");

  return { supabase, user, perfil };
}
