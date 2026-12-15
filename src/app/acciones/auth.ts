"use server";

import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { slugify } from "@/lib/slug";
import { loginSchema, registroSchema } from "@/lib/validaciones/auth";

export type EstadoForm = { error?: string };

function texto(formData: FormData, campo: string): string {
  return String(formData.get(campo) ?? "");
}

export async function registrar(
  _anterior: EstadoForm,
  formData: FormData,
): Promise<EstadoForm> {
  const resultado = registroSchema.safeParse({
    restaurante: texto(formData, "restaurante"),
    nombre: texto(formData, "nombre"),
    email: texto(formData, "email"),
    password: texto(formData, "password"),
    comuna: texto(formData, "comuna"),
  });

  if (!resultado.success) {
    return { error: resultado.error.issues[0].message };
  }

  const { restaurante, nombre, email, password, comuna } = resultado.data;
  const admin = createAdminClient();

  // 1. Crear el usuario
  const { data: creado, error: errorUsuario } =
    await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });

  if (errorUsuario || !creado.user) {
    if (errorUsuario?.code === "email_exists") {
      return { error: "Ya existe una cuenta con ese correo." };
    }
    return { error: "No pudimos crear la cuenta. Intenta de nuevo." };
  }

  const userId = creado.user.id;

  // 2. Crear el restaurante con una dirección (slug) única
  let slug = slugify(restaurante);
  const { data: existente } = await admin
    .from("restaurants")
    .select("id")
    .eq("slug", slug)
    .maybeSingle();

  if (existente) {
    slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;
  }

  const { data: nuevo, error: errorRestaurante } = await admin
    .from("restaurants")
    .insert({ name: restaurante, slug, comuna: comuna || null })
    .select("id")
    .single();

  if (errorRestaurante || !nuevo) {
    await admin.auth.admin.deleteUser(userId);
    return { error: "No pudimos crear el restaurante. Intenta de nuevo." };
  }

  // 3. Crear el perfil de dueño y la suscripción
  const { error: errorPerfil } = await admin
    .from("profiles")
    .insert({
      id: userId,
      restaurant_id: nuevo.id,
      name: nombre,
      role: "owner",
    });

  const { error: errorSuscripcion } = await admin
    .from("subscriptions")
    .insert({ restaurant_id: nuevo.id });

  if (errorPerfil || errorSuscripcion) {
    // Si algo falla, se deshace todo para no dejar datos a medias.
    await admin.from("restaurants").delete().eq("id", nuevo.id);
    await admin.auth.admin.deleteUser(userId);
    return { error: "No pudimos terminar el registro. Intenta de nuevo." };
  }

  // 4. Iniciar sesión
  const supabase = await createClient();
  const { error: errorSesion } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (errorSesion) {
    return { error: "Cuenta creada. Ingresa desde la página de login." };
  }

  redirect("/panel/pedidos");
}

export async function iniciarSesion(
  _anterior: EstadoForm,
  formData: FormData,
): Promise<EstadoForm> {
  const resultado = loginSchema.safeParse({
    email: texto(formData, "email"),
    password: texto(formData, "password"),
  });

  if (!resultado.success) {
    return { error: resultado.error.issues[0].message };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(resultado.data);

  if (error) {
    return { error: "Correo o contraseña incorrectos." };
  }

  redirect("/panel/pedidos");
}

export async function cerrarSesion() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
