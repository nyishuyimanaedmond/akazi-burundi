"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "../../../utils/supabase/client";

type OffreDetail = {
  id: string;
  recruteur_id: string;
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

export default function OffreDetailPage() {
  const params = useParams();
  const router = useRouter();
  const supabase = createClient();

  const offreId = typeof params?.id === "string" ? params.id : "";

  const [offre, setOffre] = useState<OffreDetail | null>(null);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      if (!offreId) {
        setLoading(false);
        return;
      }

      const [{ data: offreData }, { data: authData }] = await Promise.all([
        supabase
          .from("offres_emploi")
          .select(
            "id, recruteur_id, titre, entreprise, ville, type_contrat, salaire, description, created_at"
          )
          .eq("id", offreId)
          .maybeSingle(),
        supabase.auth.getUser(),
      ]);

      if (offreData) {
        setOffre(offreData);
      }

      if (authData?.user) {
        const { data: profileData } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", authData.user.id)
          .maybeSingle();
        if (profileData?.role) {
          setUserRole(profileData.role);
        }
      }

      setLoading(false);
    }

    loadData();
  }, [offreId, supabase]);

  function getOfferUrl() {
    if (typeof window !== "undefined") {
      return `${window.location.origin}/offres/${offreId}`;
    }
    return `https://akazi-burundi.vercel.app/offres/${offreId}`;
  }

  function handleShareWhatsApp() {
    if (!offre) return;
    const url = getOfferUrl();
    const message = [
      `*AKAZI BURUNDI — Offre d'emploi*`,
      `• *Poste :* ${offre.titre}`,
      `• *Entreprise :* ${offre.entreprise}`,
      `• *Ville :* ${offre.ville || "Burundi"}`,
      offre.type_contrat ? `• *Contrat :* ${offre.type_contrat}` : "",
      offre.salaire ? `• *Salaire :* ${offre.salaire}` : "",
      ``,
      `Voir les détails et postuler : ${url}`,
    ]
      .filter(Boolean)
      .join("\n");

    window.open(
      `https://wa.me/?text=${encodeURIComponent(message)}`,
      "_blank",
      "noopener,noreferrer"
    );
  }

  async function handleCopyLink() {
    if (!offre) return;
    const url = getOfferUrl();
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Ignorer si clipboard bloqué
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-gray-100 px-4">
        <p className="font-medium text-gray-700">
          Chargement de l&apos;offre d&apos;emploi...
        </p>
      </main>
    );
  }

  if (!offre) {
    return (
      <main className="min-h-screen bg-gray-100 px-4 py-12">
        <div className="mx-auto max-w-2xl rounded-2xl bg-white p-8 text-center shadow space-y-4">
          <h1 className="text-2xl font-bold text-gray-900">
            Offre introuvable
          </h1>
          <p className="text-sm text-gray-600">
            Cette offre d&apos;emploi n&apos;existe plus ou a été supprimée.
          </p>
          <Link
            href="/"
            className="inline-block rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
          >
            Voir toutes les offres
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-100 px-4 py-10">
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <Link
            href="/"
            className="text-sm font-semibold text-blue-700 hover:underline"
          >
            ← Retour aux offres d&apos;emploi
          </Link>
        </div>

        <article className="rounded-2xl bg-white p-8 shadow space-y-6">
          <div className="border-b pb-5 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              {offre.type_contrat && (
                <span className="rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                  {offre.type_contrat}
                </span>
              )}
              {offre.created_at && (
                <span className="text-xs text-gray-500">
                  Publiée le {formatDateFr(offre.created_at)}
                </span>
              )}
            </div>

            <h1 className="text-2xl font-extrabold text-gray-900 sm:text-3xl">
              {offre.titre}
            </h1>

            <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-gray-700">
              <p>
                <span className="font-semibold text-gray-900">
                  Entreprise :{" "}
                </span>
                {offre.entreprise}
              </p>
              <p>
                <span className="font-semibold text-gray-900">Ville : </span>
                {offre.ville || "Non précisée"}
              </p>
              {offre.salaire && (
                <p className="font-semibold text-emerald-700">
                  Salaire : {offre.salaire}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <h2 className="text-base font-bold uppercase tracking-wide text-gray-800">
              Description du poste
            </h2>
            <p className="whitespace-pre-line text-sm leading-relaxed text-gray-700">
              {offre.description}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-6">
            <div className="flex flex-wrap gap-3">
              {userRole === "candidat" ? (
                <button
                  type="button"
                  onClick={() => router.push("/dashboard/candidat")}
                  className="rounded-lg bg-blue-700 px-6 py-2.5 text-sm font-bold text-white hover:bg-blue-800"
                >
                  Postuler depuis mon espace candidat
                </button>
              ) : userRole === "recruteur" ? (
                <Link
                  href="/dashboard/recruteur"
                  className="rounded-lg border border-blue-700 px-5 py-2.5 text-sm font-semibold text-blue-700 hover:bg-blue-50"
                >
                  Aller à mon espace recruteur
                </Link>
              ) : (
                <Link
                  href="/connexion"
                  className="rounded-lg bg-blue-700 px-6 py-2.5 text-sm font-bold text-white hover:bg-blue-800"
                >
                  Se connecter pour postuler
                </Link>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleShareWhatsApp}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                Partager sur WhatsApp
              </button>

              <button
                type="button"
                onClick={handleCopyLink}
                className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-100"
              >
                {copied ? "Lien copié !" : "Copier le lien"}
              </button>
            </div>
          </div>
        </article>
      </div>
    </main>
  );
}