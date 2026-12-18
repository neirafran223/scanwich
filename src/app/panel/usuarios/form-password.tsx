"use client";

import { useActionState } from "react";
import { restablecerPassword, type EstadoEquipo } from "@/app/acciones/equipo";

const inicial: EstadoEquipo = {};

export function FormPassword({ usuarioId }: { usuarioId: string }) {
  const [estado, accion, pendiente] = useActionState(
    restablecerPassword,
    inicial,
  );

  return (
    <form action={accion} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="id" value={usuarioId} />
      <input
        name="password"
        type="text"
        required
        minLength={8}
        autoComplete="off"
        placeholder="Nueva contraseña"
        className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm outline-none focus:border-orange-500"
      />
      <button
        type="submit"
        disabled={pendiente}
        className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-60"
      >
        {pendiente ? "Guardando…" : "Cambiar"}
      </button>

      {estado.error && (
        <span className="w-full text-xs text-red-700">{estado.error}</span>
      )}
      {estado.ok && (
        <span className="w-full text-xs text-green-700">
          Contraseña cambiada.
        </span>
      )}
    </form>
  );
}
