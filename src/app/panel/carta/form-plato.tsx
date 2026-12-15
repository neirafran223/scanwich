"use client";

import { useActionState } from "react";
import {
  actualizarPlato,
  crearPlato,
  type EstadoCarta,
} from "@/app/acciones/carta";
import { Campo } from "@/components/campo";
import { ALERGENOS } from "@/lib/alergenos";
import type { Plato } from "@/types/carta";

const inicial: EstadoCarta = {};

type Props = {
  categoriaId: string;
  plato?: Plato;
};

export function FormPlato({ categoriaId, plato }: Props) {
  const accionServidor = plato ? actualizarPlato : crearPlato;
  const [estado, accion, pendiente] = useActionState(accionServidor, inicial);

  return (
    <form action={accion} className="space-y-4">
      {plato ? (
        <input type="hidden" name="id" value={plato.id} />
      ) : (
        <input type="hidden" name="categoria_id" value={categoriaId} />
      )}

      <Campo
        etiqueta="Nombre del plato"
        name="nombre"
        defaultValue={plato?.name}
        placeholder="Ej: Lomo a lo pobre"
      />

      <label className="block">
        <span className="mb-1 block text-sm font-medium text-stone-700">
          Descripción (opcional)
        </span>
        <textarea
          name="descripcion"
          rows={2}
          maxLength={300}
          defaultValue={plato?.description ?? ""}
          placeholder="Ej: Lomo, papas fritas, cebolla y huevo"
          className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-stone-900 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-200"
        />
      </label>

      <Campo
        etiqueta="Precio (en pesos)"
        name="precio"
        type="number"
        min={0}
        defaultValue={plato?.price}
        placeholder="12990"
      />

      <fieldset>
        <legend className="mb-2 text-sm font-medium text-stone-700">
          Alérgenos que contiene
        </legend>
        <div className="flex flex-wrap gap-2">
          {ALERGENOS.map((alergeno) => (
            <label
              key={alergeno}
              className="flex cursor-pointer items-center gap-2 rounded-full border border-stone-300 bg-white px-3 py-1 text-sm text-stone-700 has-checked:border-amber-500 has-checked:bg-amber-50 has-checked:text-amber-800"
            >
              <input
                type="checkbox"
                name="alergenos"
                value={alergeno}
                defaultChecked={plato?.allergens.includes(alergeno)}
                className="accent-amber-600"
              />
              {alergeno}
            </label>
          ))}
        </div>
      </fieldset>

      {estado.error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {estado.error}
        </p>
      )}
      {estado.ok && plato && (
        <p className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">
          Cambios guardados.
        </p>
      )}

      <button
        type="submit"
        disabled={pendiente}
        className="rounded-lg bg-orange-600 px-4 py-2 font-semibold text-white hover:bg-orange-700 disabled:opacity-60"
      >
        {pendiente ? "Guardando…" : plato ? "Guardar cambios" : "Agregar plato"}
      </button>
    </form>
  );
}
