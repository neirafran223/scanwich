"use server";

import { z } from "zod";
import { obtenerContexto } from "@/lib/contexto";
import { idSchema } from "@/lib/validaciones/carta";

const nuevoEstadoSchema = z.enum([
  "preparing",
  "ready",
  "delivered",
  "cancelled",
]);

// Estados desde los que se permite llegar a cada estado nuevo.
const ESTADOS_PREVIOS = {
  preparing: ["received"],
  ready: ["preparing"],
  delivered: ["ready"],
  cancelled: ["received"],
} as const;

export async function cambiarEstadoPedido(
  pedidoId: string,
  nuevoEstado: string,
): Promise<{ error?: string }> {
  const id = idSchema.safeParse(pedidoId);
  const estado = nuevoEstadoSchema.safeParse(nuevoEstado);

  if (!id.success || !estado.success) {
    return { error: "Pedido no válido." };
  }

  const { supabase } = await obtenerContexto();

  // Las reglas de seguridad (RLS) limitan el cambio a pedidos de tu restaurante.
  const { data, error } = await supabase
    .from("orders")
    .update({ status: estado.data })
    .eq("id", id.data)
    .in("status", [...ESTADOS_PREVIOS[estado.data]])
    .select("id");

  if (error) {
    return { error: "No pudimos cambiar el estado. Intenta de nuevo." };
  }

  if (!data || data.length === 0) {
    return {
      error: "Este pedido ya cambió de estado. La pantalla se actualizó.",
    };
  }

  return {};
}
export async function atenderLlamado(
  llamadoId: string,
): Promise<{ error?: string }> {
  const id = idSchema.safeParse(llamadoId);
  if (!id.success) return { error: "Llamado no válido." };

  const { supabase } = await obtenerContexto();

  const { error } = await supabase
    .from("service_calls")
    .update({ status: "attended" })
    .eq("id", id.data)
    .eq("status", "open");

  if (error) {
    return { error: "No pudimos marcar el llamado. Intenta de nuevo." };
  }

  return {};
}
