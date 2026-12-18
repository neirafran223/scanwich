"use client";

export function BotonImprimir() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="rounded-lg bg-orange-600 px-4 py-2 font-semibold text-white hover:bg-orange-700"
    >
      Imprimir
    </button>
  );
}
