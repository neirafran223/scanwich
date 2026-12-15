import { Suspense } from "react";
import { PanelShell } from "./panel-shell";

export default function PanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<p className="p-8 text-stone-600">Cargando…</p>}>
      <PanelShell>{children}</PanelShell>
    </Suspense>
  );
}
