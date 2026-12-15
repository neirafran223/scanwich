"use server";

import { revalidatePath } from "next/cache";
import { obtenerContexto } from "@/lib/contexto";
import {
  categoriaSchema,
  idSchema,
  platoSchema,
} from "@/lib/validaciones/carta";
import { BUCKET_FOTOS, rutaDesdeUrl } from "@/lib/fotos";

export type EstadoCarta = { error?: string; ok?: boolean };

const SOLO_DUENO = "Solo el dueño puede editar la carta.";

function texto(formData: FormData, campo: string): string {
  return String(formData.get(campo) ?? "");
}

function leerId(formData: FormData, campo = "id"): string | null {
  const resultado = idSchema.safeParse(texto(formData, campo));
  return resultado.success ? resultado.data : null;
}

// Solo continúa si el usuario es el dueño del restaurante.
async function contextoDueno() {
  const ctx = await obtenerContexto();
  return ctx.perfil.role === "owner" ? ctx : null;
}

function leerPlato(formData: FormData) {
  return platoSchema.safeParse({
    nombre: texto(formData, "nombre"),
    descripcion: texto(formData, "descripcion"),
    precio: texto(formData, "precio"),
    alergenos: formData.getAll("alergenos").map(String),
  });
}

// ---------- Categorías ----------

export async function crearCategoria(
  _anterior: EstadoCarta,
  formData: FormData,
): Promise<EstadoCarta> {
  const ctx = await contextoDueno();
  if (!ctx) return { error: SOLO_DUENO };

  const resultado = categoriaSchema.safeParse({
    nombre: texto(formData, "nombre"),
  });
  if (!resultado.success) {
    return { error: resultado.error.issues[0].message };
  }

  // La nueva categoría va al final de la lista.
  const { data: ultima } = await ctx.supabase
    .from("categories")
    .select("position")
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { error } = await ctx.supabase.from("categories").insert({
    restaurant_id: ctx.perfil.restaurant_id,
    name: resultado.data.nombre,
    position: (ultima?.position ?? 0) + 1,
  });

  if (error)
    return { error: "No pudimos crear la categoría. Intenta de nuevo." };

  revalidatePath("/panel/carta");
  return { ok: true };
}

export async function eliminarCategoria(formData: FormData) {
  const ctx = await contextoDueno();
  if (!ctx) return;

  const id = leerId(formData);
  if (!id) return;

  // Guarda las fotos de sus platos para borrarlas después.
  const { data: platos } = await ctx.supabase
    .from("dishes")
    .select("photo_url")
    .eq("category_id", id);

  const rutas = (platos ?? [])
    .map((plato) => rutaDesdeUrl(plato.photo_url))
    .filter((ruta): ruta is string => ruta !== null);

  // Al eliminar la categoría se eliminan también sus platos.
  await ctx.supabase.from("categories").delete().eq("id", id);

  if (rutas.length > 0) {
    await ctx.supabase.storage.from(BUCKET_FOTOS).remove(rutas);
  }

  revalidatePath("/panel/carta");
}

// ---------- Platos ----------

export async function crearPlato(
  _anterior: EstadoCarta,
  formData: FormData,
): Promise<EstadoCarta> {
  const ctx = await contextoDueno();
  if (!ctx) return { error: SOLO_DUENO };

  const categoriaId = leerId(formData, "categoria_id");
  if (!categoriaId) return { error: "Categoría no válida." };

  const resultado = leerPlato(formData);
  if (!resultado.success) {
    return { error: resultado.error.issues[0].message };
  }
  const { nombre, descripcion, precio, alergenos } = resultado.data;

  // La categoría debe ser de tu restaurante (las reglas de seguridad la filtran).
  const { data: categoria } = await ctx.supabase
    .from("categories")
    .select("id")
    .eq("id", categoriaId)
    .maybeSingle();
  if (!categoria) return { error: "Categoría no válida." };

  const { data: ultimo } = await ctx.supabase
    .from("dishes")
    .select("position")
    .eq("category_id", categoriaId)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { error } = await ctx.supabase.from("dishes").insert({
    restaurant_id: ctx.perfil.restaurant_id,
    category_id: categoriaId,
    name: nombre,
    description: descripcion || null,
    price: precio,
    allergens: alergenos,
    position: (ultimo?.position ?? 0) + 1,
  });

  if (error) return { error: "No pudimos guardar el plato. Intenta de nuevo." };

  revalidatePath("/panel/carta");
  return { ok: true };
}

export async function actualizarPlato(
  _anterior: EstadoCarta,
  formData: FormData,
): Promise<EstadoCarta> {
  const ctx = await contextoDueno();
  if (!ctx) return { error: SOLO_DUENO };

  const id = leerId(formData);
  if (!id) return { error: "Plato no válido." };

  const resultado = leerPlato(formData);
  if (!resultado.success) {
    return { error: resultado.error.issues[0].message };
  }
  const { nombre, descripcion, precio, alergenos } = resultado.data;

  const { data, error } = await ctx.supabase
    .from("dishes")
    .update({
      name: nombre,
      description: descripcion || null,
      price: precio,
      allergens: alergenos,
    })
    .eq("id", id)
    .select("id");

  if (error || !data || data.length === 0) {
    return { error: "No pudimos guardar los cambios. Intenta de nuevo." };
  }

  revalidatePath("/panel/carta");
  return { ok: true };
}

export async function cambiarDisponibilidad(formData: FormData) {
  const ctx = await contextoDueno();
  if (!ctx) return;

  const id = leerId(formData);
  if (!id) return;

  const disponible = texto(formData, "disponible") === "true";

  await ctx.supabase
    .from("dishes")
    .update({ available: disponible })
    .eq("id", id);
  revalidatePath("/panel/carta");
}

export async function eliminarPlato(formData: FormData) {
  const ctx = await contextoDueno();
  if (!ctx) return;

  const id = leerId(formData);
  if (!id) return;

  const { data: plato } = await ctx.supabase
    .from("dishes")
    .select("photo_url")
    .eq("id", id)
    .maybeSingle();

  await ctx.supabase.from("dishes").delete().eq("id", id);

  const ruta = rutaDesdeUrl(plato?.photo_url ?? null);
  if (ruta) {
    await ctx.supabase.storage.from(BUCKET_FOTOS).remove([ruta]);
  }

  revalidatePath("/panel/carta");
}
