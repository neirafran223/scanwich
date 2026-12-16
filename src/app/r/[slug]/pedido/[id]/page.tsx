import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { idSchema } from "@/lib/validaciones/carta";

type Params = Promise<{ slug: string; id: string }>;

const ESTADOS: Record<
  string,
  { titulo: string; detalle: string; color: string }
> = {
  received: {
    titulo: "Pedido recibido",
    detalle: "La cocina ya tiene tu pedido.",
    color: "bg-amber-100 text-amber-800",
  },
  preparing: {
    titulo: "En preparación",
    detalle: "Estamos cocinando tu pedido.",
    color: "bg-blue-100 text-blue-800",
  },
  ready: {
    titulo: "¡Listo!",
    detalle: "Tu pedido va camino a la mesa.",
    color: "bg-green-100 text-green-800",
  },
  delivered: {
    titulo: "Entregado",
    detalle: "¡Buen provecho!",
    color: "bg-stone-200 text-stone-700",
  },
  cancelled: {
    titulo: "Cancelado",
    detalle: "Este pedido fue cancelado. Habla con el personal.",
    color: "bg-red-100 text-red-800",
  },
};

function precio(valor: number): string {
  return `$${valor.toLocaleString("es-CL")}`;
}

async function ContenidoPedido({ params }: { params: Params }) {
  await connection();
  const { slug, id } = await params;

  const idValido = idSchema.safeParse(id);
  if (!idValido.success) notFound();

  const admin = createAdminClient();

  const { data: restaurante } = await admin
    .from("restaurants")
    .select("id, name")
    .eq("slug", slug)
    .maybeSingle();

  if (!restaurante) notFound();

  const { data: pedido } = await admin
    .from("orders")
    .select("id, number, status, total, note, table_id")
    .eq("id", idValido.data)
    .eq("restaurant_id", restaurante.id)
    .maybeSingle();

  if (!pedido) notFound();

  const { data: items } = await admin
    .from("order_items")
    .select("id, name, price, quantity, note")
    .eq("order_id", pedido.id);

  const { data: mesa } = pedido.table_id
    ? await admin
        .from("tables")
        .select("number, label")
        .eq("id", pedido.table_id)
        .maybeSingle()
    : { data: null };

  const estado = ESTADOS[pedido.status] ?? ESTADOS.received;

  return (
    <main className="mx-auto min-h-screen max-w-md bg-orange-50 px-5 py-10">
      <p className="text-sm font-medium text-stone-600">{restaurante.name}</p>
      <h1 className="mt-1 text-3xl font-extrabold text-stone-900">
        Pedido #{pedido.number}
      </h1>
      {mesa && (
        <p className="text-stone-600">{mesa.label ?? `Mesa ${mesa.number}`}</p>
      )}

      <div className={`mt-6 rounded-2xl p-5 ${estado.color}`}>
        <p className="text-lg font-bold">{estado.titulo}</p>
        <p className="text-sm">{estado.detalle}</p>
      </div>

      <ul className="mt-6 space-y-3 rounded-2xl bg-white p-5 ring-1 ring-stone-200">
        {(items ?? []).map((item) => (
          <li key={item.id} className="flex justify-between gap-3">
            <div>
              <p className="font-medium text-stone-900">
                {item.quantity}× {item.name}
              </p>
              {item.note && (
                <p className="text-sm text-stone-500">Nota: {item.note}</p>
              )}
            </div>
            <p className="text-stone-700">
              {precio(item.price * item.quantity)}
            </p>
          </li>
        ))}

        <li className="flex justify-between border-t border-stone-200 pt-3 text-lg font-bold text-stone-900">
          <span>Total</span>
          <span>{precio(pedido.total)}</span>
        </li>
      </ul>

      {pedido.note && (
        <p className="mt-4 text-sm text-stone-600">
          Tu comentario: {pedido.note}
        </p>
      )}

      <p className="mt-6 text-center text-xs text-stone-500">
        Actualiza la página para ver el estado de tu pedido.
      </p>
    </main>
  );
}

export default function PedidoPage({ params }: { params: Params }) {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-orange-50">
          <p className="text-stone-500">Cargando tu pedido…</p>
        </main>
      }
    >
      <ContenidoPedido params={params} />
    </Suspense>
  );
}
