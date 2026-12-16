"use server";

import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { pedidoSchema } from "@/lib/validaciones/pedido";

export type EstadoPedido = { error: string };

const MAX_PEDIDOS_POR_MINUTO = 3;

export async function crearPedido(datos: unknown): Promise<EstadoPedido> {
  const resultado = pedidoSchema.safeParse(datos);
  if (!resultado.success) {
    return { error: resultado.error.issues[0].message };
  }

  const { slug, token, nota, items } = resultado.data;
  const admin = createAdminClient();

  // 1. El restaurante
  const { data: restaurante } = await admin
    .from("restaurants")
    .select("id, plan_status")
    .eq("slug", slug)
    .maybeSingle();

  if (!restaurante || restaurante.plan_status === "canceled") {
    return { error: "Este restaurante no está recibiendo pedidos por ahora." };
  }

  // 2. La mesa: el token del QR debe corresponder a este restaurante
  const { data: mesa } = await admin
    .from("tables")
    .select("id")
    .eq("restaurant_id", restaurante.id)
    .eq("qr_token", token)
    .maybeSingle();

  if (!mesa) {
    return { error: "Mesa no válida. Escanea el código QR de nuevo." };
  }

  // 3. Límite de envíos: evita pedidos repetidos o falsos
  const hace1min = new Date(Date.now() - 60_000).toISOString();
  const { count } = await admin
    .from("orders")
    .select("id", { count: "exact", head: true })
    .eq("table_id", mesa.id)
    .gte("created_at", hace1min);

  if ((count ?? 0) >= MAX_PEDIDOS_POR_MINUTO) {
    return {
      error:
        "Enviaste varios pedidos seguidos. Espera un minuto e intenta de nuevo.",
    };
  }

  // 4. Los platos: existen, son de este restaurante y están disponibles
  const ids = [...new Set(items.map((item) => item.platoId))];
  const { data: platos } = await admin
    .from("dishes")
    .select("id, name, price, available")
    .eq("restaurant_id", restaurante.id)
    .in("id", ids);

  const porId = new Map((platos ?? []).map((plato) => [plato.id, plato]));
  const lineas = [];

  for (const item of items) {
    const plato = porId.get(item.platoId);

    if (!plato) {
      return { error: "Uno de los platos ya no existe. Actualiza la carta." };
    }
    if (!plato.available) {
      return {
        error: `"${plato.name}" está agotado. Quítalo del pedido para continuar.`,
      };
    }

    lineas.push({ plato, cantidad: item.cantidad, nota: item.nota });
  }

  // 5. El total se calcula aquí, con los precios de la base de datos
  const total = lineas.reduce(
    (suma, linea) => suma + linea.plato.price * linea.cantidad,
    0,
  );

  // 6. Guardar el pedido y sus platos
  const { data: pedido, error: errorPedido } = await admin
    .from("orders")
    .insert({
      restaurant_id: restaurante.id,
      table_id: mesa.id,
      note: nota || null,
      total,
    })
    .select("id")
    .single();

  if (errorPedido || !pedido) {
    return { error: "No pudimos enviar tu pedido. Intenta de nuevo." };
  }

  const { error: errorItems } = await admin.from("order_items").insert(
    lineas.map((linea) => ({
      restaurant_id: restaurante.id,
      order_id: pedido.id,
      dish_id: linea.plato.id,
      name: linea.plato.name,
      price: linea.plato.price,
      quantity: linea.cantidad,
      note: linea.nota || null,
    })),
  );

  if (errorItems) {
    // Si falla, se deshace el pedido para no dejarlo vacío.
    await admin.from("orders").delete().eq("id", pedido.id);
    return { error: "No pudimos enviar tu pedido. Intenta de nuevo." };
  }

  redirect(`/r/${slug}/pedido/${pedido.id}`);
}
