"use server";

import { revalidatePath } from "next/cache";
import { obtenerContexto } from "@/lib/contexto";
import { createAdminClient } from "@/lib/supabase/admin";
import { idSchema } from "@/lib/validaciones/carta";
import {
  passwordSchema,
  rolSchema,
  usuarioSchema,
} from "@/lib/validaciones/equipo";

export type EstadoEquipo = { error?: string; ok?: boolean };

const SOLO_DUENO = "Solo el dueño puede administrar el equipo.";
const MAXIMO_EQUIPO = 20;

function texto(formData: FormData, campo: string): string {
  return String(formData.get(campo) ?? "");
}

async function contextoDueno() {
  const ctx = await obtenerContexto();
  return ctx.perfil.role === "owner" ? ctx : null;
}

// Busca a un miembro del equipo de este restaurante (las reglas de seguridad
// solo muestran perfiles del propio restaurante). Nunca devuelve al dueño.
async function buscarMiembro(
  ctx: NonNullable<Awaited<ReturnType<typeof contextoDueno>>>,
  id: string,
) {
  const { data } = await ctx.supabase
    .from("profiles")
    .select("id, role")
    .eq("id", id)
    .maybeSingle();

  if (!data || data.role === "owner") return null;
  return data as { id: string; role: string };
}

export async function crearUsuario(
  _anterior: EstadoEquipo,
  formData: FormData,
): Promise<EstadoEquipo> {
  const ctx = await contextoDueno();
  if (!ctx) return { error: SOLO_DUENO };

  const resultado = usuarioSchema.safeParse({
    nombre: texto(formData, "nombre"),
    email: texto(formData, "email"),
    password: texto(formData, "password"),
    rol: texto(formData, "rol"),
  });

  if (!resultado.success) {
    return { error: resultado.error.issues[0].message };
  }
  const { nombre, email, password, rol } = resultado.data;

  const { count } = await ctx.supabase
    .from("profiles")
    .select("id", { count: "exact", head: true });

  if ((count ?? 0) >= MAXIMO_EQUIPO) {
    return { error: `Tu equipo puede tener hasta ${MAXIMO_EQUIPO} personas.` };
  }

  const admin = createAdminClient();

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
    return { error: "No pudimos crear el usuario. Intenta de nuevo." };
  }

  const { error: errorPerfil } = await admin.from("profiles").insert({
    id: creado.user.id,
    restaurant_id: ctx.perfil.restaurant_id,
    name: nombre,
    role: rol,
    email,
  });

  if (errorPerfil) {
    // Si falla, se deshace para no dejar un usuario sin restaurante.
    await admin.auth.admin.deleteUser(creado.user.id);
    return { error: "No pudimos crear el usuario. Intenta de nuevo." };
  }

  revalidatePath("/panel/usuarios");
  return { ok: true };
}

export async function cambiarRol(formData: FormData) {
  const ctx = await contextoDueno();
  if (!ctx) return;

  const id = idSchema.safeParse(texto(formData, "id"));
  const rol = rolSchema.safeParse(texto(formData, "rol"));
  if (!id.success || !rol.success) return;

  const miembro = await buscarMiembro(ctx, id.data);
  if (!miembro) return;

  await createAdminClient()
    .from("profiles")
    .update({ role: rol.data })
    .eq("id", miembro.id)
    .eq("restaurant_id", ctx.perfil.restaurant_id);

  revalidatePath("/panel/usuarios");
}

export async function restablecerPassword(
  _anterior: EstadoEquipo,
  formData: FormData,
): Promise<EstadoEquipo> {
  const ctx = await contextoDueno();
  if (!ctx) return { error: SOLO_DUENO };

  const id = idSchema.safeParse(texto(formData, "id"));
  const password = passwordSchema.safeParse(texto(formData, "password"));

  if (!id.success) return { error: "Usuario no válido." };
  if (!password.success) return { error: password.error.issues[0].message };

  const miembro = await buscarMiembro(ctx, id.data);
  if (!miembro) return { error: "Usuario no válido." };

  const { error } = await createAdminClient().auth.admin.updateUserById(
    miembro.id,
    { password: password.data },
  );

  if (error) {
    return { error: "No pudimos cambiar la contraseña. Intenta de nuevo." };
  }

  return { ok: true };
}

export async function eliminarUsuario(formData: FormData) {
  const ctx = await contextoDueno();
  if (!ctx) return;

  const id = idSchema.safeParse(texto(formData, "id"));
  if (!id.success) return;

  const miembro = await buscarMiembro(ctx, id.data);
  if (!miembro) return;

  // Al borrar el usuario, su perfil se borra solo.
  await createAdminClient().auth.admin.deleteUser(miembro.id);

  revalidatePath("/panel/usuarios");
}
