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

type CandidatureAdminRow = {
  id: string;
  offre_id: string;
  candidat_id: string;
  lettre_motivation?: string | null;
  cv_url?: string | null;
  statut: string;
  publie_sur_accueil?: boolean | null;
  created_at?: string;
  candidat_profile?: {
    full_name: string | null;
    phone: string | null;
    city: string | null;
    competences?: string | null;
  } | null;
  offre_info?: {
    titre: string;
    entreprise: string;
    ville?: string;
  } | null;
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
  const [candidatures, setCandidatures] = useState<CandidatureAdminRow[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [validating, setValidating] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(true);

  async function loadAdminData() {
    const [{ data: offresData, error: offresError }, { data: candData }] =
      await Promise.all([
        supabase
          .from("offres_emploi")
          .select(
            "id, recruteur_id, titre, entreprise, ville, type_contrat, salaire, description, created_at"
          )
          .order("created_at", { ascending: false }),
        supabase
          .from("candidatures")
          .select(
            "id, offre_id, candidat_id, lettre_motivation, cv_url, statut, publie_sur_accueil, created_at"
          )
          .order("created_at", { ascending: true }),
      ]);

    const listOffres = offresData ?? [];
    if (offresError) {
      setStatusMsg("Erreur chargement des offres : " + offresError.message);
    } else {
      setOffres(listOffres);
    }

    const rawCands = candData ?? [];
    if (rawCands.length === 0) {
      setCandidatures([]);
      setSelectedIds([]);
      return;
    }

    const candidatIds = Array.from(new Set(rawCands.map((c) => c.candidat_id)));
    const { data: profilesData } = await supabase
      .from("profiles")
      .select("id, full_name, phone, city, competences")
      .in("id", candidatIds);

    const profileMap = new Map(
      (profilesData ?? []).map((p) => [p.id, p])
    );
    const offreMap = new Map(listOffres.map((o) => [o.id, o]));

    const enriched: CandidatureAdminRow[] = rawCands.map((c) => ({
      ...c,
      candidat_profile: profileMap.get(c.candidat_id) ?? null,
      offre_info: offreMap.get(c.offre_id) ?? null,
    }));

    setCandidatures(enriched);

    // Pré-cocher ceux déjà sélectionnés ou acceptés
    const alreadySelected = enriched
      .filter((c) => c.statut === "acceptee" || c.publie_sur_accueil)
      .map((c) => c.id);
    setSelectedIds(alreadySelected);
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
      await loadAdminData();
      setLoading(false);
    }

    initAdmin();
  }, [router, supabase]);

  function toggleSelection(candId: string) {
    setSelectedIds((prev) =>
      prev.includes(candId)
        ? prev.filter((id) => id !== candId)
        : [...prev, candId]
    );
  }

  async function handleValiderSelection() {
    setValidating(true);
    setStatusMsg("");

    const allIds = candidatures.map((c) => c.id);
    const unselectedIds = allIds.filter((id) => !selectedIds.includes(id));

    if (selectedIds.length > 0) {
      const { error: errSel } = await supabase
        .from("candidatures")
        .update({ statut: "acceptee", publie_sur_accueil: true })
        .in("id", selectedIds);

      if (errSel) {
        setValidating(false);
        setStatusMsg("Erreur lors de la validation : " + errSel.message);
        return;
      }
    }

    if (unselectedIds.length > 0) {
      const { error: errUnsel } = await supabase
        .from("candidatures")
        .update({ publie_sur_accueil: false })
        .in("id", unselectedIds);

      if (errUnsel) {
        setValidating(false);
        setStatusMsg("Erreur mise à jour liste : " + errUnsel.message);
        return;
      }
    }

    setValidating(false);
    setStatusMsg(
      `Liste validée avec succès ! ${selectedIds.length} candidat(s) recruté(s) sont maintenant affichés publiquement sur l'accueil.`
    );
    await loadAdminData();
  }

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
    await loadAdminData();
  }

  const publishedCount = candidatures.filter(
    (c) => c.publie_sur_accueil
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

          <div className="flex flex-wrap gap-2">
            <Link
              href="/dashboard/recruteur"
              className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
            >
              Publier une offre
            </Link>
            <Link
              href="/"
              className="rounded-lg border border-blue-700 px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50"
            >
              Voir l&apos;accueil
            </Link>
          </div>
        </header>

        {statusMsg && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-900 shadow-sm">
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
              Candidatures reçues
            </p>
            <p className="mt-2 text-3xl font-extrabold text-gray-900">
              {candidatures.length}
            </p>
          </div>

          <div className="rounded-2xl bg-white p-5 shadow">
            <p className="text-xs font-bold uppercase text-gray-500">
              Recrutés publiés sur l&apos;accueil
            </p>
            <p className="mt-2 text-3xl font-extrabold text-emerald-700">
              {publishedCount}
            </p>
          </div>
        </section>

        {/* SECTION SÉLECTION DES CANDIDATS À RECRUTER */}
        <section className="rounded-2xl bg-white p-6 shadow space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-4">
            <div>
              <h2 className="text-xl font-bold text-gray-900">
                Sélection des candidats pour le recrutement ({candidatures.length})
              </h2>
              <p className="text-xs text-gray-600">
                Cliquez sur &laquo; Sélectionner &raquo; pour choisir les
                candidats retenus, puis cliquez sur &laquo; Valider &raquo; en
                bas pour publier la liste officielle sur l&apos;accueil.
              </p>
            </div>
            <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
              {selectedIds.length} sélectionné(s)
            </span>
          </div>

          {candidatures.length === 0 ? (
            <p className="text-sm text-gray-600">
              Aucune candidature reçue pour le moment.
            </p>
          ) : (
            <>
              <div className="space-y-3">
                {candidatures.map((cand, index) => {
                  const isSelected = selectedIds.includes(cand.id);
                  const refCode = `AKZ-${cand.candidat_id
                    .slice(0, 5)
                    .toUpperCase()}`;

                  return (
                    <div
                      key={cand.id}
                      className={`flex flex-col justify-between gap-4 rounded-xl border p-4 transition sm:flex-row sm:items-center ${
                        isSelected
                          ? "border-emerald-500 bg-emerald-50/40"
                          : "border-gray-200 bg-white"
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded bg-gray-800 px-2 py-0.5 text-xs font-bold text-white">
                            #{index + 1}
                          </span>
                          <p className="text-base font-bold text-gray-900">
                            {cand.candidat_profile?.full_name ||
                              "Candidat sans nom"}
                          </p>
                          <span className="rounded border border-gray-300 bg-gray-100 px-2 py-0.5 text-[11px] font-mono font-semibold text-gray-700">
                            Réf : {refCode}
                          </span>
                          {cand.publie_sur_accueil && (
                            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                              Publié sur l&apos;accueil
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-gray-700">
                          <strong>Poste demandé :</strong>{" "}
                          <span className="font-semibold text-blue-800">
                            {cand.offre_info?.titre || "Offre"}
                          </span>{" "}
                          ({cand.offre_info?.entreprise || "Entreprise"})
                        </p>

                        <p className="text-xs text-gray-700">
                          <strong>Ville :</strong>{" "}
                          {cand.candidat_profile?.city || "Non précisée"} •{" "}
                          <strong>Téléphone :</strong>{" "}
                          {cand.candidat_profile?.phone || "Non précisé"}
                        </p>

                        {cand.candidat_profile?.competences && (
                          <p className="text-xs text-gray-700">
                            <strong>Compétences :</strong>{" "}
                            {cand.candidat_profile.competences}
                          </p>
                        )}

                        {cand.cv_url && (
                          <p className="text-xs">
                            <a
                              href={cand.cv_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-semibold text-blue-700 underline"
                            >
                              Ouvrir CV / Portfolio
                            </a>
                          </p>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() => toggleSelection(cand.id)}
                          className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
                            isSelected
                              ? "bg-emerald-600 text-white hover:bg-emerald-700"
                              : "border border-blue-700 bg-white text-blue-700 hover:bg-blue-50"
                          }`}
                        >
                          {isSelected ? "Sélectionné ✓" : "Sélectionner"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t pt-4">
                <p className="text-xs text-gray-600">
                  Les candidats validés apparaîtront immédiatement sur la page
                  d&apos;accueil avec leur rang (1er, 2e, 3e...) et leurs
                  identifiants.
                </p>

                <button
                  type="button"
                  disabled={validating}
                  onClick={handleValiderSelection}
                  className="rounded-xl bg-emerald-600 px-6 py-3 text-sm font-extrabold text-white shadow hover:bg-emerald-700 disabled:opacity-50"
                >
                  {validating
                    ? "Validation en cours..."
                    : `Valider la liste (${selectedIds.length})`}
                </button>
              </div>
            </>
          )}
        </section>

        {/* SECTION GESTION DES OFFRES */}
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