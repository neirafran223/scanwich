import Link from "next/link";
import { FormRegistro } from "./form-registro";

export default function RegistroPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-orange-50 px-6 py-12">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-sm ring-1 ring-stone-200">
        <Link
          href="/"
          className="text-2xl font-extrabold tracking-tight text-stone-900"
        >
          Scan<span className="text-orange-600">wich</span>
        </Link>
        <h1 className="mt-6 text-2xl font-bold text-stone-900">
          Crea tu cuenta
        </h1>
        <p className="mt-1 text-sm text-stone-600">
          Prueba gratis por 14 días. Sin tarjeta de crédito.
        </p>
        <div className="mt-6">
          <FormRegistro />
        </div>
        <p className="mt-6 text-center text-sm text-stone-600">
          ¿Ya tienes cuenta?{" "}
          <Link href="/login" className="font-semibold text-orange-600">
            Ingresar
          </Link>
        </p>
      </div>
    </main>
  );
}
