"use client";

import {
  startTransition,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { atenderLlamado, cambiarEstadoPedido } from "@/app/acciones/cocina";
import { createClient } from "@/lib/supabase/client";
import type { Llamado, PedidoCocina } from "@/types/pedidos";

type Props = {
  restaurantId: string;
  nombresMesas: Record<string, string>;
  inicial: PedidoCocina[];
  llamadosInicial: Llamado[];
};

const COLUMNAS = [
  {
    estado: "received",
    titulo: "Recibidos",
    punto: "bg-amber-400",
    boton: "Empezar",
    siguiente: "preparing",
    colorBoton: "bg-amber-400 hover:bg-amber-300",
  },
  {
    estado: "preparing",
    titulo: "En preparación",
    punto: "bg-blue-400",
    boton: "Marcar listo",
    siguiente: "ready",
    colorBoton: "bg-blue-400 hover:bg-blue-300",
  },
  {
    estado: "ready",
    titulo: "Listos",
    punto: "bg-green-400",
    boton: "Entregado",
    siguiente: "delivered",
    colorBoton: "bg-green-400 hover:bg-green-300",
  },
] as const;

const MINUTOS_ATRASO = 15;

function minutosDesde(ahora: number | null, creado: string): number | null {
  if (ahora === null) return null;
  return Math.max(0, Math.floor((ahora - new Date(creado).getTime()) / 60000));
}

function textoTiempo(minutos: number | null): string {
  if (minutos === null) return "…";
  return minutos < 1 ? "ahora" : `hace ${minutos} min`;
}

export function TableroCocina({
  restaurantId,
  nombresMesas,
  inicial,
  llamadosInicial,
}: Props) {
  const supabase = useMemo(() => createClient(), []);

  const [pedidos, setPedidos] = useState<PedidoCocina[]>(inicial);
  const [llamados, setLlamados] = useState<Llamado[]>(llamadosInicial);
  const [conectado, setConectado] = useState(false);
  const [sonido, setSonido] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [ahora, setAhora] = useState<number | null>(null);

  const pedidosConocidos = useRef(new Set(inicial.map((p) => p.id)));
  const llamadosConocidos = useRef(new Set(llamadosInicial.map((l) => l.id)));
  const audio = useRef<AudioContext | null>(null);
  const sonidoActivo = useRef(false);
  const temporizadorRefresco = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const temporizadorAviso = useRef<ReturnType<typeof setTimeout> | null>(null);

  const nombreMesa = useCallback(
    (tableId: string | null) =>
      tableId ? (nombresMesas[tableId] ?? "Mesa") : "Sin mesa",
    [nombresMesas],
  );

  // Dos pitidos cortos
  const pitar = useCallback(() => {
    const contexto = audio.current;
    if (!contexto) return;

    [0, 0.25].forEach((retraso) => {
      const oscilador = contexto.createOscillator();
      const volumen = contexto.createGain();
      oscilador.type = "sine";
      oscilador.frequency.value = 880;
      volumen.gain.value = 0.2;
      oscilador.connect(volumen);
      volumen.connect(contexto.destination);
      oscilador.start(contexto.currentTime + retraso);
      oscilador.stop(contexto.currentTime + retraso + 0.18);
    });
  }, []);

  // Vuelve a pedir los pedidos y llamados activos, y detecta los nuevos
  const refrescar = useCallback(async () => {
    const [respuestaPedidos, respuestaLlamados] = await Promise.all([
      supabase
        .from("orders")
        .select(
          "id, number, status, note, created_at, table_id, order_items(id, name, quantity, note)",
        )
        .in("status", ["received", "preparing", "ready"])
        .order("created_at", { ascending: true }),
      supabase
        .from("service_calls")
        .select("id, type, created_at, table_id")
        .eq("status", "open")
        .order("created_at", { ascending: true }),
    ]);

    const avisos: string[] = [];

    if (!respuestaPedidos.error && respuestaPedidos.data) {
      const lista = respuestaPedidos.data as unknown as PedidoCocina[];
      const nuevos = lista.filter(
        (pedido) =>
          !pedidosConocidos.current.has(pedido.id) &&
          pedido.status === "received",
      );
      lista.forEach((pedido) => pedidosConocidos.current.add(pedido.id));
      setPedidos(lista);

      for (const pedido of nuevos) {
        avisos.push(`Nuevo pedido · ${nombreMesa(pedido.table_id)}`);
      }
    }

    if (!respuestaLlamados.error && respuestaLlamados.data) {
      const lista = respuestaLlamados.data as unknown as Llamado[];
      const nuevos = lista.filter(
        (llamado) => !llamadosConocidos.current.has(llamado.id),
      );
      lista.forEach((llamado) => llamadosConocidos.current.add(llamado.id));
      setLlamados(lista);

      for (const llamado of nuevos) {
        avisos.push(
          `${nombreMesa(llamado.table_id)} ${
            llamado.type === "bill" ? "pide la cuenta" : "llama al mesero"
          }`,
        );
      }
    }

    if (avisos.length > 0) {
      const extra = avisos.length > 1 ? ` (+${avisos.length - 1} más)` : "";
      setAviso(`${avisos[0]}${extra}`);

      if (temporizadorAviso.current) clearTimeout(temporizadorAviso.current);
      temporizadorAviso.current = setTimeout(() => setAviso(null), 10000);

      if (sonidoActivo.current) pitar();
    }
  }, [supabase, nombreMesa, pitar]);

  // Espera un momento por si llegan varios cambios juntos
  const programarRefresco = useCallback(() => {
    if (temporizadorRefresco.current)
      clearTimeout(temporizadorRefresco.current);
    temporizadorRefresco.current = setTimeout(refrescar, 300);
  }, [refrescar]);

  // Escucha los cambios de la base de datos en vivo
  useEffect(() => {
    const filtro = `restaurant_id=eq.${restaurantId}`;

    const canal = supabase
      .channel(`cocina-${restaurantId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders", filter: filtro },
        programarRefresco,
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "order_items", filter: filtro },
        programarRefresco,
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "service_calls",
          filter: filtro,
        },
        programarRefresco,
      )
      .subscribe((estado) => {
        setConectado(estado === "SUBSCRIBED");
        // Al (re)conectar, se pide la lista por si se perdió algo.
        if (estado === "SUBSCRIBED") programarRefresco();
      });

    return () => {
      supabase.removeChannel(canal);
      if (temporizadorRefresco.current) {
        clearTimeout(temporizadorRefresco.current);
      }
    };
  }, [supabase, restaurantId, programarRefresco]);

  // Reloj para el "hace X min" (se actualiza cada 30 segundos)
  useEffect(() => {
    const actualizar = () => startTransition(() => setAhora(Date.now()));
    actualizar();
    const id = setInterval(actualizar, 30000);
    return () => clearInterval(id);
  }, []);

  function alternarSonido() {
    if (sonidoActivo.current) {
      sonidoActivo.current = false;
      setSonido(false);
      return;
    }

    // El navegador solo permite sonido después de un clic del usuario.
    const Contexto =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Contexto) return;

    audio.current = audio.current ?? new Contexto();
    void audio.current.resume();
    sonidoActivo.current = true;
    setSonido(true);
    pitar();
  }

  async function mover(pedido: PedidoCocina, nuevoEstado: string) {
    setError(null);
    setOcupado(pedido.id);

    const resultado = await cambiarEstadoPedido(pedido.id, nuevoEstado);
    if (resultado.error) setError(resultado.error);

    await refrescar();
    setOcupado(null);
  }

  async function cancelar(pedido: PedidoCocina) {
    if (!window.confirm(`¿Cancelar el pedido #${pedido.number}?`)) return;
    await mover(pedido, "cancelled");
  }

  async function atender(llamado: Llamado) {
    setError(null);
    setOcupado(llamado.id);

    const resultado = await atenderLlamado(llamado.id);
    if (resultado.error) setError(resultado.error);

    await refrescar();
    setOcupado(null);
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Pedidos en vivo</h1>
          <p className="text-sm text-stone-600">
            Los pedidos y llamados aparecen solos, sin recargar la página.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-sm">
          <span
            className={`flex items-center gap-2 rounded-full px-3 py-1 font-medium ${
              conectado
                ? "bg-green-100 text-green-800"
                : "bg-red-100 text-red-800"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                conectado ? "bg-green-500" : "bg-red-500"
              }`}
            />
            {conectado ? "En vivo" : "Sin conexión"}
          </span>

          <span className="rounded-full bg-stone-200 px-3 py-1 font-medium text-stone-700">
            {pedidos.length} {pedidos.length === 1 ? "activo" : "activos"}
          </span>

          <button
            type="button"
            onClick={alternarSonido}
            className={`rounded-full px-3 py-1 font-semibold ${
              sonido
                ? "bg-orange-600 text-white"
                : "border border-stone-300 bg-white text-stone-700 hover:bg-stone-50"
            }`}
          >
            {sonido ? "Sonido activado" : "Activar sonido"}
          </button>
        </div>
      </div>

      {aviso && (
        <div className="mt-4 flex items-center gap-3 rounded-xl bg-amber-400 px-4 py-3 font-semibold text-stone-900">
          <span className="rounded-md bg-stone-900 px-2 py-0.5 text-xs font-bold text-amber-400">
            NUEVO
          </span>
          {aviso}
        </div>
      )}

      {error && (
        <p className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {llamados.length > 0 && (
        <section className="mt-6 rounded-2xl border border-rose-300 bg-rose-50 p-4">
          <h2 className="font-semibold text-rose-900">
            Llamados de mesas · {llamados.length}
          </h2>

          <ul className="mt-3 space-y-2">
            {llamados.map((llamado) => (
              <li
                key={llamado.id}
                className="flex items-center justify-between gap-3 rounded-lg bg-white px-3 py-2 ring-1 ring-rose-200"
              >
                <div>
                  <p className="font-semibold text-stone-900">
                    {nombreMesa(llamado.table_id)} ·{" "}
                    {llamado.type === "bill"
                      ? "Pide la cuenta"
                      : "Llama al mesero"}
                  </p>
                  <p className="text-xs text-stone-500">
                    {textoTiempo(minutosDesde(ahora, llamado.created_at))}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={ocupado === llamado.id}
                  onClick={() => atender(llamado)}
                  className="rounded-lg bg-rose-600 px-3 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                >
                  {ocupado === llamado.id ? "Guardando…" : "Atendido"}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        {COLUMNAS.map((columna) => {
          const delaColumna = pedidos.filter(
            (pedido) => pedido.status === columna.estado,
          );

          return (
            <section
              key={columna.estado}
              className="rounded-2xl bg-stone-900 p-4"
            >
              <h2 className="flex items-center gap-2 font-semibold text-white">
                <span className={`h-2.5 w-2.5 rounded-full ${columna.punto}`} />
                {columna.titulo}
                <span className="text-sm font-normal text-stone-400">
                  {delaColumna.length}
                </span>
              </h2>

              <ul className="mt-4 space-y-3">
                {delaColumna.length === 0 && (
                  <li className="py-6 text-center text-sm text-stone-500">
                    Sin pedidos
                  </li>
                )}

                {delaColumna.map((pedido) => {
                  const minutos = minutosDesde(ahora, pedido.created_at);
                  const atrasado =
                    columna.estado !== "ready" &&
                    minutos !== null &&
                    minutos >= MINUTOS_ATRASO;

                  return (
                    <li
                      key={pedido.id}
                      className="rounded-xl border border-stone-700 bg-stone-800 p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-lg font-bold text-white">
                          {nombreMesa(pedido.table_id)}
                        </p>
                        <p
                          className={`text-xs ${
                            atrasado
                              ? "font-bold text-red-400"
                              : "text-stone-400"
                          }`}
                        >
                          #{pedido.number} · {textoTiempo(minutos)}
                        </p>
                      </div>

                      <ul className="mt-2 space-y-1 text-stone-100">
                        {(pedido.order_items ?? []).map((item) => (
                          <li key={item.id}>
                            <span className="font-semibold">
                              {item.quantity}x
                            </span>{" "}
                            {item.name}
                            {item.note && (
                              <span className="block text-sm font-medium text-yellow-300">
                                Nota: {item.note}
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>

                      {pedido.note && (
                        <p className="mt-2 text-sm font-medium text-yellow-300">
                          Comentario: {pedido.note}
                        </p>
                      )}

                      <button
                        type="button"
                        disabled={ocupado === pedido.id}
                        onClick={() => mover(pedido, columna.siguiente)}
                        className={`mt-3 w-full rounded-lg px-3 py-3 font-semibold text-stone-900 disabled:opacity-60 ${columna.colorBoton}`}
                      >
                        {ocupado === pedido.id ? "Guardando…" : columna.boton}
                      </button>

                      {columna.estado === "received" && (
                        <button
                          type="button"
                          disabled={ocupado === pedido.id}
                          onClick={() => cancelar(pedido)}
                          className="mt-2 w-full text-center text-xs text-stone-400 hover:text-red-400"
                        >
                          Cancelar pedido
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
