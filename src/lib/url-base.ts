import { headers } from "next/headers";

// Devuelve la dirección base del sitio, por ejemplo https://scanwich.cl.
// Si defines NEXT_PUBLIC_SITE_URL se usa esa; si no, la del navegador actual.
export async function urlBase(): Promise<string> {
  const fija = process.env.NEXT_PUBLIC_SITE_URL;
  if (fija) return fija.replace(/\/$/, "");

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const protocolo =
    h.get("x-forwarded-proto") ??
    (host.startsWith("localhost") ? "http" : "https");

  return `${protocolo}://${host}`;
}
