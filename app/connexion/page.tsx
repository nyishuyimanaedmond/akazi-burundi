"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "../../utils/supabase/client";

export default function ConnexionPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const router = useRouter();
  const supabase = createClient();

  async function handleConnexion(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");
    setLoading(true);

    const { data: authData, error: authError } =
      await supabase.auth.signInWithPassword({
        email,
        password,
      });

    if (authError || !authData.user) {
      setLoading(false);
      setMessage("Erreur : " + (authError?.message ?? "Identifiants invalides."));
      return;
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", authData.user.id)
      .maybeSingle();

    setLoading(false);

    if (profileError) {
      setMessage("Erreur profil : " + profileError.message);
      return;
    }

    if (!profile) {
      setMessage(
        "Erreur profil : Aucune ligne trouvée dans profiles pour cet utilisateur."
      );
      return;
    }

    if (profile.role === "recruteur") {
      router.push("/dashboard/recruteur");
    } else {
      router.push("/dashboard/candidat");
    }
    router.refresh();
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-100 px-4 py-10">
      <div className="w-full max-w-lg rounded-2xl bg-white p-8 shadow-lg">
        <h1 className="mb-2 text-center text-3xl font-bold text-blue-700">
          AKAZI BURUNDI
        </h1>

        <p className="mb-8 text-center text-gray-600">
          Connectez-vous à votre espace candidat ou recruteur.
        </p>

        <form onSubmit={handleConnexion} className="space-y-4">
          <div>
            <label className="mb-1 block font-medium text-gray-700">
              Adresse e-mail
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="exemple@email.com"
              className="w-full rounded-lg border p-3 text-gray-900"
            />
          </div>

          <div>
            <label className="mb-1 block font-medium text-gray-700">
              Mot de passe
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Votre mot de passe"
              className="w-full rounded-lg border p-3 text-gray-900"
            />
          </div>

          {message && (
            <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-blue-700 p-3 font-bold text-white hover:bg-blue-800 disabled:opacity-50"
          >
            {loading ? "Connexion en cours..." : "Se connecter"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-gray-600">
          Pas encore de compte ?{" "}
          <Link href="/inscription" className="font-semibold text-blue-700">
            Créer un compte
          </Link>
        </p>
      </div>
    </main>
  );
}