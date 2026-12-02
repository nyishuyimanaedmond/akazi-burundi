
"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { createClient } from "../../utils/supabase/client";

export default function InscriptionPage() {
  const [nom, setNom] = useState("");
  const [email, setEmail] = useState("");
  const [telephone, setTelephone] = useState("");
  const [ville, setVille] = useState("");
  const [role, setRole] = useState("candidat");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const supabase = createClient();

  async function handleInscription(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");

    if (password !== confirmation) {
      setMessage("Les mots de passe ne correspondent pas.");
      return;
    }

    if (password.length < 6) {
      setMessage("Le mot de passe doit contenir au moins 6 caractères.");
      return;
    }

    setLoading(true);

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          nom_complet: nom,
          telephone,
          ville,
          role,
        },
      },
    });

    setLoading(false);

    if (error) {
      setMessage("Erreur : " + error.message);
      return;
    }

    setMessage(
      "Inscription réussie ! Vérifiez votre adresse e-mail pour confirmer votre compte si nécessaire."
    );

    setNom("");
    setEmail("");
    setTelephone("");
    setVille("");
    setPassword("");
    setConfirmation("");
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-100 px-4 py-10">
      <div className="w-full max-w-lg rounded-2xl bg-white p-8 shadow-lg">

        <h1 className="mb-2 text-center text-3xl font-bold text-blue-700">
          AKAZI BURUNDI
        </h1>

        <p className="mb-8 text-center text-gray-600">
          Créez votre compte pour trouver un emploi ou recruter.
        </p>

        <form onSubmit={handleInscription} className="space-y-4">

          <div>
            <label className="mb-1 block font-medium text-gray-700">
              Nom complet
            </label>
            <input
              type="text"
              required
              value={nom}
              onChange={(e) => setNom(e.target.value)}
              placeholder="Votre nom complet"
              className="w-full rounded-lg border p-3 text-gray-900"
            />
          </div>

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
              Téléphone
            </label>
            <input
              type="tel"
              required
              value={telephone}
              onChange={(e) => setTelephone(e.target.value)}
              placeholder="+257 ..."
              className="w-full rounded-lg border p-3 text-gray-900"
            />
          </div>

          <div>
            <label className="mb-1 block font-medium text-gray-700">
              Ville
            </label>
            <input
              type="text"
              required
              value={ville}
              onChange={(e) => setVille(e.target.value)}
              placeholder="Exemple : Bujumbura"
              className="w-full rounded-lg border p-3 text-gray-900"
            />
          </div>

          <div>
            <label className="mb-1 block font-medium text-gray-700">
              Type de compte
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full rounded-lg border bg-white p-3 text-gray-900"
            >
              <option value="candidat">Je cherche un emploi</option>
              <option value="recruteur">Je suis recruteur</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block font-medium text-gray-700">
              Mot de passe
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 caractères"
              className="w-full rounded-lg border p-3 text-gray-900"
            />
          </div>

          <div>
            <label className="mb-1 block font-medium text-gray-700">
              Confirmer le mot de passe
            </label>
            <input
              type="password"
              required
              value={confirmation}
              onChange={(e) => setConfirmation(e.target.value)}
              placeholder="Confirmez votre mot de passe"
              className="w-full rounded-lg border p-3 text-gray-900"
            />
          </div>

          {message && (
            <p className="rounded-lg bg-blue-50 p-3 text-sm text-blue-800">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-blue-700 p-3 font-bold text-white hover:bg-blue-800 disabled:opacity-50"
          >
            {loading ? "Inscription en cours..." : "Créer mon compte"}
          </button>

        </form>

        <p className="mt-6 text-center text-sm text-gray-600">
          Vous avez déjà un compte ?{" "}
          <Link
            href="/connexion"
            className="font-semibold text-blue-700"
          >
            Se connecter
          </Link>
        </p>

      </div>
    </main>
  );
}
