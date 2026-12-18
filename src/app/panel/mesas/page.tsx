import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { eliminarMesa, regenerarQr, renombrarMesa } from "@/app/acciones/mesas";
import { BotonConfirmar } from "@/components/boton-confirmar";
import { obtenerContexto } from "@/lib/contexto";
import { generarQr } from "@/lib/qr";
import { urlBase } from "@/lib/url-base";
import type { Mesa } from "@/types/equipo";
import { FormMesas } from "./form-mesas";

async function ContenidoMesas() {
  await connection();
  const { supabase, perfil } = await obtenerContexto();

  if (perfil.role !== "owner") {
    return (
      <div>
        <h1 className="text-2xl font-bold">Mesas y códigos QR</h1>
        <p className="mt-2 text-stone-600">
          Solo el dueño del restaurante puede administrar las mesas.
        </p>
      </div>
    );
  }

  const [{ data: restaurante }, { data: mesasData }, base] = await Promise.all([
    supabase.from("restaurants").select("slug").limit(1).maybeSingle(),
    supabase
      .from("tables")
      .select("id, number, label, qr_token")
      .order("number"),
    urlBase(),
  ]);

  const mesas = (mesasData ?? []) as Mesa[];
  const slug = restaurante?.slug as string | undefined;

  const filas = await Promise.all(
    mesas.map(async (mesa) => {
      const url = `${base}/r/${slug}/mesa/${mesa.qr_token}`;
      return { mesa, url, qr: await generarQr(url) };
    }),
  );

  const enLocal = base.includes("localhost");

  return (
    <div className="max-w-4xl">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Mesas y códigos QR</h1>
          <p className="mt-1 text-stone-600">
            Cada mesa tiene su propio QR. Imprímelo y pégalo en la mesa.
          </p>
        </div>

        {mesas.length > 0 && (
          <Link
            href="/panel/mesas/imprimir"
            className="rounded-lg bg-stone-900 px-4 py-2 font-semibold text-white hover:bg-stone-800"
          >
            Imprimir todos los QR
          </Link>
        )}
      </div>

      {enLocal && (
        <p className="mt-4 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Estás trabajando en tu computador (localhost): estos QR solo funcionan
          aquí. Cuando publiques Scanwich, abre esta página desde tu dirección
          real y vuelve a imprimirlos.
        </p>
      )}

      <div className="mt-6 rounded-xl bg-white p-4 ring-1 ring-stone-200">
        <FormMesas />
        <p className="mt-3 text-sm text-stone-500">
          Para una mesa especial, como el mostrador, agrégala y ponle el nombre
          &quot;Para llevar&quot;.
        </p>
      </div>

      {filas.length === 0 && (
        <p className="mt-8 text-stone-500">
          Aún no tienes mesas. Agrega la primera con el formulario de arriba.
        </p>
      )}

      <ul className="mt-6 space-y-3">
        {filas.map(({ mesa, url, qr }) => (
          <li
            key={mesa.id}
            className="flex flex-wrap items-center gap-4 rounded-xl bg-white p-4 ring-1 ring-stone-200"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={qr}
              alt={`QR de la mesa ${mesa.number}`}
              className="h-24 w-24 shrink-0 rounded-lg border border-stone-200"
            />

            <div className="min-w-56 flex-1">
              <p className="text-lg font-bold">
                {mesa.label ?? `Mesa ${mesa.number}`}
              </p>
              <p className="text-sm text-stone-500">
                Mesa número {mesa.number}
              </p>

              <form action={renombrarMesa} className="mt-2 flex gap-2">
                <input type="hidden" name="id" value={mesa.id} />
                <input
                  name="etiqueta"
                  maxLength={40}
                  defaultValue={mesa.label ?? ""}
                  placeholder="Nombre (opcional, ej: Terraza 1)"
                  className="w-full rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm outline-none focus:border-orange-500"
                />
                <button
                  type="submit"
                  className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm font-semibold text-stone-700 hover:bg-stone-50"
                >
                  Guardar
                </button>
              </form>
            </div>

            <div className="flex flex-col items-start gap-2 text-sm">
              <a
                href={url}
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-orange-700 hover:text-orange-800"
              >
                Abrir carta
              </a>

              <form action={regenerarQr}>
                <input type="hidden" name="id" value={mesa.id} />
                <BotonConfirmar
                  mensaje="Se creará un QR nuevo y el QR impreso de esta mesa dejará de funcionar. ¿Continuar?"
                  className="text-stone-600 hover:text-stone-900"
                >
                  Regenerar QR
                </BotonConfirmar>
              </form>

              <form action={eliminarMesa}>
                <input type="hidden" name="id" value={mesa.id} />
                <BotonConfirmar
                  mensaje={`¿Eliminar la mesa ${mesa.number}? Sus pedidos anteriores se conservan.`}
                  className="text-red-600 hover:text-red-700"
                >
                  Eliminar mesa
                </BotonConfirmar>
              </form>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function MesasPage() {
  return (
    <Suspense fallback={<p className="text-stone-500">Cargando mesas…</p>}>
      <ContenidoMesas />
    </Suspense>
  );
}
