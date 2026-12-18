"use server";

import { revalidatePath } from "next/cache";
import { obtenerContexto } from "@/lib/contexto";
import { idSchema } from "@/lib/validaciones/carta";
import { etiquetaSchema, mesasSchema } from "@/lib/validaciones/equipo";

export type EstadoMesas = { error?: string; ok?: boolean };

const SOLO_DUENO = "Solo el dueño puede administrar las mesas.";
const MAXIMO_MESAS = 100;

function texto(formData: FormData, campo: string): string {
  return String(formData.get(campo) ?? "");
}

// Solo continúa si el usuario es el dueño del restaurante.
async function contextoDueno() {
  const ctx = await obtenerContexto();
  return ctx.perfil.role === "owner" ? ctx : null;
}

export async function crearMesas(
  _anterior: EstadoMesas,
  formData: FormData,
): Promise<EstadoMesas> {
  const ctx = await contextoDueno();
  if (!ctx) return { error: SOLO_DUENO };

  const resultado = mesasSchema.safeParse({
    cantidad: texto(formData, "cantidad"),
  });
  if (!resultado.success) {
    return { error: resultado.error.issues[0].message };
  }
  const { cantidad } = resultado.data;

  const { count } = await ctx.supabase
    .from("tables")
    .select("id", { count: "exact", head: true });

  if ((count ?? 0) + cantidad > MAXIMO_MESAS) {
    return { error: `Tu restaurante puede tener hasta ${MAXIMO_MESAS} mesas.` };
  }

  // Las mesas nuevas siguen la numeración existente.
  const { data: ultima } = await ctx.supabase
    .from("tables")
    .select("number")
    .order("number", { ascending: false })
    .limit(1)
    .maybeSingle();

  const inicio = (ultima?.number ?? 0) + 1;

  const filas = Array.from({ length: cantidad }, (_, i) => ({
    restaurant_id: ctx.perfil.restaurant_id,
    number: inicio + i,
  }));

  const { error } = await ctx.supabase.from("tables").insert(filas);

  if (error) {
    return { error: "No pudimos crear las mesas. Intenta de nuevo." };
  }

  revalidatePath("/panel/mesas");
  return { ok: true };
}

export async function renombrarMesa(formData: FormData) {
  const ctx = await contextoDueno();
  if (!ctx) return;

  const id = idSchema.safeParse(texto(formData, "id"));
  const etiqueta = etiquetaSchema.safeParse(texto(formData, "etiqueta"));
  if (!id.success || !etiqueta.success) return;

  await ctx.supabase
    .from("tables")
    .update({ label: etiqueta.data || null })
    .eq("id", id.data);

  revalidatePath("/panel/mesas");
}

// Genera un token nuevo: el QR impreso anterior deja de funcionar al instante.
export async function regenerarQr(formData: FormData) {
  const ctx = await contextoDueno();
  if (!ctx) return;

  const id = idSchema.safeParse(texto(formData, "id"));
  if (!id.success) return;

  await ctx.supabase
    .from("tables")
    .update({ qr_token: crypto.randomUUID().replaceAll("-", "") })
    .eq("id", id.data);

  revalidatePath("/panel/mesas");
}

export async function eliminarMesa(formData: FormData) {
  const ctx = await contextoDueno();
  if (!ctx) return;

  const id = idSchema.safeParse(texto(formData, "id"));
  if (!id.success) return;

  // Los pedidos anteriores se conservan, solo quedan sin mesa asignada.
  await ctx.supabase.from("tables").delete().eq("id", id.data);

  revalidatePath("/panel/mesas");
}
