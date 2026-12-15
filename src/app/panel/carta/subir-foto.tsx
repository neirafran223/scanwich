"use client";

import { useState } from "react";
import { guardarFotoPlato, quitarFotoPlato } from "@/app/acciones/fotos";
import { BotonConfirmar } from "@/components/boton-confirmar";
import { BUCKET_FOTOS } from "@/lib/fotos";
import { createClient } from "@/lib/supabase/client";

const LADO_MAXIMO = 900;
const PESO_MAXIMO_ORIGINAL = 12 * 1024 * 1024;

// Reduce la foto a 900 px de lado mayor y la convierte a JPEG liviano.
async function reducirImagen(archivo: File): Promise<Blob> {
  const bitmap = await createImageBitmap(archivo);
  const escala = Math.min(
    1,
    LADO_MAXIMO / Math.max(bitmap.width, bitmap.height),
  );
  const ancho = Math.round(bitmap.width * escala);
  const alto = Math.round(bitmap.height * escala);

  const canvas = document.createElement("canvas");
  canvas.width = ancho;
  canvas.height = alto;

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No pudimos procesar la imagen.");

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, ancho, alto);
  ctx.drawImage(bitmap, 0, 0, ancho, alto);
  bitmap.close();

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob
          ? resolve(blob)
          : reject(new Error("No pudimos procesar la imagen.")),
      "image/jpeg",
      0.85,
    );
  });
}

type Props = {
  platoId: string;
  restaurantId: string;
  tieneFoto: boolean;
};

export function SubirFoto({ platoId, restaurantId, tieneFoto }: Props) {
  const [subiendo, setSubiendo] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function alElegir(e: React.ChangeEvent<HTMLInputElement>) {
    const archivo = e.target.files?.[0];
    e.target.value = ""; // permite volver a elegir el mismo archivo
    if (!archivo) return;

    setError(null);

    if (!archivo.type.startsWith("image/")) {
      setError("El archivo debe ser una imagen.");
      return;
    }
    if (archivo.size > PESO_MAXIMO_ORIGINAL) {
      setError("La imagen pesa más de 12 MB.");
      return;
    }

    setSubiendo(true);
    const supabase = createClient();
    const ruta = `${restaurantId}/${platoId}-${Date.now()}.jpg`;

    try {
      const imagen = await reducirImagen(archivo);

      const { error: errorSubida } = await supabase.storage
        .from(BUCKET_FOTOS)
        .upload(ruta, imagen, {
          contentType: "image/jpeg",
          cacheControl: "31536000",
        });

      if (errorSubida) {
        throw new Error("No pudimos subir la foto. Intenta de nuevo.");
      }

      const resultado = await guardarFotoPlato(platoId, ruta);

      if (resultado.error) {
        // Si no se pudo guardar, borra el archivo recién subido.
        await supabase.storage.from(BUCKET_FOTOS).remove([ruta]);
        throw new Error(resultado.error);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No pudimos subir la foto.",
      );
    } finally {
      setSubiendo(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <label
        className={`cursor-pointer rounded-full border border-stone-300 bg-white px-3 py-1 text-xs font-semibold text-stone-700 hover:bg-stone-50 ${
          subiendo ? "pointer-events-none opacity-60" : ""
        }`}
      >
        <input
          type="file"
          accept="image/*"
          onChange={alElegir}
          disabled={subiendo}
          className="hidden"
        />
        {subiendo ? "Subiendo…" : tieneFoto ? "Cambiar foto" : "Subir foto"}
      </label>

      {tieneFoto && !subiendo && (
        <form action={quitarFotoPlato}>
          <input type="hidden" name="id" value={platoId} />
          <BotonConfirmar
            mensaje="¿Quitar la foto de este plato?"
            className="text-xs text-red-600 hover:text-red-700"
          >
            Quitar foto
          </BotonConfirmar>
        </form>
      )}

      {error && <p className="w-full text-xs text-red-700">{error}</p>}
    </div>
  );
}
