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

type RecrutePublicItem = {
  id: string;
  offre_id: string;
  candidat_id: string;
  created_at?: string;
  full_name: string;
  city: string;
  phone_masked: string;
  competences: string;
  poste_titre: string;
  entreprise: string;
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

function maskPhone(phone?: string | null) {
  if (!phone) return "Non renseigné";
  const digits = phone.replace(/\s+/g, "");
  if (digits.length <= 4) return digits;
  return `${digits.slice(0, 2)}****${digits.slice(-2)}`;
}

function formatRankFr(index: number) {
  if (index === 0) return "1er";
  return `${index + 1}e`;
}

export default function HomePage() {
  const supabase = createClient();
  const [offres, setOffres] = useState<OffreEmploi[]>([]);
  const [recrutes, setRecrutes] = useState<RecrutePublicItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [recruteSearch, setRecruteSearch] = useState("");
  const [selectedVille, setSelectedVille] = useState("Toutes les villes");
  const [selectedContrat, setSelectedContrat] = useState("Tous les contrats");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadPublicData() {
      const [{ data: offresData }, { data: recrutesData }] = await Promise.all([
        supabase
          .from("offres_emploi")
          .select(
            "id, titre, entreprise, ville, type_contrat, salaire, description, created_at"
          )
          .order("created_at", { ascending: false }),
        supabase
          .from("candidatures")
          .select("id, offre_id, candidat_id, created_at")
          .eq("publie_sur_accueil", true)
          .order("created_at", { ascending: true }),
      ]);

      const listOffres = offresData ?? [];
      setOffres(listOffres);

      const rawRecrutes = recrutesData ?? [];
      if (rawRecrutes.length > 0) {
        const candIds = Array.from(
          new Set(rawRecrutes.map((r) => r.candidat_id))
        );
        const { data: profilesData } = await supabase
          .from("profiles")
          .select("id, full_name, city, phone, competences")
          .in("id", candIds);

        const profileMap = new Map(
          (profilesData ?? []).map((p) => [p.id, p])
        );
        const offreMap = new Map(listOffres.map((o) => [o.id, o]));

        const formatted: RecrutePublicItem[] = rawRecrutes.map((r) => {
          const prof = profileMap.get(r.candidat_id);
          const off = offreMap.get(r.offre_id);
          return {
            id: r.id,
            offre_id: r.offre_id,
            candidat_id: r.candidat_id,
            created_at: r.created_at,
            full_name: prof?.full_name || "Candidat retenu",
            city: prof?.city || "Burundi",
            phone_masked: maskPhone(prof?.phone),
            competences: prof?.competences || "Non précisées",
            poste_titre: off?.titre || "Poste attribué",
            entreprise: off?.entreprise || "AKAZI BURUNDI",
          };
        });

        setRecrutes(formatted);
      } else {
        setRecrutes([]);
      }

      setLoading(false);
    }

    loadPublicData();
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

  const filteredRecrutes = recrutes.filter((rec) => {
    const q = recruteSearch.trim().toLowerCase();
    if (!q) return true;
    const refCode = `akz-${rec.candidat_id.slice(0, 5).toLowerCase()}`;
    return (
      rec.full_name.toLowerCase().includes(q) ||
      rec.city.toLowerCase().includes(q) ||
      rec.poste_titre.toLowerCase().includes(q) ||
      rec.entreprise.toLowerCase().includes(q) ||
      rec.competences.toLowerCase().includes(q) ||
      refCode.includes(q)
    );
  });

  return (
    <main className="min-h-screen bg-gray-100 px-4 py-10">
      <div className="mx-auto max-w-4xl space-y-8">
        <section className="rounded-2xl bg-white p-8 shadow">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-bold uppercase tracking-wide text-blue-700">
              AKAZI BURUNDI
            </p>
            <a
              href="tel:+25762515736"
              className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-800 hover:bg-blue-100"
            >
              Contact Admin : Tel 62515736
            </a>
          </div>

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

            <a
              href="#recrutes"
              className="rounded-lg border border-emerald-600 bg-emerald-50 px-5 py-3 font-bold text-emerald-800 hover:bg-emerald-100"
            >
              Résultats / Candidats recrutés ({recrutes.length})
            </a>
          </div>
        </section>

        {/* LISTE DES OFFRES */}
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

        {/* LISTE OFFICIELLE DES CANDIDATS RECRUTÉS */}
        <section
          id="recrutes"
          className="rounded-2xl border-2 border-emerald-200 bg-white p-6 shadow"
        >
          <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                RÉSULTATS OFFICIELS • TRANSPARENCE
              </p>
              <h2 className="text-xl font-extrabold text-gray-900">
                Liste des candidats recrutés ({recrutes.length})
              </h2>
              <p className="text-xs text-gray-600">
                Vérifiez votre nom, votre numéro de référence dossier et le
                poste attribué.
              </p>
            </div>

            {recrutes.length > 0 && (
              <input
                type="text"
                value={recruteSearch}
                onChange={(e) => setRecruteSearch(e.target.value)}
                placeholder="Rechercher mon nom ou Réf..."
                className="w-full rounded-lg border px-3 py-2 text-sm text-gray-900 sm:w-64"
              />
            )}
          </div>

          {loading ? (
            <p className="text-sm text-gray-600">
              Chargement de la liste des recrutés...
            </p>
          ) : recrutes.length === 0 ? (
            <div className="rounded-xl bg-gray-50 p-5 text-center text-sm text-gray-600">
              Aucun résultat publié pour le moment. Les candidats sélectionnés
              apparaîtront ici dès validation par l&apos;administration.
            </div>
          ) : filteredRecrutes.length === 0 ? (
            <p className="text-sm text-gray-600">
              Aucun candidat recruté ne correspond à votre recherche.
            </p>
          ) : (
            <div className="space-y-3">
              {filteredRecrutes.map((rec) => {
                const originalIndex = recrutes.findIndex(
                  (item) => item.id === rec.id
                );
                const rankLabel = formatRankFr(originalIndex);
                const refCode = `AKZ-${rec.candidat_id
                  .slice(0, 5)
                  .toUpperCase()}`;

                return (
                  <div
                    key={rec.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-emerald-100 bg-emerald-50/30 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-lg bg-emerald-700 px-2.5 py-1 text-xs font-extrabold text-white">
                          {rankLabel}
                        </span>
                        <p className="text-base font-extrabold text-gray-900">
                          {rec.full_name}
                        </p>
                        <span className="rounded border border-gray-300 bg-white px-2 py-0.5 font-mono text-xs font-semibold text-gray-700">
                          Réf : {refCode}
                        </span>
                      </div>

                      <p className="text-sm text-gray-800">
                        <span className="font-semibold text-gray-700">
                          Poste obtenu :{" "}
                        </span>
                        <span className="font-bold text-blue-800">
                          {rec.poste_titre}
                        </span>{" "}
                        — {rec.entreprise}
                      </p>

                      <p className="text-xs text-gray-700">
                        <strong>Ville / Province :</strong> {rec.city} •{" "}
                        <strong>Téléphone :</strong> {rec.phone_masked} •{" "}
                        <strong>Compétences :</strong> {rec.competences}
                      </p>
                    </div>

                    <span className="self-start rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800 sm:self-center">
                      Recruté(e) ✓
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}