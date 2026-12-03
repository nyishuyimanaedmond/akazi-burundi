"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "../utils/supabase/client";

type OffrePublic = {
  id: string;
  titre: string;
  entreprise: string;
  ville?: string | null;
  type_contrat?: string | null;
  salaire?: string | null;
  description: string;
  created_at?: string;
};

type CandidatRecrutePublic = {
  id: string;
  reference_dossier?: string | null;
  rang?: number | null;
  full_name: string;
  city?: string | null;
  phone?: string | null;
  competences?: string | null;
  offre_titre?: string | null;
  entreprise?: string | null;
  publie_sur_accueil?: boolean | null;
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

function maskPhone(phone?: string | null) {
  if (!phone) return "Non renseigné";
  const clean = phone.trim();
  if (clean.length <= 4) return clean;
  return `${clean.slice(0, 2)}${"•".repeat(Math.max(2, clean.length - 4))}${clean.slice(-2)}`;
}

export default function AccueilPage() {
  const supabase = createClient();

  const [offres, setOffres] = useState<OffrePublic[]>([]);
  const [recrutes, setRecrutes] = useState<CandidatRecrutePublic[]>([]);
  const [loading, setLoading] = useState(true);

  const [searchOffre, setSearchOffre] = useState("");
  const [selectedCity, setSelectedCity] = useState("");
  const [selectedContract, setSelectedContract] = useState("");
  const [searchRecrute, setSearchRecrute] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    async function loadAccueilData() {
      const [{ data: offresData }, { data: recrutesData }] = await Promise.all([
        supabase
          .from("offres_emploi")
          .select(
            "id, titre, entreprise, ville, type_contrat, salaire, description, created_at"
          )
          .order("created_at", { ascending: false }),
        supabase
          .from("candidatures_publiees")
          .select(
            "id, reference_dossier, rang, full_name, city, phone, competences, offre_titre, entreprise, publie_sur_accueil, created_at"
          )
          .eq("publie_sur_accueil", true)
          .order("rang", { ascending: true }),
      ]);

      setOffres(offresData ?? []);
      setRecrutes(recrutesData ?? []);
      setLoading(false);
    }

    loadAccueilData();
  }, [supabase]);

  const cities = useMemo(() => {
    const vals = offres
      .map((o) => o.ville?.trim())
      .filter((v): v is string => Boolean(v));
    return Array.from(new Set(vals));
  }, [offres]);

  const contracts = useMemo(() => {
    const vals = offres
      .map((o) => o.type_contrat?.trim())
      .filter((v): v is string => Boolean(v));
    return Array.from(new Set(vals));
  }, [offres]);

  const filteredOffres = useMemo(() => {
    const q = searchOffre.trim().toLowerCase();
    return offres.filter((offre) => {
      const matchSearch =
        !q ||
        offre.titre.toLowerCase().includes(q) ||
        offre.entreprise.toLowerCase().includes(q) ||
        (offre.ville ?? "").toLowerCase().includes(q) ||
        offre.description.toLowerCase().includes(q);
      const matchCity = !selectedCity || offre.ville === selectedCity;
      const matchContract =
        !selectedContract || offre.type_contrat === selectedContract;
      return matchSearch && matchCity && matchContract;
    });
  }, [offres, searchOffre, selectedCity, selectedContract]);

  const filteredRecrutes = useMemo(() => {
    const q = searchRecrute.trim().toLowerCase();
    if (!q) return recrutes;
    return recrutes.filter((item) => {
      return (
        item.full_name.toLowerCase().includes(q) ||
        (item.reference_dossier ?? "").toLowerCase().includes(q) ||
        (item.city ?? "").toLowerCase().includes(q) ||
        (item.offre_titre ?? "").toLowerCase().includes(q) ||
        (item.entreprise ?? "").toLowerCase().includes(q) ||
        (item.competences ?? "").toLowerCase().includes(q)
      );
    });
  }, [recrutes, searchRecrute]);

  function getOfferShareUrl(id: string) {
    if (typeof window !== "undefined") {
      return `${window.location.origin}/offres/${id}`;
    }
    return `https://akazi-burundi.vercel.app/offres/${id}`;
  }

  function handleShareWhatsApp(offre: OffrePublic) {
    const url = getOfferShareUrl(offre.id);
    const text = [
      `*AKAZI BURUNDI — Offre d'emploi*`,
      `• *Poste :* ${offre.titre}`,
      `• *Entreprise :* ${offre.entreprise}`,
      `• *Ville :* ${offre.ville || "Burundi"}`,
      offre.type_contrat ? `• *Contrat :* ${offre.type_contrat}` : "",
      offre.salaire ? `• *Salaire :* ${offre.salaire}` : "",
      `• *Lien :* ${url}`,
    ]
      .filter(Boolean)
      .join("\n");

    window.open(
      `https://wa.me/?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer"
    );
  }

  async function handleCopyLink(id: string) {
    const url = getOfferShareUrl(id);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Ignorer si le presse-papiers est bloqué
    }
  }

  return (
    <main className="mx-auto max-w-6xl space-y-8 px-4 py-8">
      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
        <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
          AKAZI BURUNDI • ESPACE COMMUN
        </p>
        <h1 className="mt-2 text-2xl font-extrabold text-gray-900 sm:text-3xl">
          Opportunités d&apos;emploi et liste officielle des retenus
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-gray-600">
          Postulez directement aux offres d&apos;emploi disponibles ou
          consultez la liste officielle des candidats recrutés ci-dessous.
        </p>

        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="/offres"
            className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
          >
            Toutes les offres
          </Link>
          <Link
            href="/connexion"
            className="rounded-lg border border-blue-700 px-4 py-2.5 text-sm font-semibold text-blue-700 hover:bg-blue-50"
          >
            Connexion / Inscription
          </Link>
          <a
            href="#liste-candidats-recrutes"
            className="rounded-lg border border-gray-300 bg-gray-50 px-4 py-2.5 text-sm font-semibold text-gray-800 hover:bg-gray-100"
          >
            Candidats retenus ({recrutes.length})
          </a>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <input
            type="text"
            value={searchOffre}
            onChange={(e) => setSearchOffre(e.target.value)}
            placeholder="Rechercher un poste, une entreprise ou une ville..."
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

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900">
            Offres d&apos;emploi publiées ({filteredOffres.length})
          </h2>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-600">
            Chargement des offres d&apos;emploi...
          </div>
        ) : filteredOffres.length === 0 ? (
          <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-600">
            Aucune offre d&apos;emploi disponible pour le moment.
          </div>
        ) : (
          <div className="space-y-4">
            {filteredOffres.map((offre) => (
              <article
                key={offre.id}
                className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-bold text-blue-900">
                        {offre.titre}
                      </h3>
                      {offre.type_contrat && (
                        <span className="rounded-full bg-indigo-50 px-3 py-0.5 text-xs font-semibold text-indigo-700">
                          {offre.type_contrat}
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-gray-600">
                      Entreprise :{" "}
                      <span className="font-semibold text-gray-800">
                        {offre.entreprise}
                      </span>
                      {offre.ville ? ` • Ville : ${offre.ville}` : ""}
                      {offre.created_at
                        ? ` • ${formatDateFr(offre.created_at)}`
                        : ""}
                    </p>

                    {offre.salaire && (
                      <p className="text-xs font-semibold text-emerald-700">
                        Salaire : {offre.salaire}
                      </p>
                    )}

                    <p className="pt-1 text-sm text-gray-700">
                      {offre.description}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/offres/${offre.id}`}
                      className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
                    >
                      Postuler ici
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleShareWhatsApp(offre)}
                      className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      WhatsApp
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopyLink(offre.id)}
                      className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                    >
                      {copiedId === offre.id ? "Copié" : "Copier"}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section
        id="liste-candidats-recrutes"
        className="rounded-2xl border-2 border-emerald-500/70 bg-white p-6 shadow-sm sm:p-8 space-y-5"
      >
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-gray-100 pb-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              RÉSULTATS OFFICIELS
            </p>
            <h2 className="mt-1 text-xl font-extrabold text-gray-900">
              Liste des candidats recrutés ({filteredRecrutes.length})
            </h2>
          </div>

          <input
            type="text"
            value={searchRecrute}
            onChange={(e) => setSearchRecrute(e.target.value)}
            placeholder="Rechercher un candidat, dossier ou poste..."
            className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm text-gray-900 sm:w-72"
          />
        </div>

        {loading ? (
          <p className="text-sm text-gray-600">
            Chargement de la liste officielle...
          </p>
        ) : filteredRecrutes.length === 0 ? (
          <div className="rounded-xl bg-gray-50 p-6 text-center text-sm text-gray-600">
            Aucune liste officielle de candidats recrutés n&apos;est encore
            publiée sur cette page.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-left text-sm">
              <thead className="bg-gray-50 text-xs font-bold uppercase text-gray-600">
                <tr>
                  <th className="px-4 py-3">Rang</th>
                  <th className="px-4 py-3">Dossier</th>
                  <th className="px-4 py-3">Candidat</th>
                  <th className="px-4 py-3">Poste / Entreprise</th>
                  <th className="px-4 py-3">Ville</th>
                  <th className="px-4 py-3">Téléphone</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredRecrutes.map((cand, idx) => (
                  <tr key={cand.id} className="hover:bg-gray-50/70">
                    <td className="px-4 py-3 font-bold text-emerald-700">
                      #{cand.rang ?? idx + 1}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-gray-700">
                      {cand.reference_dossier ||
                        `AKZ-${String(idx + 1).padStart(3, "0")}`}
                    </td>
                    <td className="px-4 py-3 font-semibold text-gray-900">
                      {cand.full_name}
                    </td>
                    <td className="px-4 py-3 text-gray-700">
                      {cand.offre_titre || "Poste retenu"}
                      {cand.entreprise ? ` • ${cand.entreprise}` : ""}
                    </td>
                    <td className="px-4 py-3 text-gray-700">
                      {cand.city || "Burundi"}
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-600">
                      {maskPhone(cand.phone)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}