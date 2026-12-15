import { Suspense } from "react";
import { createAdminClient } from "@/lib/supabase/admin";

async function ListaPlatos() {
  const supabase = createAdminClient();
  const { data: platos, error } = await supabase
    .from("dishes")
    .select("name, price")
    .order("name");

  if (error) {
    return <pre className="text-red-600">{error.message}</pre>;
  }

  return (
    <ul className="space-y-2">
      {platos?.map((p) => (
        <li key={p.name} className="flex justify-between border-b pb-2">
          <span>{p.name}</span>
          <span>${p.price.toLocaleString("es-CL")}</span>
        </li>
      ))}
    </ul>
  );
}

export default function PruebaPage() {
  return (
    <main className="mx-auto max-w-xl p-8">
      <h1 className="mb-4 text-2xl font-bold">Prueba de conexión</h1>
      <Suspense fallback={<p>Cargando platos…</p>}>
        <ListaPlatos />
      </Suspense>
    </main>
  );
}
