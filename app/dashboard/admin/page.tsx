"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "../../../utils/supabase/client";

const ADMIN_EMAILS = ["nyishuyimanaedmond3@gmail.com"];

type OffreAdmin = {
  id: string;
  recruteur_id: string;
  titre: string;
  entreprise: string;
  ville?: string;
  type_contrat?: string | null;
  salaire?: string | null;
  description: string;
  created_at?: string;
};

type CandidatureStat = {
  id: string;
  statut: string;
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

export default function AdminDashboardPage() {
  const router = useRouter();
  const supabase = createClient();

  const [isAuthorized, setIsAuthorized] = useState(false);
  const [adminEmail, setAdminEmail] = useState("");
  const [offres, setOffres] = useState<OffreAdmin[]>([]);
  const [candidatures, setCandidatures] = useState<CandidatureStat[]>([]);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(true);

  async function loadAdminStats() {
    const [{ data: offresData, error: offresError }, { data: candData }] =
      await Promise.all([
        supabase
          .from("offres_emploi")
          .select(
            "id, recruteur_id, titre, entreprise, ville, type_contrat, salaire, description, created_at"
          )
          .order("created_at", { ascending: false }),
        supabase.from("candidatures").select("id, statut"),
      ]);

    if (offresError) {
      setStatusMsg("Erreur chargement des offres : " + offresError.message);
    } else {
      setOffres(offresData ?? []);
    }

    setCandidatures(candData ?? []);
  }

  useEffect(() => {
    async function initAdmin() {
      setLoading(true);
      setStatusMsg("");

      const {
        data: { user },
        error,
      } = await supabase.auth.getUser();

      if (error || !user) {
        router.push("/connexion");
        return;
      }

      const email = (user.email ?? "").toLowerCase().trim();
      const allowed = ADMIN_EMAILS.map((e) => e.toLowerCase().trim()).includes(
        email
      );

      if (!allowed) {
        router.replace("/");
        return;
      }

      setAdminEmail(email);
      setIsAuthorized(true);
      await loadAdminStats();
      setLoading(false);
    }

    initAdmin();
  }, [router, supabase]);

  async function handleDeleteOffre(offreId: string) {
    const confirmed = window.confirm(
      "Confirmer la suppression définitive de cette offre d'emploi ?"
    );
    if (!confirmed) return;

    setDeletingId(offreId);
    setStatusMsg("");

    const { error } = await supabase
      .from("offres_emploi")
      .delete()
      .eq("id", offreId);

    setDeletingId(null);

    if (error) {
      setStatusMsg("Erreur lors de la suppression : " + error.message);
      return;
    }

    setStatusMsg("Offre supprimée avec succès.");
    await loadAdminStats();
  }

  const accepteesCount = candidatures.filter(
    (c) => c.statut === "acceptee"
  ).length;
  const enAttenteCount = candidatures.filter(
    (c) => c.statut === "en_attente"
  ).length;

  if (loading || !isAuthorized) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-gray-100 px-4">
        <p className="font-medium text-gray-700">
          Vérification des droits d&apos;administration...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-100 px-4 py-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-6 shadow">
          <div>
            <p className="text-sm font-semibold text-blue-700">
              AKAZI BURUNDI • SUPERVISION ADMIN
            </p>
            <h1 className="text-2xl font-bold text-gray-900">
              Tableau de bord Administration
            </h1>
            <p className="text-sm text-gray-600">
              Connecté en tant qu&apos;administrateur ({adminEmail})
            </p>
          </div>

          <Link
            href="/"
            className="rounded-lg border border-blue-700 px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50"
          >
            Retour à l&apos;accueil
          </Link>
        </header>

        {statusMsg && (
          <div className="rounded-xl bg-blue-50 p-4 text-sm text-blue-900 shadow-sm">
            {statusMsg}
          </div>
        )}

        <section className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl bg-white p-5 shadow">
            <p className="text-xs font-bold uppercase text-gray-500">
              Offres publiées
            </p>
            <p className="mt-2 text-3xl font-extrabold text-blue-800">
              {offres.length}
            </p>
          </div>

          <div className="rounded-2xl bg-white p-5 shadow">
            <p className="text-xs font-bold uppercase text-gray-500">
              Candidatures totales
            </p>
            <p className="mt-2 text-3xl font-extrabold text-gray-900">
              {candidatures.length}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              En attente : {enAttenteCount}
            </p>
          </div>

          <div className="rounded-2xl bg-white p-5 shadow">
            <p className="text-xs font-bold uppercase text-gray-500">
              Candidatures acceptées
            </p>
            <p className="mt-2 text-3xl font-extrabold text-emerald-700">
              {accepteesCount}
            </p>
          </div>
        </section>

        <section className="rounded-2xl bg-white p-6 shadow">
          <h2 className="mb-4 text-xl font-bold text-gray-900">
            Toutes les offres d&apos;emploi ({offres.length})
          </h2>

          {offres.length === 0 ? (
            <p className="text-sm text-gray-600">
              Aucune offre d&apos;emploi enregistrée.
            </p>
          ) : (
            <div className="space-y-4">
              {offres.map((offre) => (
                <div
                  key={offre.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border p-4 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/offres/${offre.id}`}
                        className="text-base font-bold text-blue-800 hover:underline"
                      >
                        {offre.titre}
                      </Link>
                      {offre.type_contrat && (
                        <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                          {offre.type_contrat}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-700">
                      <strong>Entreprise :</strong> {offre.entreprise} •{" "}
                      <strong>Ville :</strong> {offre.ville || "Non précisée"}
                      {offre.created_at && (
                        <> • {formatDateFr(offre.created_at)}</>
                      )}
                    </p>
                    {offre.salaire && (
                      <p className="text-xs font-semibold text-emerald-700">
                        Salaire : {offre.salaire}
                      </p>
                    )}
                    <p className="text-xs text-gray-600">{offre.description}</p>
                  </div>

                  <button
                    type="button"
                    disabled={deletingId === offre.id}
                    onClick={() => handleDeleteOffre(offre.id)}
                    className="rounded-lg bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                  >
                    {deletingId === offre.id ? "Suppression..." : "Supprimer"}
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}