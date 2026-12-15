"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  const activo = usePathname().startsWith(href);

  return (
    <Link
      href={href}
      className={
        activo
          ? "block rounded-lg bg-orange-600 px-3 py-2 font-semibold text-white"
          : "block rounded-lg px-3 py-2 text-stone-300 hover:bg-stone-800"
      }
    >
      {children}
    </Link>
  );
}
