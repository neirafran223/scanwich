import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cerrarSesion } from "@/app/acciones/auth";
import { NavLink } from "@/components/nav-link";
import { createClient } from "@/lib/supabase/server";

const ROLES: Record<string, string> = {
  owner: "Dueño",
  kitchen: "Cocina",
  waiter: "Mesero",
};

const MENU = [
  {
    href: "/panel/pedidos",
    texto: "Pedidos en vivo",
    roles: ["owner", "kitchen", "waiter"],
  },
  { href: "/panel/carta", texto: "Carta", roles: ["owner"] },
  { href: "/panel/mesas", texto: "Mesas y QR", roles: ["owner"] },
  { href: "/panel/usuarios", texto: "Usuarios", roles: ["owner"] },
];

export async function PanelShell({ children }: { children: React.ReactNode }) {
  // Le dice a Next.js que esto se calcula en cada visita, no al compilar.
  await connection();

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  // 1. El perfil del usuario (nombre, rol y a qué restaurante pertenece)
  const { data: perfil } = await supabase
    .from("profiles")
    .select("name, role, restaurant_id")
    .eq("id", user.id)
    .single();

  // 2. El restaurante de ese perfil
  const { data: restaurante } = perfil
    ? await supabase
        .from("restaurants")
        .select("name")
        .eq("id", perfil.restaurant_id)
        .single()
    : { data: null };

  const rol: string = perfil?.role ?? "";
  const esDueno = rol === "owner";

  return (
    <div className="flex min-h-screen bg-stone-100 text-stone-900">
      <aside className="flex w-64 flex-col bg-stone-900 p-6 text-stone-200 print:hidden">
        <p className="text-xl font-extrabold text-white">
          Scan<span className="text-orange-500">wich</span>
        </p>
        <p className="mt-1 text-sm text-stone-400">
          {restaurante?.name ?? "Sin restaurante"}
        </p>

        <nav className="mt-8 space-y-1 text-sm">
          {MENU.filter((item) => item.roles.includes(rol)).map((item) => (
            <NavLink key={item.href} href={item.href}>
              {item.texto}
            </NavLink>
          ))}

          {esDueno && (
            <span className="block cursor-not-allowed rounded-lg px-3 py-2 text-stone-500">
              Reportes <span className="text-xs">(pronto)</span>
            </span>
          )}
        </nav>

        <div className="mt-auto border-t border-stone-700 pt-4 text-sm">
          <p className="font-medium text-white">{perfil?.name}</p>
          <p className="text-stone-400">{ROLES[rol] ?? rol}</p>
          <form action={cerrarSesion} className="mt-3">
            <button
              type="submit"
              className="text-orange-400 hover:text-orange-300"
            >
              Cerrar sesión
            </button>
          </form>
        </div>
      </aside>

      <main className="flex-1 p-8 print:p-0">{children}</main>
    </div>
  );
}
