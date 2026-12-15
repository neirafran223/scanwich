"use server";

import { revalidatePath } from "next/cache";
import { obtenerContexto } from "@/lib/contexto";
import { BUCKET_FOTOS, rutaDesdeUrl, urlPublicaFoto } from "@/lib/fotos";
import { idSchema } from "@/lib/validaciones/carta";

export type EstadoFoto = { error?: string; ok?: boolean };

// Se llama después de que el navegador subió la foto al almacén.
export async function guardarFotoPlato(
  platoId: string,
  ruta: string,
): Promise<EstadoFoto> {
  const ctx = await obtenerContexto();
  if (ctx.perfil.role !== "owner") {
    return { error: "Solo el dueño puede editar la carta." };
  }

  const id = idSchema.safeParse(platoId);
  if (!id.success) return { error: "Plato no válido." };

  // La ruta debe estar en la carpeta de tu restaurante y tener el formato esperado.
  const formato = new RegExp(
    `^${ctx.perfil.restaurant_id}/${id.data}-\\d+\\.jpg$`,
  );
  if (!formato.test(ruta)) return { error: "Ruta de foto no válida." };

  const { data: actual } = await ctx.supabase
    .from("dishes")
    .select("photo_url")
    .eq("id", id.data)
    .maybeSingle();

  if (!actual) return { error: "Plato no válido." };

  const { error } = await ctx.supabase
    .from("dishes")
    .update({ photo_url: urlPublicaFoto(ruta) })
    .eq("id", id.data);

  if (error) return { error: "No pudimos guardar la foto. Intenta de nuevo." };

  // Borra la foto anterior para no acumular archivos.
  const anterior = rutaDesdeUrl(actual.photo_url);
  if (anterior) {
    await ctx.supabase.storage.from(BUCKET_FOTOS).remove([anterior]);
  }

  revalidatePath("/panel/carta");
  return { ok: true };
}

export async function quitarFotoPlato(formData: FormData) {
  const ctx = await obtenerContexto();
  if (ctx.perfil.role !== "owner") return;

  const id = idSchema.safeParse(String(formData.get("id") ?? ""));
  if (!id.success) return;

  const { data: actual } = await ctx.supabase
    .from("dishes")
    .select("photo_url")
    .eq("id", id.data)
    .maybeSingle();

  if (!actual) return;

  await ctx.supabase
    .from("dishes")
    .update({ photo_url: null })
    .eq("id", id.data);

  const ruta = rutaDesdeUrl(actual.photo_url);
  if (ruta) {
    await ctx.supabase.storage.from(BUCKET_FOTOS).remove([ruta]);
  }

  revalidatePath("/panel/carta");
}
