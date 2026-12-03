"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "../../utils/supabase/client";

const ADMIN_EMAIL = "nyishuyimanaedmond3@gmail.com";

export default function ConnexionPage() {
  const router = useRouter();
  const supabase = createClient();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  async function handleLogin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg("");

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    setSubmitting(false);

    if (error) {
      setErrorMsg("Erreur de connexion : " + error.message);
      return;
    }

    const signedEmail = data?.user?.email?.toLowerCase() ?? "";
    if (signedEmail === ADMIN_EMAIL.toLowerCase()) {
      router.push("/dashboard/admin");
    } else {
      router.push("/offres");
    }
    router.refresh();
  }

  return (
    <main className="mx-auto max-w-md px-4 py-10">
      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8 space-y-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
            AKAZI BURUNDI • CONNEXION
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-gray-900">
            Se connecter
          </h1>
          <p className="mt-1 text-sm text-gray-600">
            Accédez à votre compte pour consulter les offres d&apos;emploi et
            déposer votre candidature.
          </p>
        </div>

        {errorMsg && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs font-medium text-red-900">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-700">
              Adresse e-mail
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="exemple@email.com"
              className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-700">
              Mot de passe
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Votre mot de passe"
              className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-800 disabled:opacity-50"
          >
            {submitting ? "Connexion en cours..." : "Se connecter"}
          </button>
        </form>

        <div className="border-t pt-4 space-y-3 text-center">
          <p className="text-xs text-gray-600">
            Vous n&apos;avez pas encore de compte ?
          </p>
          <div className="flex justify-center">
            <Link
              href="/inscription"
              className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              Créer un compte
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}