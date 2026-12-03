"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "../utils/supabase/client";

type OffreEmploi = {
  id: string;
  titre: string;
  entreprise: string;
  ville?: string;
  type_contrat?: string | null;
  salaire?: string | null;
  description: string;
  created_at?: string;
};

const VILLES_BURUNDI = [
  "Toutes les villes",
  "Bujumbura",
  "Gitega",
  "Burunga",
  "Butanyerera",
  "Buhumuza",
];

const TYPES_CONTRAT = [
  "Tous les contrats",
  "Temps plein",
  "Stage",
  "CDD",
  "CDI",
  "Mission / Freelance",
];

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

export default function HomePage() {
  const supabase = createClient();
  const [offres, setOffres] = useState<OffreEmploi[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedVille, setSelectedVille] = useState("Toutes les villes");
  const [selectedContrat, setSelectedContrat] = useState("Tous les contrats");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadPublicOffres() {
      const { data } = await supabase
        .from("offres_emploi")
        .select(
          "id, titre, entreprise, ville, type_contrat, salaire, description, created_at"
        )
        .order("created_at", { ascending: false });

      if (data) {
        setOffres(data);
      }
      setLoading(false);
    }

    loadPublicOffres();
  }, [supabase]);

  function getOffreUrl(offreId: string) {
    if (typeof window !== "undefined") {
      return `${window.location.origin}/offres/${offreId}`;
    }
    return `https://akazi-burundi.vercel.app/offres/${offreId}`;
  }

  function handleShareWhatsApp(offre: OffreEmploi) {
    const shareUrl = getOffreUrl(offre.id);

    const message = [
      `*AKAZI BURUNDI — Offre d'emploi*`,
      `• *Poste :* ${offre.titre}`,
      `• *Entreprise :* ${offre.entreprise}`,
      `• *Ville :* ${offre.ville || "Burundi"}`,
      offre.type_contrat ? `• *Contrat :* ${offre.type_contrat}` : "",
      offre.salaire ? `• *Salaire :* ${offre.salaire}` : "",
      ``,
      `Voir l'offre et postuler : ${shareUrl}`,
    ]
      .filter(Boolean)
      .join("\n");

    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, "_blank", "noopener,noreferrer");
  }

  async function handleCopyOffre(offre: OffreEmploi) {
    const shareUrl = getOffreUrl(offre.id);
    const text = `${offre.titre} chez ${offre.entreprise} (${offre.ville || "Burundi"}) — Voir l'offre sur AKAZI BURUNDI : ${shareUrl}`;

    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(offre.id);
      setTimeout(() => setCopiedId(null), 2500);
    } catch {
      // Fallback ignoré si clipboard bloqué
    }
  }

  const filteredOffres = offres.filter((offre) => {
    const matchesVille =
      selectedVille === "Toutes les villes" ||
      (offre.ville ?? "").toLowerCase().includes(selectedVille.toLowerCase());

    const matchesContrat =
      selectedContrat === "Tous les contrats" ||
      (offre.type_contrat ?? "").toLowerCase() ===
        selectedContrat.toLowerCase();

    const q = searchQuery.trim().toLowerCase();
    if (!q) return matchesVille && matchesContrat;

    const matchesQuery =
      offre.titre.toLowerCase().includes(q) ||
      offre.entreprise.toLowerCase().includes(q) ||
      (offre.ville ?? "").toLowerCase().includes(q) ||
      (offre.type_contrat ?? "").toLowerCase().includes(q) ||
      offre.description.toLowerCase().includes(q);

    return matchesVille && matchesContrat && matchesQuery;
  });

  return (
    <main className="min-h-screen bg-gray-100 px-4 py-10">
      <div className="mx-auto max-w-4xl space-y-8">
        <section className="rounded-2xl bg-white p-8 shadow">
          <p className="text-sm font-bold uppercase tracking-wide text-blue-700">
            AKAZI BURUNDI
          </p>

          <h1 className="mt-2 text-3xl font-extrabold text-gray-900 sm:text-4xl">
            Connectez les talents et les opportunités au Burundi
          </h1>

          <p className="mt-4 text-base text-gray-600">
            Trouvez des offres d&apos;emploi à Bujumbura, Gitega, Burunga,
            Butanyerera, Buhumuza et partout au Burundi, ou publiez vos
            opportunités en tant que recruteur.
          </p>

          <div className="mt-6 flex flex-wrap gap-4">
            <Link
              href="/inscription"
              className="rounded-lg bg-blue-700 px-6 py-3 font-bold text-white hover:bg-blue-800"
            >
              Créer un compte
            </Link>

            <Link
              href="/connexion"
              className="rounded-lg border border-blue-700 px-6 py-3 font-bold text-blue-700 hover:bg-blue-50"
            >
              Se connecter
            </Link>
          </div>
        </section>

        <section className="rounded-2xl bg-white p-6 shadow">
          <div className="mb-4 flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
            <h2 className="text-xl font-bold text-gray-900">
              Dernières offres d&apos;emploi ({filteredOffres.length})
            </h2>

            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              <select
                value={selectedVille}
                onChange={(e) => setSelectedVille(e.target.value)}
                className="rounded-lg border bg-white px-3 py-2 text-sm text-gray-900"
              >
                {VILLES_BURUNDI.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>

              <select
                value={selectedContrat}
                onChange={(e) => setSelectedContrat(e.target.value)}
                className="rounded-lg border bg-white px-3 py-2 text-sm text-gray-900"
              >
                {TYPES_CONTRAT.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher poste, entreprise..."
                className="w-full rounded-lg border px-3 py-2 text-sm text-gray-900 sm:w-56"
              />
            </div>
          </div>

          {loading ? (
            <p className="text-sm text-gray-600">Chargement des offres...</p>
          ) : filteredOffres.length === 0 ? (
            <p className="text-sm text-gray-600">
              Aucune offre d&apos;emploi disponible pour cette recherche.
            </p>
          ) : (
            <div className="space-y-4">
              {filteredOffres.map((offre) => (
                <div
                  key={offre.id}
                  className="flex flex-col justify-between gap-4 rounded-xl border p-5 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/offres/${offre.id}`}
                        className="text-lg font-bold text-blue-800 hover:underline"
                      >
                        <span className="font-semibold text-gray-700">
                          Titre du poste :{" "}
                        </span>
                        {offre.titre}
                      </Link>
                      {offre.type_contrat && (
                        <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                          {offre.type_contrat}
                        </span>
                      )}
                    </div>

                    <p className="text-sm text-gray-800">
                      <span className="font-semibold text-gray-700">
                        Entreprise :{" "}
                      </span>
                      {offre.entreprise}
                    </p>
                    <p className="text-sm text-gray-800">
                      <span className="font-semibold text-gray-700">
                        Ville :{" "}
                      </span>
                      {offre.ville || "Non précisée"}
                      {offre.created_at && (
                        <span className="ml-2 text-xs text-gray-500">
                          • Publiée le {formatDateFr(offre.created_at)}
                        </span>
                      )}
                    </p>
                    {offre.salaire && (
                      <p className="text-sm font-medium text-emerald-700">
                        <span className="font-semibold text-gray-700">
                          Salaire :{" "}
                        </span>
                        {offre.salaire}
                      </p>
                    )}
                    <p className="text-sm text-gray-700">
                      <span className="font-semibold text-gray-700">
                        Description :{" "}
                      </span>
                      {offre.description}
                    </p>
                  </div>

                  <div className="flex flex-col gap-2 sm:min-w-[145px]">
                    <Link
                      href={`/offres/${offre.id}`}
                      className="rounded-lg bg-blue-700 px-4 py-2 text-center text-sm font-semibold text-white hover:bg-blue-800"
                    >
                      Voir / Postuler
                    </Link>

                    <button
                      type="button"
                      onClick={() => handleShareWhatsApp(offre)}
                      className="rounded-lg bg-emerald-600 px-3 py-1.5 text-center text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      WhatsApp
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopyOffre(offre)}
                      className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-center text-xs font-semibold text-gray-700 hover:bg-gray-100"
                    >
                      {copiedId === offre.id ? "Lien copié !" : "Copier l'offre"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}