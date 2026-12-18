import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { BotonImprimir } from "@/components/boton-imprimir";
import { obtenerContexto } from "@/lib/contexto";
import { generarQr } from "@/lib/qr";
import { urlBase } from "@/lib/url-base";
import type { Mesa } from "@/types/equipo";

async function ContenidoImprimir() {
  await connection();
  const { supabase, perfil } = await obtenerContexto();

  if (perfil.role !== "owner") {
    return (
      <p className="text-stone-600">
        Solo el dueño del restaurante puede imprimir los QR.
      </p>
    );
  }

  const [{ data: restaurante }, { data: mesasData }, base] = await Promise.all([
    supabase.from("restaurants").select("name, slug").limit(1).maybeSingle(),
    supabase
      .from("tables")
      .select("id, number, label, qr_token")
      .order("number"),
    urlBase(),
  ]);

  const mesas = (mesasData ?? []) as Mesa[];

  const tarjetas = await Promise.all(
    mesas.map(async (mesa) => ({
      mesa,
      qr: await generarQr(
        `${base}/r/${restaurante?.slug}/mesa/${mesa.qr_token}`,
      ),
    })),
  );

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <Link
            href="/panel/mesas"
            className="text-sm font-semibold text-orange-700"
          >
            ← Volver a mesas
          </Link>
          <h1 className="mt-1 text-2xl font-bold">Imprimir códigos QR</h1>
          <p className="text-sm text-stone-600">
            Usa &quot;Imprimir&quot; y elige papel tamaño carta o A4. Recorta
            por las líneas punteadas.
          </p>
        </div>
        <BotonImprimir />
      </div>

      {tarjetas.length === 0 && (
        <p className="text-stone-500">Aún no tienes mesas para imprimir.</p>
      )}

      <div className="grid grid-cols-2 gap-4 print:gap-3">
        {tarjetas.map(({ mesa, qr }) => (
          <div
            key={mesa.id}
            className="flex break-inside-avoid flex-col items-center rounded-2xl border-2 border-dashed border-stone-400 bg-white p-6 text-center"
          >
            <p className="text-lg font-extrabold text-stone-900">
              {restaurante?.name}
            </p>
            <p className="mt-1 text-sm text-stone-600">
              Escanea y pide desde tu mesa
            </p>

            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr} alt="" className="my-3 h-48 w-48" />

            <p className="text-2xl font-extrabold text-stone-900">
              {mesa.label ?? `Mesa ${mesa.number}`}
            </p>
            <p className="mt-2 text-xs text-stone-400">
              Pedidos con Scan<span className="text-orange-600">wich</span>
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ImprimirPage() {
  return (
    <Suspense fallback={<p className="text-stone-500">Preparando los QR…</p>}>
      <ContenidoImprimir />
    </Suspense>
  );
}
