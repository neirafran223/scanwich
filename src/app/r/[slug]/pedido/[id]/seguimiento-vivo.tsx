"use client";

import { useEffect, useState } from "react";
import { consultarPedido, crearLlamado } from "@/app/acciones/seguimiento";

type Props = {
  slug: string;
  pedidoId: string;
  estadoInicial: string;
};

const PASOS = [
  { estado: "received", titulo: "Recibido" },
  { estado: "preparing", titulo: "En preparación" },
  { estado: "ready", titulo: "Listo para servir" },
  { estado: "delivered", titulo: "Entregado" },
] as const;

const INFO: Record<string, { titulo: string; detalle: string; color: string }> =
  {
    received: {
      titulo: "Pedido recibido",
      detalle: "La cocina ya tiene tu pedido.",
      color: "bg-amber-100 text-amber-900",
    },
    preparing: {
      titulo: "Preparando tu pedido",
      detalle: "Estamos cocinando.",
      color: "bg-blue-100 text-blue-900",
    },
    ready: {
      titulo: "¡Tu pedido está listo!",
      detalle: "Va camino a tu mesa.",
      color: "bg-green-100 text-green-900",
    },
    delivered: {
      titulo: "Entregado",
      detalle: "¡Buen provecho!",
      color: "bg-stone-200 text-stone-800",
    },
    cancelled: {
      titulo: "Pedido cancelado",
      detalle: "Habla con el personal si tienes dudas.",
      color: "bg-red-100 text-red-900",
    },
  };

type Mensaje = { texto: string; error: boolean };

export function SeguimientoVivo({ slug, pedidoId, estadoInicial }: Props) {
  const [estado, setEstado] = useState(estadoInicial);
  const [mensajes, setMensajes] = useState<Record<string, Mensaje | undefined>>(
    {},
  );
  const [enviando, setEnviando] = useState<string | null>(null);

  // Consulta el estado cada 5 segundos mientras el pedido siga activo
  useEffect(() => {
    if (estado === "delivered" || estado === "cancelled") return;

    let activo = true;

    async function consultar() {
      if (document.visibilityState !== "visible") return;
      const resultado = await consultarPedido(slug, pedidoId);
      if (activo && resultado.status) setEstado(resultado.status);
    }

    const intervalo = setInterval(consultar, 5000);
    document.addEventListener("visibilitychange", consultar);

    return () => {
      activo = false;
      clearInterval(intervalo);
      document.removeEventListener("visibilitychange", consultar);
    };
  }, [estado, slug, pedidoId]);

  // Vibra el teléfono cuando el pedido está listo
  useEffect(() => {
    if (estado === "ready") navigator.vibrate?.([200, 100, 200]);
  }, [estado]);

  async function avisar(tipo: "waiter" | "bill") {
    setEnviando(tipo);
    const resultado = await crearLlamado(slug, pedidoId, tipo);
    setEnviando(null);

    if (resultado.error) {
      setMensajes((actual) => ({
        ...actual,
        [tipo]: { texto: resultado.error ?? "Error", error: true },
      }));
      return;
    }

    setMensajes((actual) => ({
      ...actual,
      [tipo]: {
        texto:
          tipo === "waiter"
            ? "Avisamos al mesero. Ya viene."
            : "Avisamos que quieres la cuenta. Ya viene.",
        error: false,
      },
    }));

    // Pasado un momento se puede volver a avisar
    setTimeout(() => {
      setMensajes((actual) => ({ ...actual, [tipo]: undefined }));
    }, 90000);
  }

  const info = INFO[estado] ?? INFO.received;
  const indiceActual = PASOS.findIndex((paso) => paso.estado === estado);

  return (
    <div className="mt-6 space-y-4">
      <div className={`rounded-2xl p-5 ${info.color}`}>
        <p className="text-lg font-bold">{info.titulo}</p>
        <p className="text-sm">{info.detalle}</p>

        {estado !== "cancelled" && (
          <ol className="mt-4 space-y-3">
            {PASOS.map((paso, indice) => {
              const hecho = indice < indiceActual;
              const actual = indice === indiceActual;

              return (
                <li key={paso.estado} className="flex items-center gap-3">
                  <span
                    className={`h-3.5 w-3.5 rounded-full ${
                      hecho
                        ? "bg-green-600"
                        : actual
                          ? "bg-orange-600 ring-4 ring-orange-200"
                          : "bg-stone-300"
                    }`}
                  />
                  <span
                    className={`text-sm ${
                      actual
                        ? "font-bold"
                        : hecho
                          ? "font-medium"
                          : "text-stone-500"
                    }`}
                  >
                    {paso.titulo}
                  </span>
                </li>
              );
            })}
          </ol>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        {(
          [
            { tipo: "waiter", texto: "Llamar al mesero" },
            { tipo: "bill", texto: "Pedir la cuenta" },
          ] as const
        ).map(({ tipo, texto }) => {
          const mensaje = mensajes[tipo];
          const bloqueado =
            enviando === tipo || (mensaje !== undefined && !mensaje.error);

          return (
            <div key={tipo}>
              <button
                type="button"
                disabled={bloqueado}
                onClick={() => avisar(tipo)}
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-3 text-sm font-semibold text-stone-800 hover:bg-stone-50 disabled:opacity-60"
              >
                {enviando === tipo ? "Avisando…" : texto}
              </button>
              {mensaje && (
                <p
                  className={`mt-2 text-xs ${
                    mensaje.error ? "text-red-700" : "text-green-700"
                  }`}
                >
                  {mensaje.texto}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
