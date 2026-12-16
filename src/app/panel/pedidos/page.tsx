import { Suspense } from "react";
import { connection } from "next/server";
import { obtenerContexto } from "@/lib/contexto";
import type { PedidoCocina } from "@/types/pedidos";
import { TableroCocina } from "./tablero-cocina";

async function ContenidoPedidos() {
  await connection();
  const { supabase, perfil } = await obtenerContexto();

  const [{ data: pedidos }, { data: mesas }] = await Promise.all([
    supabase
      .from("orders")
      .select(
        "id, number, status, note, created_at, table_id, order_items(id, name, quantity, note)",
      )
      .in("status", ["received", "preparing", "ready"])
      .order("created_at", { ascending: true }),
    supabase.from("tables").select("id, number, label"),
  ]);

  const nombresMesas: Record<string, string> = {};
  for (const mesa of mesas ?? []) {
    nombresMesas[mesa.id] = mesa.label ?? `Mesa ${mesa.number}`;
  }

  return (
    <TableroCocina
      restaurantId={perfil.restaurant_id}
      nombresMesas={nombresMesas}
      inicial={(pedidos ?? []) as unknown as PedidoCocina[]}
    />
  );
}

export default function PedidosPage() {
  return (
    <Suspense fallback={<p className="text-stone-500">Cargando pedidos…</p>}>
      <ContenidoPedidos />
    </Suspense>
  );
}
