"use client";

import { useActionState } from "react";
import { registrar, type EstadoForm } from "@/app/acciones/auth";
import { Campo } from "@/components/campo";

const inicial: EstadoForm = {};

export function FormRegistro() {
  const [estado, accion, pendiente] = useActionState(registrar, inicial);

  return (
    <form action={accion} className="space-y-4">
      <Campo
        etiqueta="Nombre del restaurante"
        name="restaurante"
        placeholder="Ej: La Picá de Don Pepe"
      />
      <Campo
        etiqueta="Comuna (opcional)"
        name="comuna"
        placeholder="Viña del Mar"
        required={false}
      />
      <Campo etiqueta="Tu nombre" name="nombre" autoComplete="name" />
      <Campo
        etiqueta="Correo electrónico"
        name="email"
        type="email"
        autoComplete="email"
      />
      <Campo
        etiqueta="Contraseña"
        name="password"
        type="password"
        placeholder="Mínimo 8 caracteres"
        autoComplete="new-password"
      />

      {estado.error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {estado.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pendiente}
        className="w-full rounded-lg bg-orange-600 px-4 py-3 font-semibold text-white hover:bg-orange-700 disabled:opacity-60"
      >
        {pendiente ? "Creando cuenta…" : "Crear cuenta"}
      </button>
    </form>
  );
}
