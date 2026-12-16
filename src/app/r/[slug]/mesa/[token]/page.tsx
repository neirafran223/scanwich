import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { CategoriaPublica, PlatoPublico } from "@/types/carta";
import { CartaCliente } from "./carta-cliente";

type Params = Promise<{ slug: string; token: string }>;

async function ContenidoMesa({ params }: { params: Params }) {
  await connection();
  const { slug, token } = await params;
  const admin = createAdminClient();

  const { data: restaurante } = await admin
    .from("restaurants")
    .select("id, name, plan_status")
    .eq("slug", slug)
    .maybeSingle();

  if (!restaurante) notFound();

  const { data: mesa } = await admin
    .from("tables")
    .select("number, label")
    .eq("restaurant_id", restaurante.id)
    .eq("qr_token", token)
    .maybeSingle();

  if (!mesa) notFound();

  if (restaurante.plan_status === "canceled") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-orange-50 px-6 text-center">
        <p className="text-stone-700">
          Este restaurante no está recibiendo pedidos por ahora.
        </p>
      </main>
    );
  }

  const [{ data: categorias }, { data: platos }] = await Promise.all([
    admin
      .from("categories")
      .select("id, name")
      .eq("restaurant_id", restaurante.id)
      .order("position"),
    admin
      .from("dishes")
      .select(
        "id, category_id, name, description, price, photo_url, allergens, available",
      )
      .eq("restaurant_id", restaurante.id)
      .order("position"),
  ]);

  const listaPlatos = (platos ?? []) as PlatoPublico[];

  // Solo se muestran las categorías que tienen platos
  const categoriasPublicas: CategoriaPublica[] = (categorias ?? [])
    .map((categoria) => ({
      id: categoria.id as string,
      name: categoria.name as string,
      platos: listaPlatos.filter((plato) => plato.category_id === categoria.id),
    }))
    .filter((categoria) => categoria.platos.length > 0);

  return (
    <CartaCliente
      slug={slug}
      token={token}
      restaurante={restaurante.name}
      mesa={mesa.label ?? `Mesa ${mesa.number}`}
      categorias={categoriasPublicas}
    />
  );
}

export default function MesaPage({ params }: { params: Params }) {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-orange-50">
          <p className="text-stone-500">Cargando la carta…</p>
        </main>
      }
    >
      <ContenidoMesa params={params} />
    </Suspense>
  );
}
