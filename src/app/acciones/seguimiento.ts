"use server";

import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { idSchema } from "@/lib/validaciones/carta";

const slugSchema = z.string().min(1).max(80);
const tipoSchema = z.enum(["waiter", "bill"]);

// El identificador del pedido (largo e imposible de adivinar) es la "llave":
// solo quien lo hizo conoce esta dirección.
async function buscarPedido(slug: string, pedidoId: string) {
  const slugValido = slugSchema.safeParse(slug);
  const idValido = idSchema.safeParse(pedidoId);
  if (!slugValido.success || !idValido.success) return null;

  const admin = createAdminClient();

  const { data: restaurante } = await admin
    .from("restaurants")
    .select("id")
    .eq("slug", slugValido.data)
    .maybeSingle();

  if (!restaurante) return null;

  const { data: pedido } = await admin
    .from("orders")
    .select("id, status, table_id")
    .eq("id", idValido.data)
    .eq("restaurant_id", restaurante.id)
    .maybeSingle();

  if (!pedido) return null;

  return { admin, restaurantId: restaurante.id as string, pedido };
}

export async function consultarPedido(
  slug: string,
  pedidoId: string,
): Promise<{ status?: string; error?: string }> {
  const encontrado = await buscarPedido(slug, pedidoId);
  if (!encontrado) return { error: "Pedido no encontrado." };

  return { status: encontrado.pedido.status };
}

export async function crearLlamado(
  slug: string,
  pedidoId: string,
  tipo: string,
): Promise<{ ok?: boolean; yaAvisado?: boolean; error?: string }> {
  const tipoValido = tipoSchema.safeParse(tipo);
  if (!tipoValido.success) return { error: "Solicitud no válida." };

  const encontrado = await buscarPedido(slug, pedidoId);
  if (!encontrado || !encontrado.pedido.table_id) {
    return { error: "No pudimos avisar al personal. Llama a un mesero." };
  }

  const { admin, restaurantId, pedido } = encontrado;

  // Si ya hay un llamado igual sin atender, no se repite.
  const { data: abiertos } = await admin
    .from("service_calls")
    .select("id")
    .eq("table_id", pedido.table_id)
    .eq("type", tipoValido.data)
    .eq("status", "open")
    .limit(1);

  if (abiertos && abiertos.length > 0) {
    return { ok: true, yaAvisado: true };
  }

  const { error } = await admin.from("service_calls").insert({
    restaurant_id: restaurantId,
    table_id: pedido.table_id,
    type: tipoValido.data,
  });

  if (error) {
    return { error: "No pudimos avisar al personal. Intenta de nuevo." };
  }

  return { ok: true };
}
