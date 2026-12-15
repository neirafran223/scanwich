"use client";

import { useActionState } from "react";
import { crearCategoria, type EstadoCarta } from "@/app/acciones/carta";

const inicial: EstadoCarta = {};

export function FormCategoria() {
  const [estado, accion, pendiente] = useActionState(crearCategoria, inicial);

  return (
    <form action={accion} className="flex flex-wrap items-start gap-3">
      <div className="min-w-60 flex-1">
        <input
          name="nombre"
          required
          maxLength={60}
          placeholder="Nueva categoría (ej: Entradas, Fondos, Bebidas)"
          className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-stone-900 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-200"
        />
        {estado.error && (
          <p className="mt-2 text-sm text-red-700">{estado.error}</p>
        )}
      </div>
      <button
        type="submit"
        disabled={pendiente}
        className="rounded-lg bg-orange-600 px-4 py-2 font-semibold text-white hover:bg-orange-700 disabled:opacity-60"
      >
        {pendiente ? "Creando…" : "Agregar categoría"}
      </button>
    </form>
  );
}
