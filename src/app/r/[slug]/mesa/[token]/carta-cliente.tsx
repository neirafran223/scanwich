"use client";

import { useMemo, useState, useTransition } from "react";
import { crearPedido } from "@/app/acciones/pedidos";
import type { CategoriaPublica, PlatoPublico } from "@/types/carta";

type Linea = { platoId: string; cantidad: number; nota: string };

type Props = {
  slug: string;
  token: string;
  restaurante: string;
  mesa: string;
  categorias: CategoriaPublica[];
};

const MAX_POR_PLATO = 20;

function precio(valor: number): string {
  return `$${valor.toLocaleString("es-CL")}`;
}

export function CartaCliente({
  slug,
  token,
  restaurante,
  mesa,
  categorias,
}: Props) {
  const [carrito, setCarrito] = useState<Linea[]>([]);
  const [abierto, setAbierto] = useState(false);
  const [notaGeneral, setNotaGeneral] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pendiente, startTransition] = useTransition();

  const platosPorId = useMemo(() => {
    const mapa = new Map<string, PlatoPublico>();
    for (const categoria of categorias) {
      for (const plato of categoria.platos) mapa.set(plato.id, plato);
    }
    return mapa;
  }, [categorias]);

  const unidades = carrito.reduce((suma, l) => suma + l.cantidad, 0);
  const total = carrito.reduce(
    (suma, l) => suma + (platosPorId.get(l.platoId)?.price ?? 0) * l.cantidad,
    0,
  );

  function cantidadDe(platoId: string): number {
    return carrito.find((l) => l.platoId === platoId)?.cantidad ?? 0;
  }

  function cambiarCantidad(platoId: string, cambio: number) {
    setError(null);
    setCarrito((actual) => {
      const existe = actual.find((l) => l.platoId === platoId);

      if (!existe) {
        return cambio > 0
          ? [...actual, { platoId, cantidad: 1, nota: "" }]
          : actual;
      }

      const cantidad = Math.min(MAX_POR_PLATO, existe.cantidad + cambio);
      if (cantidad <= 0) return actual.filter((l) => l.platoId !== platoId);

      return actual.map((l) =>
        l.platoId === platoId ? { ...l, cantidad } : l,
      );
    });
  }

  function cambiarNota(platoId: string, nota: string) {
    setCarrito((actual) =>
      actual.map((l) => (l.platoId === platoId ? { ...l, nota } : l)),
    );
  }

  function enviar() {
    setError(null);
    startTransition(async () => {
      const resultado = await crearPedido({
        slug,
        token,
        nota: notaGeneral,
        items: carrito.map((l) => ({
          platoId: l.platoId,
          cantidad: l.cantidad,
          nota: l.nota,
        })),
      });

      // Si todo sale bien, el servidor redirige a la página del pedido.
      if (resultado?.error) setError(resultado.error);
    });
  }

  return (
    <div className="mx-auto min-h-screen max-w-md bg-orange-50 pb-28">
      <header className="sticky top-0 z-10 bg-orange-50/95 px-5 pb-3 pt-8 backdrop-blur">
        <h1 className="text-2xl font-extrabold text-stone-900">
          {restaurante}
        </h1>
        <p className="text-sm text-stone-600">
          {mesa} · Tu pedido va directo a cocina
        </p>

        <nav className="-mx-5 mt-3 flex gap-2 overflow-x-auto px-5 pb-1">
          {categorias.map((categoria) => (
            <a
              key={categoria.id}
              href={`#cat-${categoria.id}`}
              className="shrink-0 rounded-full border border-stone-300 bg-white px-4 py-1.5 text-sm font-medium text-stone-800"
            >
              {categoria.name}
            </a>
          ))}
        </nav>
      </header>

      <main className="space-y-8 px-5 pt-4">
        {categorias.length === 0 && (
          <p className="text-center text-stone-500">
            Esta carta aún no tiene platos.
          </p>
        )}

        {categorias.map((categoria) => (
          <section
            key={categoria.id}
            id={`cat-${categoria.id}`}
            className="scroll-mt-36"
          >
            <h2 className="mb-3 text-lg font-bold text-stone-900">
              {categoria.name}
            </h2>

            <ul className="space-y-3">
              {categoria.platos.map((plato) => {
                const cantidad = cantidadDe(plato.id);

                return (
                  <li
                    key={plato.id}
                    className={`flex gap-3 rounded-2xl bg-white p-3 ring-1 ring-stone-200 ${
                      plato.available ? "" : "opacity-50"
                    }`}
                  >
                    {plato.photo_url && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={plato.photo_url}
                        alt={plato.name}
                        className="h-20 w-20 shrink-0 rounded-xl object-cover"
                      />
                    )}

                    <div className="flex min-w-0 flex-1 flex-col">
                      <p className="font-semibold text-stone-900">
                        {plato.name}
                      </p>
                      {plato.description && (
                        <p className="text-sm text-stone-600">
                          {plato.description}
                        </p>
                      )}
                      {plato.allergens.length > 0 && (
                        <p className="mt-1 text-xs font-medium text-amber-700">
                          Contiene: {plato.allergens.join(", ")}
                        </p>
                      )}

                      <div className="mt-auto flex items-center justify-between pt-2">
                        <span className="font-bold text-orange-600">
                          {precio(plato.price)}
                        </span>

                        {!plato.available ? (
                          <span className="rounded-full bg-stone-200 px-3 py-1 text-xs font-semibold text-stone-600">
                            Agotado
                          </span>
                        ) : cantidad === 0 ? (
                          <button
                            type="button"
                            aria-label={`Agregar ${plato.name}`}
                            onClick={() => cambiarCantidad(plato.id, 1)}
                            className="flex h-9 w-9 items-center justify-center rounded-full bg-orange-600 text-xl font-bold text-white hover:bg-orange-700"
                          >
                            +
                          </button>
                        ) : (
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              aria-label={`Quitar uno de ${plato.name}`}
                              onClick={() => cambiarCantidad(plato.id, -1)}
                              className="flex h-9 w-9 items-center justify-center rounded-full border border-stone-300 text-xl font-bold text-stone-700"
                            >
                              −
                            </button>
                            <span className="w-4 text-center font-semibold">
                              {cantidad}
                            </span>
                            <button
                              type="button"
                              aria-label={`Agregar otro ${plato.name}`}
                              onClick={() => cambiarCantidad(plato.id, 1)}
                              className="flex h-9 w-9 items-center justify-center rounded-full bg-orange-600 text-xl font-bold text-white hover:bg-orange-700"
                            >
                              +
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </main>

      {/* Barra inferior con el resumen del pedido */}
      {unidades > 0 && !abierto && (
        <div className="fixed inset-x-0 bottom-0 z-20 mx-auto max-w-md bg-gradient-to-t from-orange-50 via-orange-50 to-transparent px-5 pb-5 pt-6">
          <button
            type="button"
            onClick={() => setAbierto(true)}
            className="flex w-full items-center justify-between rounded-2xl bg-orange-600 px-5 py-4 font-semibold text-white shadow-lg hover:bg-orange-700"
          >
            <span>Ver pedido ({unidades})</span>
            <span>{precio(total)}</span>
          </button>
        </div>
      )}

      {/* Hoja con el detalle del pedido */}
      {abierto && (
        <div className="fixed inset-0 z-30 flex items-end bg-black/40">
          <div className="mx-auto max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-5">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-xl font-bold text-stone-900">Tu pedido</h2>
                <p className="text-sm text-stone-600">{mesa}</p>
              </div>
              <button
                type="button"
                onClick={() => setAbierto(false)}
                className="text-sm font-semibold text-orange-700"
              >
                Seguir pidiendo
              </button>
            </div>

            {carrito.length === 0 ? (
              <p className="py-8 text-center text-stone-500">
                Tu pedido está vacío.
              </p>
            ) : (
              <ul className="mt-4 space-y-4">
                {carrito.map((linea) => {
                  const plato = platosPorId.get(linea.platoId);
                  if (!plato) return null;

                  return (
                    <li
                      key={linea.platoId}
                      className="border-b border-stone-100 pb-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-semibold text-stone-900">
                            {plato.name}
                          </p>
                          <p className="text-sm text-stone-500">
                            {precio(plato.price)} c/u
                          </p>
                        </div>
                        <p className="font-semibold text-stone-900">
                          {precio(plato.price * linea.cantidad)}
                        </p>
                      </div>

                      <div className="mt-2 flex items-center gap-3">
                        <button
                          type="button"
                          aria-label={`Quitar uno de ${plato.name}`}
                          onClick={() => cambiarCantidad(plato.id, -1)}
                          className="flex h-8 w-8 items-center justify-center rounded-full border border-stone-300 text-lg font-bold text-stone-700"
                        >
                          −
                        </button>
                        <span className="w-4 text-center font-semibold">
                          {linea.cantidad}
                        </span>
                        <button
                          type="button"
                          aria-label={`Agregar otro ${plato.name}`}
                          onClick={() => cambiarCantidad(plato.id, 1)}
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-orange-600 text-lg font-bold text-white"
                        >
                          +
                        </button>
                      </div>

                      <input
                        value={linea.nota}
                        onChange={(e) => cambiarNota(plato.id, e.target.value)}
                        maxLength={120}
                        placeholder="Nota para cocina (ej: sin cebolla)"
                        className="mt-3 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none focus:border-orange-500"
                      />
                    </li>
                  );
                })}
              </ul>
            )}

            {carrito.length > 0 && (
              <>
                <textarea
                  value={notaGeneral}
                  onChange={(e) => setNotaGeneral(e.target.value)}
                  maxLength={300}
                  rows={2}
                  placeholder="Comentario general para cocina (opcional)"
                  className="mt-4 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none focus:border-orange-500"
                />

                <div className="mt-4 flex items-center justify-between text-lg font-bold text-stone-900">
                  <span>Total</span>
                  <span>{precio(total)}</span>
                </div>

                {error && (
                  <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                    {error}
                  </p>
                )}

                <button
                  type="button"
                  onClick={enviar}
                  disabled={pendiente}
                  className="mt-4 w-full rounded-2xl bg-orange-600 px-5 py-4 font-semibold text-white hover:bg-orange-700 disabled:opacity-60"
                >
                  {pendiente ? "Enviando…" : "Enviar pedido a cocina"}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
