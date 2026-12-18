"use client";

import { useActionState } from "react";
import { crearUsuario, type EstadoEquipo } from "@/app/acciones/equipo";
import { Campo } from "@/components/campo";

const inicial: EstadoEquipo = {};

export function FormUsuario() {
  const [estado, accion, pendiente] = useActionState(crearUsuario, inicial);

  return (
    <form action={accion} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo etiqueta="Nombre" name="nombre" placeholder="Ej: María Soto" />
        <Campo
          etiqueta="Correo electrónico"
          name="email"
          type="email"
          placeholder="maria@ejemplo.cl"
        />
        <Campo
          etiqueta="Contraseña inicial"
          name="password"
          type="text"
          placeholder="Mínimo 8 caracteres"
          autoComplete="off"
        />

        <label className="block">
          <span className="mb-1 block text-sm font-medium text-stone-700">
            Rol
          </span>
          <select
            name="rol"
            defaultValue="kitchen"
            className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-stone-900 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-200"
          >
            <option value="kitchen">Cocina</option>
            <option value="waiter">Mesero</option>
          </select>
        </label>
      </div>

      {estado.error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {estado.error}
        </p>
      )}
      {estado.ok && (
        <p className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">
          Usuario creado. Entrégale su correo y contraseña para que ingrese.
        </p>
      )}

      <button
        type="submit"
        disabled={pendiente}
        className="rounded-lg bg-orange-600 px-4 py-2 font-semibold text-white hover:bg-orange-700 disabled:opacity-60"
      >
        {pendiente ? "Creando…" : "Crear usuario"}
      </button>
    </form>
  );
}
