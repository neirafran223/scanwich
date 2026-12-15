export const BUCKET_FOTOS = "dish-photos";

// Dirección pública de una foto guardada en el bucket.
export function urlPublicaFoto(ruta: string): string {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${BUCKET_FOTOS}/${ruta}`;
}

// Saca la ruta dentro del bucket a partir de la dirección pública.
export function rutaDesdeUrl(url: string | null): string | null {
  if (!url) return null;
  const marca = `/${BUCKET_FOTOS}/`;
  const posicion = url.indexOf(marca);
  return posicion === -1 ? null : url.slice(posicion + marca.length);
}
