import Link from "next/link";
import { FormLogin } from "./form-login";

export default function LoginPage() {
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
          Ingresa a tu panel
        </h1>
        <div className="mt-6">
          <FormLogin />
        </div>
        <p className="mt-6 text-center text-sm text-stone-600">
          ¿Aún no tienes cuenta?{" "}
          <Link href="/registro" className="font-semibold text-orange-600">
            Pruébalo gratis
          </Link>
        </p>
      </div>
    </main>
  );
}
