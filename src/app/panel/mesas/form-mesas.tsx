"use client";

import { useActionState } from "react";
import { crearMesas, type EstadoMesas } from "@/app/acciones/mesas";

const inicial: EstadoMesas = {};

export function FormMesas() {
  const [estado, accion, pendiente] = useActionState(crearMesas, inicial);

  return (
    <form action={accion} className="flex flex-wrap items-end gap-3">
      <label className="block">
        <span className="mb-1 block text-sm font-medium text-stone-700">
          ¿Cuántas mesas quieres agregar?
        </span>
        <input
          name="cantidad"
          type="number"
          min={1}
          max={30}
          defaultValue={1}
          required
          className="w-32 rounded-lg border border-stone-300 bg-white px-3 py-2 text-stone-900 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-200"
        />
      </label>

      <button
        type="submit"
        disabled={pendiente}
        className="rounded-lg bg-orange-600 px-4 py-2 font-semibold text-white hover:bg-orange-700 disabled:opacity-60"
      >
        {pendiente ? "Creando…" : "Agregar mesas"}
      </button>

      {estado.error && (
        <p className="w-full text-sm text-red-700">{estado.error}</p>
      )}
    </form>
  );
}
