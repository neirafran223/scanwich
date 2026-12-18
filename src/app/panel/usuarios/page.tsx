import { Suspense } from "react";
import { connection } from "next/server";
import { cambiarRol, eliminarUsuario } from "@/app/acciones/equipo";
import { BotonConfirmar } from "@/components/boton-confirmar";
import { obtenerContexto } from "@/lib/contexto";
import type { Miembro } from "@/types/equipo";
import { FormPassword } from "./form-password";
import { FormUsuario } from "./form-usuario";

const ROLES = {
  owner: { nombre: "Dueño", color: "bg-orange-100 text-orange-800" },
  kitchen: { nombre: "Cocina", color: "bg-amber-100 text-amber-800" },
  waiter: { nombre: "Mesero", color: "bg-blue-100 text-blue-800" },
} as const;

async function ContenidoUsuarios() {
  await connection();
  const { supabase, perfil, user } = await obtenerContexto();

  if (perfil.role !== "owner") {
    return (
      <div>
        <h1 className="text-2xl font-bold">Usuarios y roles</h1>
        <p className="mt-2 text-stone-600">
          Solo el dueño del restaurante puede administrar el equipo.
        </p>
      </div>
    );
  }

  const { data } = await supabase
    .from("profiles")
    .select("id, name, role, email, created_at")
    .order("created_at");

  const equipo = (data ?? []) as Miembro[];

  return (
    <div className="max-w-4xl">
      <h1 className="text-2xl font-bold">Usuarios y roles</h1>
      <p className="mt-1 text-stone-600">
        Crea cuentas para tu equipo. Cada rol ve solo lo que necesita.
      </p>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {[
          {
            rol: "owner",
            texto: "Todo: carta, mesas, reportes, usuarios y suscripción.",
          },
          {
            rol: "kitchen",
            texto: "Solo la pantalla de pedidos en vivo, para preparar.",
          },
          {
            rol: "waiter",
            texto: "Solo la pantalla de pedidos y llamados de mesa.",
          },
        ].map((r) => {
          const info = ROLES[r.rol as keyof typeof ROLES];
          return (
            <div
              key={r.rol}
              className="rounded-xl bg-white p-4 ring-1 ring-stone-200"
            >
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${info.color}`}
              >
                {info.nombre}
              </span>
              <p className="mt-2 text-sm text-stone-600">{r.texto}</p>
            </div>
          );
        })}
      </div>

      <div className="mt-6 rounded-xl bg-white p-5 ring-1 ring-stone-200">
        <h2 className="mb-4 font-semibold">Agregar a una persona</h2>
        <FormUsuario />
      </div>

      <ul className="mt-6 space-y-3">
        {equipo.map((miembro) => {
          const info = ROLES[miembro.role] ?? ROLES.waiter;
          const esTu = miembro.id === user.id;
          const editable = miembro.role !== "owner";

          return (
            <li
              key={miembro.id}
              className="rounded-xl bg-white p-4 ring-1 ring-stone-200"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold">
                    {miembro.name}
                    {esTu && (
                      <span className="ml-2 text-sm font-normal text-stone-500">
                        (tú)
                      </span>
                    )}
                  </p>
                  <p className="text-sm text-stone-500">
                    {miembro.email ?? "Sin correo registrado"}
                  </p>
                </div>

                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${info.color}`}
                >
                  {info.nombre}
                </span>
              </div>

              {editable && (
                <div className="mt-4 flex flex-wrap items-start gap-x-6 gap-y-3 border-t border-stone-100 pt-4 text-sm">
                  <form action={cambiarRol} className="flex items-center gap-2">
                    <input type="hidden" name="id" value={miembro.id} />
                    <select
                      name="rol"
                      defaultValue={miembro.role}
                      className="rounded-lg border border-stone-300 bg-white px-2 py-1.5 text-sm"
                    >
                      <option value="kitchen">Cocina</option>
                      <option value="waiter">Mesero</option>
                    </select>
                    <button
                      type="submit"
                      className="rounded-lg border border-stone-300 px-3 py-1.5 font-semibold text-stone-700 hover:bg-stone-50"
                    >
                      Cambiar rol
                    </button>
                  </form>

                  <FormPassword usuarioId={miembro.id} />

                  <form action={eliminarUsuario} className="py-1.5">
                    <input type="hidden" name="id" value={miembro.id} />
                    <BotonConfirmar
                      mensaje={`¿Eliminar a ${miembro.name}? Ya no podrá ingresar al panel.`}
                      className="text-red-600 hover:text-red-700"
                    >
                      Eliminar
                    </BotonConfirmar>
                  </form>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default function UsuariosPage() {
  return (
    <Suspense fallback={<p className="text-stone-500">Cargando equipo…</p>}>
      <ContenidoUsuarios />
    </Suspense>
  );
}
