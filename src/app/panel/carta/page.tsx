import { Suspense } from "react";
import { connection } from "next/server";
import {
  cambiarDisponibilidad,
  eliminarCategoria,
  eliminarPlato,
} from "@/app/acciones/carta";
import { BotonConfirmar } from "@/components/boton-confirmar";
import { obtenerContexto } from "@/lib/contexto";
import type { Categoria, Plato } from "@/types/carta";
import { FormCategoria } from "./form-categoria";
import { FormPlato } from "./form-plato";
import { SubirFoto } from "./subir-foto";

function FilaPlato({
  plato,
  restaurantId,
}: {
  plato: Plato;
  restaurantId: string;
}) {
  return (
    <li
      className={`rounded-xl bg-white p-4 ring-1 ring-stone-200 ${
        plato.available ? "" : "opacity-70"
      }`}
    >
      <div className="flex items-start gap-4">
        {plato.photo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={plato.photo_url}
            alt={plato.name}
            className="h-20 w-20 shrink-0 rounded-lg object-cover"
          />
        ) : (
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg bg-stone-100 text-xs text-stone-400">
            Sin foto
          </div>
        )}

        <div className="flex-1">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-semibold">{plato.name}</p>
              {plato.description && (
                <p className="text-sm text-stone-600">{plato.description}</p>
              )}
              {plato.allergens.length > 0 && (
                <p className="mt-1 text-xs font-medium text-amber-700">
                  Alérgenos: {plato.allergens.join(", ")}
                </p>
              )}
            </div>
            <p className="font-bold text-orange-600">
              ${plato.price.toLocaleString("es-CL")}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-4 text-sm">
        <form action={cambiarDisponibilidad}>
          <input type="hidden" name="id" value={plato.id} />
          <input
            type="hidden"
            name="disponible"
            value={String(!plato.available)}
          />
          <button
            type="submit"
            title="Haz clic para cambiar"
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              plato.available
                ? "bg-green-100 text-green-800 hover:bg-green-200"
                : "bg-stone-200 text-stone-600 hover:bg-stone-300"
            }`}
          >
            {plato.available ? "● Disponible" : "○ Agotado"}
          </button>
        </form>

        <SubirFoto
          platoId={plato.id}
          restaurantId={restaurantId}
          tieneFoto={plato.photo_url !== null}
        />

        <form action={eliminarPlato}>
          <input type="hidden" name="id" value={plato.id} />
          <BotonConfirmar
            mensaje={`¿Eliminar el plato "${plato.name}"?`}
            className="text-red-600 hover:text-red-700"
          >
            Eliminar
          </BotonConfirmar>
        </form>
      </div>

      <details className="mt-3">
        <summary className="cursor-pointer text-sm font-semibold text-orange-700">
          Editar plato
        </summary>
        <div className="mt-4">
          <FormPlato categoriaId={plato.category_id} plato={plato} />
        </div>
      </details>
    </li>
  );
}

async function ContenidoCarta() {
  await connection();
  const { supabase, perfil } = await obtenerContexto();

  if (perfil.role !== "owner") {
    return (
      <div>
        <h1 className="text-2xl font-bold">Carta</h1>
        <p className="mt-2 text-stone-600">
          Solo el dueño del restaurante puede editar la carta.
        </p>
      </div>
    );
  }

  const [{ data: categoriasData }, { data: platosData }] = await Promise.all([
    supabase.from("categories").select("id, name, position").order("position"),
    supabase
      .from("dishes")
      .select(
        "id, category_id, name, description, price, photo_url, allergens, available, position",
      )
      .order("position"),
  ]);

  const categorias = (categoriasData ?? []) as Categoria[];
  const platos = (platosData ?? []) as Plato[];

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-bold">Carta</h1>
      <p className="mt-1 text-stone-600">
        Crea tus categorías y platos. Tus clientes verán esta carta al escanear
        el QR de su mesa.
      </p>

      <div className="mt-6 rounded-xl bg-white p-4 ring-1 ring-stone-200">
        <FormCategoria />
      </div>

      {categorias.length === 0 && (
        <p className="mt-8 text-stone-500">
          Aún no tienes categorías. Crea la primera, por ejemplo
          &quot;Entradas&quot;.
        </p>
      )}

      <div className="mt-8 space-y-8">
        {categorias.map((categoria) => {
          const delaCategoria = platos.filter(
            (plato) => plato.category_id === categoria.id,
          );

          return (
            <section key={categoria.id}>
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold">
                  {categoria.name}{" "}
                  <span className="text-sm font-normal text-stone-500">
                    · {delaCategoria.length}{" "}
                    {delaCategoria.length === 1 ? "plato" : "platos"}
                  </span>
                </h2>
                <form action={eliminarCategoria}>
                  <input type="hidden" name="id" value={categoria.id} />
                  <BotonConfirmar
                    mensaje={`¿Eliminar la categoría "${categoria.name}" y todos sus platos?`}
                    className="text-sm text-red-600 hover:text-red-700"
                  >
                    Eliminar categoría
                  </BotonConfirmar>
                </form>
              </div>

              <ul className="mt-3 space-y-3">
                {delaCategoria.map((plato) => (
                  <FilaPlato
                    key={plato.id}
                    plato={plato}
                    restaurantId={perfil.restaurant_id}
                  />
                ))}
              </ul>

              <details className="mt-3 rounded-xl border border-dashed border-orange-300 bg-orange-50/50 p-4">
                <summary className="cursor-pointer font-semibold text-orange-700">
                  + Agregar plato a {categoria.name}
                </summary>
                <div className="mt-4">
                  <FormPlato categoriaId={categoria.id} />
                </div>
              </details>
            </section>
          );
        })}
      </div>
    </div>
  );
}

export default function CartaPage() {
  return (
    <Suspense fallback={<p className="text-stone-500">Cargando la carta…</p>}>
      <ContenidoCarta />
    </Suspense>
  );
}
