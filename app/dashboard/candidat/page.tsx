"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../../../utils/supabase/client";

type ProfileData = {
  id: string;
  full_name: string;
  role: string;
  phone: string | null;
  city: string | null;
  competences?: string | null;
};

type OffreEmploi = {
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

type CandidatureItem = {
  id: string;
  offre_id: string;
  lettre_motivation?: string | null;
  cv_url?: string | null;
  statut: string;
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

export default function CandidatDashboardPage() {
  const router = useRouter();
  const supabase = createClient();

  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [offres, setOffres] = useState<OffreEmploi[]>([]);
  const [candidatures, setCandidatures] = useState<CandidatureItem[]>([]);

  // États pour modifier le profil candidat
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profName, setProfName] = useState("");
  const [profCity, setProfCity] = useState("");
  const [profPhone, setProfPhone] = useState("");
  const [profCompetences, setProfCompetences] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedVille, setSelectedVille] = useState("Toutes les villes");
  const [selectedOffreId, setSelectedOffreId] = useState<string | null>(null);
  const [motivation, setMotivation] = useState("");
  const [cvUrl, setCvUrl] = useState("");
  const [submittingId, setSubmittingId] = useState<string | null>(null);

  const [editingCandId, setEditingCandId] = useState<string | null>(null);
  const [editMotivation, setEditMotivation] = useState("");
  const [editCvUrl, setEditCvUrl] = useState("");
  const [savingCandId, setSavingCandId] = useState<string | null>(null);

  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(true);

  async function loadCandidatures(userId: string) {
    const { data } = await supabase
      .from("candidatures")
      .select("id, offre_id, lettre_motivation, cv_url, statut, created_at")
      .eq("candidat_id", userId)
      .order("created_at", { ascending: false });

    if (data) {
      setCandidatures(data);
    }
  }

  useEffect(() => {
    async function loadDashboard() {
      setLoading(true);
      setStatusMsg("");

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        router.push("/connexion");
        return;
      }

      const { data: profileData, error: profileError } = await supabase
        .from("profiles")
        .select("id, full_name, role, phone, city, competences")
        .eq("id", user.id)
        .maybeSingle();

      if (profileError || !profileData) {
        setStatusMsg(
          "Erreur lors du chargement du profil : " +
            (profileError?.message ?? "Profil introuvable.")
        );
        setLoading(false);
        return;
      }

      setProfile(profileData);
      setProfName(profileData.full_name || "");
      setProfCity(profileData.city || "Bujumbura");
      setProfPhone(profileData.phone || "");
      setProfCompetences(profileData.competences || "");

      const { data: offresData, error: offresError } = await supabase
        .from("offres_emploi")
        .select(
          "id, recruteur_id, titre, entreprise, ville, type_contrat, salaire, description, created_at"
        )
        .order("created_at", { ascending: false });

      if (!offresError && offresData) {
        setOffres(offresData);
      }

      await loadCandidatures(user.id);
      setLoading(false);
    }

    loadDashboard();
  }, [router, supabase]);

  async function handleSaveProfile(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!profile) return;

    setSavingProfile(true);
    setStatusMsg("");

    const updated = {
      full_name: profName.trim() || profile.full_name,
      city: profCity.trim() || null,
      phone: profPhone.trim() || null,
      competences: profCompetences.trim() || null,
    };

    const { error } = await supabase
      .from("profiles")
      .update(updated)
      .eq("id", profile.id);

    setSavingProfile(false);

    if (error) {
      setStatusMsg("Erreur mise à jour profil : " + error.message);
      return;
    }

    setProfile({ ...profile, ...updated });
    setIsEditingProfile(false);
    setStatusMsg("Votre profil a été mis à jour avec succès !");
  }

  async function handleConfirmPostuler(offreId: string) {
    if (!profile) return;
    setSubmittingId(offreId);
    setStatusMsg("");

    const { error } = await supabase.from("candidatures").insert({
      offre_id: offreId,
      candidat_id: profile.id,
      lettre_motivation: motivation.trim() || null,
      cv_url: normalizeUrl(cvUrl),
      statut: "en_attente",
    });

    setSubmittingId(null);

    if (error) {
      setStatusMsg("Erreur lors de la candidature : " + error.message);
      return;
    }

    setSelectedOffreId(null);
    setMotivation("");
    setCvUrl("");
    setStatusMsg("Candidature envoyée avec succès !");
    await loadCandidatures(profile.id);
  }

  function startEditMotivation(cand: CandidatureItem) {
    setEditingCandId(cand.id);
    setEditMotivation(cand.lettre_motivation ?? "");
    setEditCvUrl(cand.cv_url ?? "");
    setStatusMsg("");
  }

  async function handleSaveEditMotivation(candId: string) {
    if (!profile) return;
    setSavingCandId(candId);
    setStatusMsg("");

    const { error } = await supabase
      .from("candidatures")
      .update({
        lettre_motivation: editMotivation.trim() || null,
        cv_url: normalizeUrl(editCvUrl),
      })
      .eq("id", candId);

    setSavingCandId(null);

    if (error) {
      setStatusMsg("Erreur lors de la modification : " + error.message);
      return;
    }

    setEditingCandId(null);
    setStatusMsg("Candidature mise à jour avec succès !");
    await loadCandidatures(profile.id);
  }

  async function handleDeconnexion() {
    await supabase.auth.signOut();
    router.push("/connexion");
    router.refresh();
  }

  const filteredOffres = offres.filter((offre) => {
    const matchesVille =
      selectedVille === "Toutes les villes" ||
      (offre.ville ?? "").toLowerCase().includes(selectedVille.toLowerCase());

    const q = searchQuery.trim().toLowerCase();
    if (!q) return matchesVille;

    const matchesQuery =
      offre.titre.toLowerCase().includes(q) ||
      offre.entreprise.toLowerCase().includes(q) ||
      (offre.ville ?? "").toLowerCase().includes(q) ||
      (offre.type_contrat ?? "").toLowerCase().includes(q) ||
      offre.description.toLowerCase().includes(q);

    return matchesVille && matchesQuery;
  });

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-gray-100 px-4">
        <p className="font-medium text-gray-700">
          Chargement de votre espace...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-100 px-4 py-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <header className="rounded-2xl bg-white p-6 shadow space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-blue-700">
                AKAZI BURUNDI
              </p>
              <h1 className="text-2xl font-bold text-gray-900">
                Bienvenue, {profile?.full_name || "Candidat"}
              </h1>
              <p className="text-sm text-gray-600">
                Ville : {profile?.city || "Non précisée"} • Téléphone :{" "}
                {profile?.phone || "Non précisé"} • Rôle : {profile?.role}
              </p>
              {profile?.competences && (
                <p className="mt-1 text-xs text-gray-500">
                  Compétences : {profile.competences}
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setIsEditingProfile(!isEditingProfile)}
                className="rounded-lg border border-blue-700 px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50"
              >
                {isEditingProfile ? "Fermer le profil" : "Modifier mon profil"}
              </button>

              <button
                onClick={handleDeconnexion}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
              >
                Se déconnecter
              </button>
            </div>
          </div>

          {isEditingProfile && (
            <form
              onSubmit={handleSaveProfile}
              className="space-y-3 rounded-xl border border-blue-200 bg-blue-50/40 p-4"
            >
              <p className="text-sm font-bold text-blue-900">
                Mettre à jour mes informations candidat
              </p>
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-gray-700">
                    Nom et Prénom
                  </label>
                  <input
                    type="text"
                    required
                    value={profName}
                    onChange={(e) => setProfName(e.target.value)}
                    className="w-full rounded-lg border bg-white p-2 text-sm text-gray-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-gray-700">
                    Ville / Province
                  </label>
                  <input
                    type="text"
                    value={profCity}
                    onChange={(e) => setProfCity(e.target.value)}
                    placeholder="Ex : Bujumbura"
                    className="w-full rounded-lg border bg-white p-2 text-sm text-gray-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-gray-700">
                    Téléphone
                  </label>
                  <input
                    type="text"
                    value={profPhone}
                    onChange={(e) => setProfPhone(e.target.value)}
                    placeholder="Ex : +257 69 00 00 00"
                    className="w-full rounded-lg border bg-white p-2 text-sm text-gray-900"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700">
                  Compétences / Diplôme (visibles par les recruteurs)
                </label>
                <input
                  type="text"
                  value={profCompetences}
                  onChange={(e) => setProfCompetences(e.target.value)}
                  placeholder="Ex : React, Next.js, Flutter, Réseaux, Comptabilité..."
                  className="w-full rounded-lg border bg-white p-2 text-sm text-gray-900"
                />
              </div>
              <button
                type="submit"
                disabled={savingProfile}
                className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
              >
                {savingProfile ? "Enregistrement..." : "Enregistrer mon profil"}
              </button>
            </form>
          )}
        </header>

        {statusMsg && (
          <div className="rounded-xl bg-blue-50 p-4 text-sm text-blue-900 shadow-sm">
            {statusMsg}
          </div>
        )}

        <section className="rounded-2xl bg-white p-6 shadow">
          <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <h2 className="text-xl font-bold text-gray-900">
              Offres d&apos;emploi disponibles ({filteredOffres.length})
            </h2>

            <div className="flex flex-col gap-2 sm:flex-row">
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

              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher poste, entreprise..."
                className="w-full rounded-lg border px-3 py-2 text-sm text-gray-900 sm:w-64"
              />
            </div>
          </div>

          {filteredOffres.length === 0 ? (
            <p className="text-sm text-gray-600">
              Aucune offre d&apos;emploi trouvée.
            </p>
          ) : (
            <div className="space-y-4">
              {filteredOffres.map((offre) => {
                const existingCand = candidatures.find(
                  (c) => c.offre_id === offre.id
                );
                const isFormOpen = selectedOffreId === offre.id;
                const isEditingThisCand =
                  existingCand && editingCandId === existingCand.id;

                return (
                  <div key={offre.id} className="rounded-xl border p-5">
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-lg font-bold text-blue-800">
                            <span className="font-semibold text-gray-700">
                              Titre du poste :{" "}
                            </span>
                            {offre.titre}
                          </p>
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

                      <div className="flex flex-col items-start gap-2 sm:items-end">
                        {existingCand && (
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${
                              existingCand.statut === "acceptee"
                                ? "bg-green-100 text-green-800"
                                : existingCand.statut === "refusee"
                                  ? "bg-red-100 text-red-800"
                                  : "bg-yellow-100 text-yellow-800"
                            }`}
                          >
                            {existingCand.statut === "acceptee"
                              ? "Acceptée"
                              : existingCand.statut === "refusee"
                                ? "Refusée"
                                : "En attente"}
                          </span>
                        )}

                        {existingCand ? (
                          <button
                            disabled
                            className="rounded-lg bg-gray-400 px-4 py-2 text-sm font-semibold text-white"
                          >
                            Déjà postulé
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedOffreId(isFormOpen ? null : offre.id);
                              setMotivation("");
                              setCvUrl("");
                            }}
                            className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
                          >
                            {isFormOpen ? "Annuler" : "Postuler"}
                          </button>
                        )}
                      </div>
                    </div>

                    {existingCand && (
                      <div className="mt-4 border-t pt-3">
                        {isEditingThisCand ? (
                          <div className="space-y-2.5 rounded-lg border border-amber-200 bg-amber-50/50 p-3">
                            <p className="text-xs font-bold uppercase tracking-wide text-amber-900">
                              Modifier ma candidature
                            </p>
                            <div>
                              <label className="mb-1 block text-xs font-semibold text-gray-700">
                                Lien CV / Portfolio
                              </label>
                              <input
                                type="text"
                                value={editCvUrl}
                                onChange={(e) => setEditCvUrl(e.target.value)}
                                placeholder="https://drive.google.com/... ou https://github.com/..."
                                className="w-full rounded-lg border bg-white p-2 text-sm text-gray-900"
                              />
                            </div>
                            <div>
                              <label className="mb-1 block text-xs font-semibold text-gray-700">
                                Lettre de motivation
                              </label>
                              <textarea
                                rows={3}
                                value={editMotivation}
                                onChange={(e) => setEditMotivation(e.target.value)}
                                placeholder="Corrigez votre lettre de motivation..."
                                className="w-full rounded-lg border bg-white p-2.5 text-sm text-gray-900"
                              />
                            </div>
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                disabled={savingCandId === existingCand.id}
                                onClick={() =>
                                  handleSaveEditMotivation(existingCand.id)
                                }
                                className="rounded-lg bg-green-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-green-700 disabled:opacity-50"
                              >
                                {savingCandId === existingCand.id
                                  ? "Enregistrement..."
                                  : "Enregistrer"}
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingCandId(null)}
                                className="rounded-lg border border-gray-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-100"
                              >
                                Annuler
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
                            <div className="flex-1 space-y-2">
                              <div>
                                <p className="mb-1 text-xs font-bold uppercase tracking-wide text-gray-700">
                                  Lettre de motivation
                                </p>
                                <p className="whitespace-pre-line rounded border bg-gray-50 px-3 py-2 text-xs text-gray-800">
                                  {existingCand.lettre_motivation ||
                                    "Aucune lettre de motivation renseignée."}
                                </p>
                              </div>

                              {existingCand.cv_url && (
                                <p className="text-xs text-gray-700">
                                  <strong className="text-gray-700">
                                    CV / Portfolio :{" "}
                                  </strong>
                                  <a
                                    href={existingCand.cv_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="font-semibold text-blue-700 underline hover:text-blue-900"
                                  >
                                    {existingCand.cv_url}
                                  </a>
                                </p>
                              )}
                            </div>

                            {existingCand.statut === "en_attente" && (
                              <button
                                type="button"
                                onClick={() => startEditMotivation(existingCand)}
                                className="mt-1 rounded-lg bg-amber-100 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-200 sm:mt-5"
                              >
                                Modifier ma lettre
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {isFormOpen && !existingCand && (
                      <div className="mt-4 border-t pt-3 space-y-3">
                        <div>
                          <label className="block text-sm font-medium text-gray-700">
                            Lien CV / Portfolio (Google Drive, GitHub, LinkedIn...) — facultatif
                          </label>
                          <input
                            type="text"
                            value={cvUrl}
                            onChange={(e) => setCvUrl(e.target.value)}
                            placeholder="Ex : https://drive.google.com/... ou https://github.com/..."
                            className="mt-1 w-full rounded-lg border p-2.5 text-sm text-gray-900"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700">
                            Lettre de motivation (facultatif)
                          </label>
                          <textarea
                            rows={3}
                            value={motivation}
                            onChange={(e) => setMotivation(e.target.value)}
                            placeholder="Expliquez brièvement pourquoi vous êtes le bon candidat..."
                            className="mt-1 w-full rounded-lg border p-2.5 text-sm text-gray-900"
                          />
                        </div>

                        <button
                          type="button"
                          disabled={submittingId === offre.id}
                          onClick={() => handleConfirmPostuler(offre.id)}
                          className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-50"
                        >
                          {submittingId === offre.id
                            ? "Envoi en cours..."
                            : "Envoyer ma candidature"}
                        </button>
                      </div>
                    )}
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