import Link from "next/link";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-orange-50 px-6 text-center">
      <h1 className="text-5xl font-extrabold tracking-tight text-stone-900">
        Scan<span className="text-orange-600">wich</span>
      </h1>
      <p className="mt-4 max-w-md text-lg text-stone-600">
        Tus clientes piden desde la mesa. Tu cocina lo recibe al instante.
      </p>
      <div className="mt-8 flex gap-3">
        <Link
          href="/registro"
          className="rounded-lg bg-orange-600 px-5 py-3 font-semibold text-white hover:bg-orange-700"
        >
          Probar 14 días gratis
        </Link>
        <Link
          href="/login"
          className="rounded-lg border border-stone-300 bg-white px-5 py-3 font-semibold text-stone-800 hover:bg-stone-50"
        >
          Ingresar
        </Link>
      </div>
    </main>
  );
}
