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
  ville: string;
  type_contrat?: string | null;
  salaire?: string | null;
  description: string;
  created_at?: string;
};

type CandidatureRow = {
  id: string;
  offre_id: string;
  candidat_id: string;
  lettre_motivation?: string | null;
  cv_url?: string | null;
  statut: string;
  created_at?: string;
  candidat_profile?: {
    full_name: string | null;
    phone: string | null;
    city: string | null;
    competences?: string | null;
  } | null;
};

const CONTRAT_OPTIONS = [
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

export default function RecruteurDashboardPage() {
  const router = useRouter();
  const supabase = createClient();

  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [offres, setOffres] = useState<OffreEmploi[]>([]);
  const [candidatures, setCandidatures] = useState<CandidatureRow[]>([]);

  // États pour modifier le profil recruteur
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profName, setProfName] = useState("");
  const [profCity, setProfCity] = useState("");
  const [profPhone, setProfPhone] = useState("");
  const [profBio, setProfBio] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  // Formulaire de création d'offre
  const [titre, setTitre] = useState("");
  const [entreprise, setEntreprise] = useState("");
  const [ville, setVille] = useState("Bujumbura");
  const [typeContrat, setTypeContrat] = useState("Temps plein");
  const [salaire, setSalaire] = useState("");
  const [description, setDescription] = useState("");

  // États pour la modification d'une offre existante
  const [editingOffreId, setEditingOffreId] = useState<string | null>(null);
  const [editTitre, setEditTitre] = useState("");
  const [editEntreprise, setEditEntreprise] = useState("");
  const [editVille, setEditVille] = useState("");
  const [editTypeContrat, setEditTypeContrat] = useState("Temps plein");
  const [editSalaire, setEditSalaire] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [savingEditId, setSavingEditId] = useState<string | null>(null);

  const [statusMsg, setStatusMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [deletingOffreId, setDeletingOffreId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  async function loadRecruteurData(userId: string) {
    const { data: offresData, error: offresError } = await supabase
      .from("offres_emploi")
      .select(
        "id, recruteur_id, titre, entreprise, ville, type_contrat, salaire, description, created_at"
      )
      .eq("recruteur_id", userId)
      .order("created_at", { ascending: false });

    if (offresError) {
      setStatusMsg("Erreur chargement des offres : " + offresError.message);
      setOffres([]);
      setCandidatures([]);
      return;
    }

    const listOffres = offresData ?? [];
    setOffres(listOffres);

    if (listOffres.length === 0) {
      setCandidatures([]);
      return;
    }

    const offreIds = listOffres.map((o) => o.id);

    const { data: candData, error: candError } = await supabase
      .from("candidatures")
      .select(
        "id, offre_id, candidat_id, lettre_motivation, cv_url, statut, created_at"
      )
      .in("offre_id", offreIds)
      .order("created_at", { ascending: false });

    if (candError) {
      setStatusMsg("Erreur chargement des candidatures : " + candError.message);
      setCandidatures([]);
      return;
    }

    const rawCands = candData ?? [];
    if (rawCands.length === 0) {
      setCandidatures([]);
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

    const enriched: CandidatureRow[] = rawCands.map((c) => ({
      ...c,
      candidat_profile: profileMap.get(c.candidat_id) ?? null,
    }));

    setCandidatures(enriched);
  }

  useEffect(() => {
    async function initPage() {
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
      setProfBio(profileData.competences || "");

      if (profileData.city) {
        setVille(profileData.city);
      }

      await loadRecruteurData(user.id);
      setLoading(false);
    }

    initPage();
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
      competences: profBio.trim() || null,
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
    if (updated.city) setVille(updated.city);
    setIsEditingProfile(false);
    setStatusMsg("Profil mis à jour avec succès !");
  }

  async function handleCreerOffre(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!profile) return;

    setStatusMsg("");
    setSubmitting(true);

    const { error } = await supabase.from("offres_emploi").insert({
      recruteur_id: profile.id,
      titre: titre.trim(),
      entreprise: entreprise.trim(),
      ville: ville.trim() || profile.city || "Bujumbura",
      type_contrat: typeContrat,
      salaire: salaire.trim() || null,
      description: description.trim(),
    });

    setSubmitting(false);

    if (error) {
      setStatusMsg("Erreur lors de la publication : " + error.message);
      return;
    }

    setTitre("");
    setEntreprise("");
    setVille(profile.city || "Bujumbura");
    setTypeContrat("Temps plein");
    setSalaire("");
    setDescription("");
    setStatusMsg("Offre d'emploi publiée avec succès !");
    await loadRecruteurData(profile.id);
  }

  function startEditOffre(offre: OffreEmploi) {
    setEditingOffreId(offre.id);
    setEditTitre(offre.titre);
    setEditEntreprise(offre.entreprise);
    setEditVille(offre.ville);
    setEditTypeContrat(offre.type_contrat || "Temps plein");
    setEditSalaire(offre.salaire || "");
    setEditDescription(offre.description);
    setStatusMsg("");
  }

  function cancelEditOffre() {
    setEditingOffreId(null);
  }

  async function handleSaveEditOffre(
    e: FormEvent<HTMLFormElement>,
    offreId: string
  ) {
    e.preventDefault();
    if (!profile) return;

    setSavingEditId(offreId);
    setStatusMsg("");

    const { error } = await supabase
      .from("offres_emploi")
      .update({
        titre: editTitre.trim(),
        entreprise: editEntreprise.trim(),
        ville: editVille.trim() || profile.city || "Bujumbura",
        type_contrat: editTypeContrat,
        salaire: editSalaire.trim() || null,
        description: editDescription.trim(),
      })
      .eq("id", offreId);

    setSavingEditId(null);

    if (error) {
      setStatusMsg("Erreur lors de la modification : " + error.message);
      return;
    }

    setEditingOffreId(null);
    setStatusMsg("Offre modifiée avec succès !");
    await loadRecruteurData(profile.id);
  }

  async function handleSupprimerOffre(offreId: string) {
    if (!profile) return;
    const confirmed = window.confirm(
      "Voulez-vous vraiment supprimer cette offre d'emploi ?"
    );
    if (!confirmed) return;

    setDeletingOffreId(offreId);
    setStatusMsg("");

    const { error } = await supabase
      .from("offres_emploi")
      .delete()
      .eq("id", offreId);

    setDeletingOffreId(null);

    if (error) {
      setStatusMsg("Erreur lors de la suppression : " + error.message);
      return;
    }

    setStatusMsg("Offre supprimée avec succès.");
    await loadRecruteurData(profile.id);
  }

  async function handleChangeStatut(
    candidatureId: string,
    nouveauStatut: "acceptee" | "refusee"
  ) {
    if (!profile) return;
    setUpdatingId(candidatureId);
    setStatusMsg("");

    const { error } = await supabase
      .from("candidatures")
      .update({ statut: nouveauStatut })
      .eq("id", candidatureId);

    setUpdatingId(null);

    if (error) {
      setStatusMsg("Erreur lors de la mise à jour : " + error.message);
      return;
    }

    setStatusMsg(
      nouveauStatut === "acceptee"
        ? "Candidature acceptée avec succès !"
        : "Candidature refusée."
    );
    await loadRecruteurData(profile.id);
  }

  async function handleDeconnexion() {
    await supabase.auth.signOut();
    router.push("/connexion");
    router.refresh();
  }

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-gray-100 px-4">
        <p className="font-medium text-gray-700">
          Chargement de l&apos;espace recruteur...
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
                Espace Recruteur — {profile?.full_name || "Recruteur"}
              </h1>
              <p className="text-sm text-gray-600">
                Ville : {profile?.city || "Non précisée"} • Téléphone :{" "}
                {profile?.phone || "Non précisé"} • Rôle : {profile?.role}
              </p>
              {profile?.competences && (
                <p className="mt-1 text-xs text-gray-500">
                  Organisation / Secteur : {profile.competences}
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
                Mettre à jour mes informations recruteur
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
                  Entreprise / Secteur d&apos;activité
                </label>
                <input
                  type="text"
                  value={profBio}
                  onChange={(e) => setProfBio(e.target.value)}
                  placeholder="Ex : Technologie & Développement Web, Bujumbura"
                  className="w-full rounded-lg border bg-white p-2 text-sm text-gray-900"
                />
              </div>
              <button
                type="submit"
                disabled={savingProfile}
                className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
              >
                {savingProfile ? "Enregistrement..." : "Enregistrer le profil"}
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
          <h2 className="mb-4 text-xl font-bold text-gray-900">
            Publier une nouvelle offre d&apos;emploi
          </h2>

          <form onSubmit={handleCreerOffre} className="space-y-4">
            <div>
              <label className="mb-1 block font-medium text-gray-700">
                Titre du poste
              </label>
              <input
                type="text"
                required
                value={titre}
                onChange={(e) => setTitre(e.target.value)}
                placeholder="Ex : Développeur Web Junior"
                className="w-full rounded-lg border p-3 text-gray-900"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-medium text-gray-700">
                  Entreprise / Organisation
                </label>
                <input
                  type="text"
                  required
                  value={entreprise}
                  onChange={(e) => setEntreprise(e.target.value)}
                  placeholder="Ex : Akazi Burundi"
                  className="w-full rounded-lg border p-3 text-gray-900"
                />
              </div>

              <div>
                <label className="mb-1 block font-medium text-gray-700">
                  Ville / Province
                </label>
                <input
                  type="text"
                  required
                  value={ville}
                  onChange={(e) => setVille(e.target.value)}
                  placeholder="Ex : Bujumbura"
                  className="w-full rounded-lg border p-3 text-gray-900"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-medium text-gray-700">
                  Type de contrat
                </label>
                <select
                  value={typeContrat}
                  onChange={(e) => setTypeContrat(e.target.value)}
                  className="w-full rounded-lg border bg-white p-3 text-gray-900"
                >
                  {CONTRAT_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block font-medium text-gray-700">
                  Salaire (FBU) — facultatif
                </label>
                <input
                  type="text"
                  value={salaire}
                  onChange={(e) => setSalaire(e.target.value)}
                  placeholder="Ex : 450 000 FBU / mois ou À négocier"
                  className="w-full rounded-lg border p-3 text-gray-900"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block font-medium text-gray-700">
                Description du poste
              </label>
              <textarea
                rows={4}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Décrivez les missions, compétences demandées et conditions..."
                className="w-full rounded-lg border p-3 text-gray-900"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-blue-700 px-6 py-3 font-bold text-white hover:bg-blue-800 disabled:opacity-50"
            >
              {submitting ? "Publication en cours..." : "Publier l'offre"}
            </button>
          </form>
        </section>

        <section className="rounded-2xl bg-white p-6 shadow">
          <h2 className="mb-4 text-xl font-bold text-gray-900">
            Mes offres publiées ({offres.length})
          </h2>

          {offres.length === 0 ? (
            <p className="text-sm text-gray-600">
              Vous n&apos;avez encore publié aucune offre.
            </p>
          ) : (
            <div className="space-y-4">
              {offres.map((offre) => {
                const offreCandidatures = candidatures.filter(
                  (c) => c.offre_id === offre.id
                );
                const isEditing = editingOffreId === offre.id;

                return (
                  <div key={offre.id} className="rounded-xl border p-5">
                    {isEditing ? (
                      <form
                        onSubmit={(e) => handleSaveEditOffre(e, offre.id)}
                        className="space-y-3 rounded-lg border border-blue-200 bg-blue-50/50 p-4"
                      >
                        <p className="text-sm font-bold text-blue-900">
                          Modifier l&apos;offre d&apos;emploi
                        </p>

                        <div>
                          <label className="mb-1 block text-xs font-semibold text-gray-700">
                            Titre du poste
                          </label>
                          <input
                            type="text"
                            required
                            value={editTitre}
                            onChange={(e) => setEditTitre(e.target.value)}
                            className="w-full rounded-lg border bg-white p-2.5 text-sm text-gray-900"
                          />
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2">
                          <div>
                            <label className="mb-1 block text-xs font-semibold text-gray-700">
                              Entreprise / Organisation
                            </label>
                            <input
                              type="text"
                              required
                              value={editEntreprise}
                              onChange={(e) => setEditEntreprise(e.target.value)}
                              className="w-full rounded-lg border bg-white p-2.5 text-sm text-gray-900"
                            />
                          </div>

                          <div>
                            <label className="mb-1 block text-xs font-semibold text-gray-700">
                              Ville / Province
                            </label>
                            <input
                              type="text"
                              required
                              value={editVille}
                              onChange={(e) => setEditVille(e.target.value)}
                              className="w-full rounded-lg border bg-white p-2.5 text-sm text-gray-900"
                            />
                          </div>
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2">
                          <div>
                            <label className="mb-1 block text-xs font-semibold text-gray-700">
                              Type de contrat
                            </label>
                            <select
                              value={editTypeContrat}
                              onChange={(e) =>
                                setEditTypeContrat(e.target.value)
                              }
                              className="w-full rounded-lg border bg-white p-2.5 text-sm text-gray-900"
                            >
                              {CONTRAT_OPTIONS.map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="mb-1 block text-xs font-semibold text-gray-700">
                              Salaire (FBU)
                            </label>
                            <input
                              type="text"
                              value={editSalaire}
                              onChange={(e) => setEditSalaire(e.target.value)}
                              placeholder="Ex : 450 000 FBU / mois"
                              className="w-full rounded-lg border bg-white p-2.5 text-sm text-gray-900"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-semibold text-gray-700">
                            Description du poste
                          </label>
                          <textarea
                            rows={3}
                            required
                            value={editDescription}
                            onChange={(e) => setEditDescription(e.target.value)}
                            className="w-full rounded-lg border bg-white p-2.5 text-sm text-gray-900"
                          />
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <button
                            type="submit"
                            disabled={savingEditId === offre.id}
                            className="rounded-lg bg-green-600 px-4 py-2 text-xs font-semibold text-white hover:bg-green-700 disabled:opacity-50"
                          >
                            {savingEditId === offre.id
                              ? "Enregistrement..."
                              : "Enregistrer les modifications"}
                          </button>

                          <button
                            type="button"
                            onClick={cancelEditOffre}
                            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-100"
                          >
                            Annuler
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div className="flex flex-wrap items-start justify-between gap-2">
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
                            {offre.ville}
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

                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-800">
                            {offreCandidatures.length} candidature(s)
                          </span>

                          <button
                            type="button"
                            onClick={() => startEditOffre(offre)}
                            className="rounded-lg bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-200"
                          >
                            Modifier
                          </button>

                          <button
                            type="button"
                            disabled={deletingOffreId === offre.id}
                            onClick={() => handleSupprimerOffre(offre.id)}
                            className="rounded-lg bg-red-100 px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-200 disabled:opacity-50"
                          >
                            {deletingOffreId === offre.id
                              ? "Suppression..."
                              : "Supprimer"}
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="mt-4 border-t pt-3">
                      <p className="mb-2 text-xs font-bold uppercase text-gray-500">
                        Candidats ayant postulé
                      </p>

                      {offreCandidatures.length === 0 ? (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-500">
                          <span>
                            Aucune candidature reçue sur cette offre pour le moment.
                          </span>
                          <div className="flex items-center gap-2 opacity-60">
                            <span className="rounded bg-green-600 px-2.5 py-1 font-semibold text-white">
                              Accepter
                            </span>
                            <span className="rounded bg-red-600 px-2.5 py-1 font-semibold text-white">
                              Refuser
                            </span>
                          </div>
                        </div>
                      ) : (
                        <ul className="space-y-3">
                          {offreCandidatures.map((cand) => (
                            <li
                              key={cand.id}
                              className="flex flex-col justify-between gap-3 rounded-lg border bg-gray-50 p-3.5 text-sm sm:flex-row sm:items-center"
                            >
                              <div className="flex-1 space-y-1.5">
                                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-gray-900">
                                  <span>
                                    <strong className="text-gray-700">
                                      Nom et Prénom :{" "}
                                    </strong>
                                    <span className="font-semibold">
                                      {cand.candidat_profile?.full_name ??
                                        "Non précisé"}
                                    </span>
                                  </span>
                                  <span>
                                    <strong className="text-gray-700">
                                      Ville :{" "}
                                    </strong>
                                    {cand.candidat_profile?.city ??
                                      "Non précisée"}
                                  </span>
                                  <span>
                                    <strong className="text-gray-700">
                                      Téléphone :{" "}
                                    </strong>
                                    {cand.candidat_profile?.phone ??
                                      "Non précisé"}
                                  </span>
                                </div>

                                {cand.candidat_profile?.competences && (
                                  <p className="text-xs text-gray-700">
                                    <strong className="text-gray-700">
                                      Compétences :{" "}
                                    </strong>
                                    {cand.candidat_profile.competences}
                                  </p>
                                )}

                                {cand.cv_url && (
                                  <p className="text-xs text-gray-800">
                                    <strong className="text-gray-700">
                                      CV / Portfolio :{" "}
                                    </strong>
                                    <a
                                      href={cand.cv_url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="font-semibold text-blue-700 underline hover:text-blue-900"
                                    >
                                      Ouvrir le lien du CV / Portfolio
                                    </a>
                                  </p>
                                )}

                                {cand.lettre_motivation && (
                                  <div className="mt-2">
                                    <p className="mb-1 text-xs font-bold uppercase tracking-wide text-gray-700">
                                      Lettre de motivation
                                    </p>
                                    <p className="whitespace-pre-line rounded border bg-white px-3 py-2 text-xs text-gray-800">
                                      {cand.lettre_motivation}
                                    </p>
                                  </div>
                                )}
                              </div>

                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={`rounded px-2.5 py-1 text-xs font-semibold ${
                                    cand.statut === "acceptee"
                                      ? "bg-green-100 text-green-800"
                                      : cand.statut === "refusee"
                                        ? "bg-red-100 text-red-800"
                                        : "bg-yellow-100 text-yellow-800"
                                  }`}
                                >
                                  {cand.statut === "acceptee"
                                    ? "Acceptée"
                                    : cand.statut === "refusee"
                                      ? "Refusée"
                                      : "En attente"}
                                </span>

                                <button
                                  type="button"
                                  disabled={
                                    updatingId === cand.id ||
                                    cand.statut === "acceptee"
                                  }
                                  onClick={() =>
                                    handleChangeStatut(cand.id, "acceptee")
                                  }
                                  className="rounded bg-green-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-green-700 disabled:opacity-40"
                                >
                                  Accepter
                                </button>

                                <button
                                  type="button"
                                  disabled={
                                    updatingId === cand.id ||
                                    cand.statut === "refusee"
                                  }
                                  onClick={() =>
                                    handleChangeStatut(cand.id, "refusee")
                                  }
                                  className="rounded bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-40"
                                >
                                  Refuser
                                </button>
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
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