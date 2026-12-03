"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { createClient } from "../../utils/supabase/client";

export default function InscriptionPage() {
  const supabase = createClient();

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("Bujumbura");
  const [competences, setCompetences] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [registered, setRegistered] = useState(false);

  async function handleRegister(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg("");

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: fullName.trim(),
          phone: phone.trim(),
          city: city.trim(),
          competences: competences.trim(),
          role: "candidat",
        },
      },
    });

    if (error) {
      setSubmitting(false);
      setErrorMsg("Erreur lors de l'inscription : " + error.message);
      return;
    }

    if (data?.user?.id) {
      await supabase.from("profiles").upsert({
        id: data.user.id,
        full_name: fullName.trim() || null,
        phone: phone.trim() || null,
        city: city.trim() || null,
        competences: competences.trim() || null,
        role: "candidat",
      });
    }

    setSubmitting(false);
    setRegistered(true);
  }

  return (
    <main className="mx-auto max-w-5xl space-y-8 px-4 py-8">
      {registered ? (
        <section className="rounded-2xl border-2 border-emerald-500 bg-white p-6 shadow-md sm:p-8 space-y-6">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5">
            <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">
              BIENVENUE SUR AKAZI BURUNDI
            </p>
            <h1 className="mt-1 text-2xl font-extrabold text-gray-900 sm:text-3xl">
              Bienvenue{fullName ? `, ${fullName}` : ""} ! Votre inscription
              est réussie.
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-gray-700">
              Nous sommes heureux de vous accueillir sur{" "}
              <span className="font-bold text-blue-900">AKAZI BURUNDI</span>.
              Votre espace candidat est prêt pour explorer des offres
              d&apos;emploi fiables au Burundi, envoyer vos candidatures et
              suivre vos résultats en toute simplicité.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-5 space-y-3">
              <h2 className="text-sm font-extrabold uppercase tracking-wide text-blue-900">
                Services de l&apos;application
              </h2>
              <ul className="space-y-2 text-sm text-gray-700">
                <li>
                  • <span className="font-semibold">Offres d&apos;emploi :</span>{" "}
                  consultation des postes et stages par ville ou type de contrat.
                </li>
                <li>
                  • <span className="font-semibold">Dépôt de candidature :</span>{" "}
                  envoi rapide avec lien de CV/portfolio et lettre de
                  motivation.
                </li>
                <li>
                  • <span className="font-semibold">Espace candidat :</span>{" "}
                  mise à jour de votre profil et suivi de vos candidatures.
                </li>
                <li>
                  • <span className="font-semibold">Résultats officiels :</span>{" "}
                  publication claire de la liste des candidats recrutés sur
                  l&apos;accueil.
                </li>
              </ul>
            </div>

            <div className="rounded-xl border border-gray-200 bg-gray-50 p-5 space-y-3">
              <h2 className="text-sm font-extrabold uppercase tracking-wide text-blue-900">
                Comment fonctionne AKAZI BURUNDI
              </h2>
              <ol className="space-y-2 text-sm text-gray-700">
                <li>
                  <span className="font-bold text-blue-800">1.</span> Créez
                  votre compte et complétez vos compétences.
                </li>
                <li>
                  <span className="font-bold text-blue-800">2.</span>{" "}
                  Recherchez une offre adaptée et cliquez sur{" "}
                  <span className="font-semibold">Postuler ici</span>.
                </li>
                <li>
                  <span className="font-bold text-blue-800">3.</span> Ajoutez
                  votre lien de CV et votre lettre de motivation, puis validez.
                </li>
                <li>
                  <span className="font-bold text-blue-800">4.</span> Suivez
                  votre dossier et consultez la liste officielle des retenus.
                </li>
              </ol>
            </div>
          </div>

          <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-5 space-y-2">
            <h2 className="text-sm font-extrabold uppercase tracking-wide text-blue-900">
              Avantages pour vous
            </h2>
            <p className="text-sm leading-relaxed text-gray-700">
              Gain de temps grâce à une candidature centralisée, visibilité
              claire sur vos démarches, partage facile des offres sur WhatsApp
              et accompagnement direct avec{" "}
              <span className="font-bold text-gray-900">
                Edmond NYISHUYIMANA
              </span>{" "}
              au{" "}
              <span className="font-bold text-blue-800">Tel : 62515736</span>.
            </p>
          </div>

          <div className="flex flex-wrap gap-3 pt-1">
            <Link
              href="/offres"
              className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
            >
              Voir les offres d&apos;emploi
            </Link>
            <Link
              href="/dashboard/candidat"
              className="rounded-lg border border-blue-700 px-5 py-2.5 text-sm font-semibold text-blue-700 hover:bg-blue-50"
            >
              Mon espace candidat
            </Link>
            <Link
              href="/"
              className="rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-100"
            >
              Retour à l&apos;accueil
            </Link>
          </div>
        </section>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm lg:col-span-2">
            <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
              AKAZI BURUNDI • CRÉATION DE COMPTE
            </p>
            <h1 className="mt-1 text-2xl font-extrabold text-gray-900">
              Inscription candidat
            </h1>
            <p className="mt-1 text-sm text-gray-600">
              Créez votre profil pour postuler aux offres d&apos;emploi et
              suivre vos candidatures.
            </p>

            {errorMsg && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm font-medium text-red-900">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleRegister} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-gray-700">
                    Nom complet
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Ex. Jean Claude Ndayishimiye"
                    className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-gray-700">
                    Téléphone
                  </label>
                  <input
                    type="text"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Ex. 62515736"
                    className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-gray-700">
                    Ville
                  </label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Bujumbura"
                    className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-gray-700">
                    Compétences principales
                  </label>
                  <input
                    type="text"
                    value={competences}
                    onChange={(e) => setCompetences(e.target.value)}
                    placeholder="Ex. Développement Web, Comptabilité..."
                    className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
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
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 caractères"
                    className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-blue-700 px-6 py-2.5 text-sm font-bold text-white hover:bg-blue-800 disabled:opacity-50"
                >
                  {submitting ? "Inscription en cours..." : "Créer mon compte"}
                </button>

                <p className="text-xs text-gray-600">
                  Déjà inscrit ?{" "}
                  <Link
                    href="/connexion"
                    className="font-semibold text-blue-700 hover:underline"
                  >
                    Se connecter
                  </Link>
                </p>
              </div>
            </form>
          </section>

          <aside className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm space-y-4">
            <h2 className="text-base font-extrabold text-gray-900">
              Pourquoi rejoindre AKAZI BURUNDI ?
            </h2>
            <p className="text-xs leading-relaxed text-gray-600">
              Accédez aux offres d&apos;emploi, déposez votre candidature avec
              votre CV et votre lettre de motivation, et suivez les résultats
              officiels en toute clarté.
            </p>
            <div className="space-y-2 border-t pt-3 text-xs text-gray-700">
              <p className="font-bold text-blue-900">Services inclus :</p>
              <p>• Offres d&apos;emploi filtrées par ville et contrat</p>
              <p>• Candidature directe et suivi de statut</p>
              <p>• Liste officielle des candidats recrutés</p>
            </div>
            <div className="rounded-xl bg-blue-50 p-3.5 text-xs text-blue-950">
              <p className="font-bold">Assistance directe</p>
              <p className="mt-0.5">Edmond NYISHUYIMANA • Tel : 62515736</p>
            </div>
          </aside>
        </div>
      )}
    </main>
  );
}