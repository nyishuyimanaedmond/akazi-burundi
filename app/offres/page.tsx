"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { createClient } from "../../utils/supabase/client";

type OffreItem = {
  id: string;
  titre: string;
  entreprise: string;
  ville?: string | null;
  type_contrat?: string | null;
  salaire?: string | null;
  description: string;
  created_at?: string;
};

function formatDateFr(dateStr?: string) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function normalizeUrl(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export default function OffresPage() {
  const supabase = createClient();

  const [offres, setOffres] = useState<OffreItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedCity, setSelectedCity] = useState("");
  const [selectedContract, setSelectedContract] = useState("");

  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [appliedOfferIds, setAppliedOfferIds] = useState<string[]>([]);

  const [activeOffre, setActiveOffre] = useState<OffreItem | null>(null);
  const [cvUrl, setCvUrl] = useState("");
  const [motivation, setMotivation] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error" | "info";
    message: string;
  } | null>(null);

  useEffect(() => {
    async function loadOffresAndUser() {
      const [{ data: offresData }, { data: authData }] = await Promise.all([
        supabase
          .from("offres_emploi")
          .select(
            "id, titre, entreprise, ville, type_contrat, salaire, description, created_at"
          )
          .order("created_at", { ascending: false }),
        supabase.auth.getUser(),
      ]);

      setOffres(offresData ?? []);

      if (authData?.user) {
        setUserId(authData.user.id);
        setUserEmail(authData.user.email ?? null);

        const { data: cands } = await supabase
          .from("candidatures")
          .select("offre_id")
          .eq("candidat_id", authData.user.id);

        if (cands) {
          setAppliedOfferIds(cands.map((c) => c.offre_id));
        }
      }

      setLoading(false);
    }

    loadOffresAndUser();
  }, [supabase]);

  const cities = useMemo(() => {
    const list = offres
      .map((o) => o.ville?.trim())
      .filter((v): v is string => Boolean(v));
    return Array.from(new Set(list));
  }, [offres]);

  const contracts = useMemo(() => {
    const list = offres
      .map((o) => o.type_contrat?.trim())
      .filter((v): v is string => Boolean(v));
    return Array.from(new Set(list));
  }, [offres]);

  const filteredOffres = useMemo(() => {
    const q = search.trim().toLowerCase();
    return offres.filter((o) => {
      const matchesQuery =
        !q ||
        o.titre.toLowerCase().includes(q) ||
        o.entreprise.toLowerCase().includes(q) ||
        (o.ville ?? "").toLowerCase().includes(q) ||
        o.description.toLowerCase().includes(q);
      const matchesCity = !selectedCity || o.ville === selectedCity;
      const matchesContract =
        !selectedContract || o.type_contrat === selectedContract;
      return matchesQuery && matchesCity && matchesContract;
    });
  }, [offres, search, selectedCity, selectedContract]);

  function openCandidatureForm(offre: OffreItem) {
    setFeedback(null);
    if (!userId) {
      setFeedback({
        type: "info",
        message:
          "Veuillez vous connecter ou créer un compte candidat pour soumettre votre candidature.",
      });
      setActiveOffre(null);
      return;
    }
    setActiveOffre(offre);
    setCvUrl("");
    setMotivation("");
  }

  async function handleSubmitCandidature(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!userId || !activeOffre) return;

    setSubmitting(true);
    setFeedback(null);

    const { error } = await supabase.from("candidatures").insert({
      offre_id: activeOffre.id,
      candidat_id: userId,
      cv_url: normalizeUrl(cvUrl),
      lettre_motivation: motivation.trim() || null,
      statut: "en_attente",
    });

    setSubmitting(false);

    if (error) {
      setFeedback({
        type: "error",
        message: "Erreur lors de l'envoi de la candidature : " + error.message,
      });
      return;
    }

    setAppliedOfferIds((prev) =>
      prev.includes(activeOffre.id) ? prev : [...prev, activeOffre.id]
    );
    setFeedback({
      type: "success",
      message: `Votre candidature pour « ${activeOffre.titre} » a bien été enregistrée.`,
    });
    setActiveOffre(null);
    setCvUrl("");
    setMotivation("");
  }

  const displayedEmail =
    userEmail && userEmail.toLowerCase() !== "nyishuyimanaedmond7@gmail.com"
      ? userEmail
      : "nyishuyimanaedmond3@gmail.com";

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
              AKAZI BURUNDI • ESPACE OFFRES &amp; CANDIDATURES
            </p>
            <h1 className="text-2xl font-extrabold text-gray-900 sm:text-3xl">
              Offres d&apos;emploi disponibles au Burundi
            </h1>
            <p className="max-w-2xl text-sm text-gray-600">
              Consultez les offres publiées et déposez votre candidature en
              quelques clics avec votre lien de CV et votre lettre de
              motivation.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {userId ? (
              <Link
                href="/dashboard/candidat"
                className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
              >
                Mon espace candidat
              </Link>
            ) : (
              <>
                <Link
                  href="/connexion"
                  className="rounded-lg border border-blue-700 px-4 py-2.5 text-sm font-semibold text-blue-700 hover:bg-blue-50"
                >
                  Connexion
                </Link>
                <Link
                  href="/inscription"
                  className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
                >
                  Inscription candidat
                </Link>
              </>
            )}
          </div>
        </div>

        <p className="mt-4 text-xs text-gray-500">
          Connecté en tant que :{" "}
          <span className="font-semibold text-gray-700">{displayedEmail}</span>
        </p>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher un poste, une entreprise ou un mot-clé..."
            className="rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:border-blue-600 focus:outline-none"
          />

          <select
            value={selectedCity}
            onChange={(e) => setSelectedCity(e.target.value)}
            className="rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 focus:border-blue-600 focus:outline-none"
          >
            <option value="">Toutes les villes</option>
            {cities.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>

          <select
            value={selectedContract}
            onChange={(e) => setSelectedContract(e.target.value)}
            className="rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 focus:border-blue-600 focus:outline-none"
          >
            <option value="">Tous les types de contrat</option>
            {contracts.map((contract) => (
              <option key={contract} value={contract}>
                {contract}
              </option>
            ))}
          </select>
        </div>
      </section>

      {feedback && (
        <div
          className={`rounded-xl border p-4 text-sm font-medium ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : feedback.type === "error"
                ? "border-red-200 bg-red-50 text-red-900"
                : "border-blue-200 bg-blue-50 text-blue-900"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{feedback.message}</span>
            {feedback.type === "info" && (
              <div className="flex gap-2">
                <Link
                  href="/connexion"
                  className="rounded-lg bg-blue-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-800"
                >
                  Se connecter
                </Link>
                <Link
                  href="/inscription"
                  className="rounded-lg border border-blue-700 bg-white px-3.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50"
                >
                  S&apos;inscrire
                </Link>
              </div>
            )}
          </div>
        </div>
      )}

      {activeOffre && userId && (
        <section className="rounded-2xl border border-blue-200 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
                DÉPÔT DE CANDIDATURE
              </p>
              <h2 className="text-xl font-bold text-gray-900">
                {activeOffre.titre} — {activeOffre.entreprise}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setActiveOffre(null)}
              className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-100"
            >
              Fermer
            </button>
          </div>

          <form onSubmit={handleSubmitCandidature} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-gray-700">
                Lien vers votre CV ou portfolio (Google Drive, LinkedIn,
                GitHub...)
              </label>
              <input
                type="text"
                value={cvUrl}
                onChange={(e) => setCvUrl(e.target.value)}
                placeholder="https://drive.google.com/..."
                className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-gray-700">
                Lettre de motivation / présentation
              </label>
              <textarea
                rows={4}
                value={motivation}
                onChange={(e) => setMotivation(e.target.value)}
                placeholder="Présentez brièvement votre parcours, vos compétences et votre motivation..."
                className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900"
              />
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {submitting ? "Envoi en cours..." : "Envoyer ma candidature"}
              </button>
              <button
                type="button"
                onClick={() => setActiveOffre(null)}
                className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-100"
              >
                Annuler
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-900">
            Offres publiées ({filteredOffres.length})
          </h2>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-600">
            Chargement des offres d&apos;emploi...
          </div>
        ) : filteredOffres.length === 0 ? (
          <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-600">
            Aucune offre ne correspond à vos critères de recherche.
          </div>
        ) : (
          <div className="space-y-4">
            {filteredOffres.map((offre) => {
              const alreadyApplied = appliedOfferIds.includes(offre.id);
              return (
                <article
                  key={offre.id}
                  className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-lg font-bold text-gray-900">
                          {offre.titre}
                        </h3>
                        {offre.type_contrat && (
                          <span className="rounded-full bg-indigo-50 px-3 py-0.5 text-xs font-semibold text-indigo-700">
                            {offre.type_contrat}
                          </span>
                        )}
                      </div>

                      <p className="text-xs font-medium text-gray-600">
                        Entreprise :{" "}
                        <span className="font-semibold text-gray-800">
                          {offre.entreprise}
                        </span>
                        {offre.ville ? ` • Ville : ${offre.ville}` : ""}
                        {offre.created_at
                          ? ` • Publiée le ${formatDateFr(offre.created_at)}`
                          : ""}
                      </p>

                      {offre.salaire && (
                        <p className="text-xs font-semibold text-emerald-700">
                          Rémunération : {offre.salaire}
                        </p>
                      )}

                      <p className="pt-1 text-sm text-gray-700">
                        {offre.description}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/offres/${offre.id}`}
                        className="rounded-lg border border-gray-300 px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                      >
                        Détails
                      </Link>

                      {alreadyApplied ? (
                        <span className="rounded-lg bg-emerald-100 px-3.5 py-2 text-xs font-semibold text-emerald-800">
                          Candidature envoyée
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openCandidatureForm(offre)}
                          className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
                        >
                          Postuler ici
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}