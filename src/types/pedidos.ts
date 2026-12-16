export type EstadoDelPedido =
  | "received"
  | "preparing"
  | "ready"
  | "delivered"
  | "cancelled";

export type ItemPedido = {
  id: string;
  name: string;
  quantity: number;
  note: string | null;
};

// Pedidos que aparecen en la pantalla de cocina (los activos)
export type PedidoCocina = {
  id: string;
  number: number;
  status: "received" | "preparing" | "ready";
  note: string | null;
  created_at: string;
  table_id: string | null;
  order_items: ItemPedido[];
};
export type Llamado = {
  id: string;
  type: "waiter" | "bill";
  created_at: string;
  table_id: string;
};
