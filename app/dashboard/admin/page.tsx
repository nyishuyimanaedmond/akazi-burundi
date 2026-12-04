"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { createClient } from "../../../utils/supabase/client";

const ADMIN_EMAIL = "nyishuyimanaedmond3@gmail.com";

type CandidatureRow = {
  id: string;
  offre_id: string;
  candidat_id: string;
  cv_url?: string | null;
  lettre_motivation?: string | null;
  statut: string;
  publie_sur_accueil?: boolean | null;
  rang?: number | null;
  reference_dossier?: string | null;
  created_at?: string;
};

type ProfileInfo = {
  id: string;
  full_name?: string | null;
  phone?: string | null;
  city?: string | null;
  competences?: string | null;
};

type OffreInfo = {
  id: string;
  titre: string;
  entreprise: string;
  ville?: string | null;
};

type EnrichedCandidature = CandidatureRow & {
  candidat_nom: string;
  candidat_tel: string;
  candidat_ville: string;
  candidat_competences: string;
  offre_titre: string;
  entreprise: string;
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
  const supabase = createClient();

  const [checkingAuth, setCheckingAuth] = useState(true);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [loginEmail, setLoginEmail] = useState(ADMIN_EMAIL);
  const [loginPassword, setLoginPassword] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");

  const [candidatures, setCandidatures] = useState<EnrichedCandidature[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("tous");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");

  const isAdmin =
    Boolean(userEmail) && userEmail!.toLowerCase() === ADMIN_EMAIL.toLowerCase();

  async function loadAllCandidatures() {
    setLoadingData(true);
    setNotice("");

    const [{ data: candData, error: candError }, { data: profData }, { data: offreData }] =
      await Promise.all([
        supabase
          .from("candidatures")
          .select("*")
          .order("created_at", { ascending: false }),
        supabase
          .from("profiles")
          .select("id, full_name, phone, city, competences"),
        supabase
          .from("offres_emploi")
          .select("id, titre, entreprise, ville"),
      ]);

    if (candError) {
      setNotice("Erreur de chargement des candidatures : " + candError.message);
      setLoadingData(false);
      return;
    }

    const profileMap = new Map<string, ProfileInfo>();
    (profData ?? []).forEach((p: ProfileInfo) => profileMap.set(p.id, p));

    const offreMap = new Map<string, OffreInfo>();
    (offreData ?? []).forEach((o: OffreInfo) => offreMap.set(o.id, o));

    const merged: EnrichedCandidature[] = (candData ?? []).map(
      (c: CandidatureRow) => {
        const prof = profileMap.get(c.candidat_id);
        const offre = offreMap.get(c.offre_id);
        return {
          ...c,
          candidat_nom: prof?.full_name || "Candidat sans nom",
          candidat_tel: prof?.phone || "Non renseignÃ©",
          candidat_ville: prof?.city || offre?.ville || "Burundi",
          candidat_competences: prof?.competences || "",
          offre_titre: offre?.titre || "Offre d'emploi",
          entreprise: offre?.entreprise || "Entreprise",
        };
      }
    );

    setCandidatures(merged);
    setLoadingData(false);
  }

  useEffect(() => {
    async function initSession() {
      const { data } = await supabase.auth.getUser();
      const email = data?.user?.email ?? null;
      setUserEmail(email);
      setCheckingAuth(false);

      if (email && email.toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
        await loadAllCandidatures();
      }
    }

    initSession();
  }, [supabase]);

  async function handleAdminLogin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError("");

    if (loginEmail.trim().toLowerCase() !== ADMIN_EMAIL.toLowerCase()) {
      setAuthLoading(false);
      setAuthError(
        `AccÃ¨s rÃ©servÃ© exclusivement Ã  ${ADMIN_EMAIL}.`
      );
      return;
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: loginEmail.trim(),
      password: loginPassword,
    });

    setAuthLoading(false);

    if (error) {
      setAuthError("Connexion refusÃ©e : " + error.message);
      return;
    }

    const signedEmail = data?.user?.email ?? null;
    setUserEmail(signedEmail);

    if (signedEmail && signedEmail.toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
      await loadAllCandidatures();
    } else {
      setAuthError(`AccÃ¨s rÃ©servÃ© Ã  ${ADMIN_EMAIL}.`);
    }
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    setUserEmail(null);
    setCandidatures([]);
  }

  async function handleUpdateStatut(
    item: EnrichedCandidature,
    nextStatut: "acceptee" | "refusee" | "en_attente"
  ) {
    if (!isAdmin) return;
    setBusyId(item.id);
    setNotice("");

    const shouldPublish = nextStatut === "acceptee" ? item.publie_sur_accueil ?? false : false;
    const refCode =
      item.reference_dossier ||
      `AKZ-${item.id.slice(0, 6).toUpperCase()}`;

    const { error } = await supabase
      .from("candidatures")
      .update({
        statut: nextStatut,
        publie_sur_accueil: shouldPublish,
        reference_dossier: refCode,
      })
      .eq("id", item.id);

    setBusyId(null);

    if (error) {
      setNotice("Impossible de mettre Ã  jour le statut : " + error.message);
      return;
    }

    setCandidatures((prev) =>
      prev.map((row) =>
        row.id === item.id
          ? {
              ...row,
              statut: nextStatut,
              publie_sur_accueil: shouldPublish,
              reference_dossier: refCode,
            }
          : row
      )
    );

    setNotice(
      nextStatut === "acceptee"
        ? `Candidature de ${item.candidat_nom} acceptÃ©e.`
        : `Candidature de ${item.candidat_nom} marquÃ©e comme refusÃ©e.`
    );
  }

  async function handleTogglePublish(item: EnrichedCandidature) {
    if (!isAdmin) return;
    setBusyId(item.id);
    setNotice("");

    const nextPublished = !Boolean(item.publie_sur_accueil);
    const nextStatut = nextPublished ? "acceptee" : item.statut;
    const nextRang =
      nextPublished && !item.rang
        ? candidatures.filter((c) => c.publie_sur_accueil).length + 1
        : item.rang ?? null;
    const refCode =
      item.reference_dossier ||
      `AKZ-${item.id.slice(0, 6).toUpperCase()}`;

    const { error } = await supabase
      .from("candidatures")
      .update({
        statut: nextStatut,
        publie_sur_accueil: nextPublished,
        rang: nextRang,
        reference_dossier: refCode,
      })
      .eq("id", item.id);

    setBusyId(null);

    if (error) {
      setNotice("Erreur de publication sur l'accueil : " + error.message);
      return;
    }

    setCandidatures((prev) =>
      prev.map((row) =>
        row.id === item.id
          ? {
              ...row,
              statut: nextStatut,
              publie_sur_accueil: nextPublished,
              rang: nextRang,
              reference_dossier: refCode,
            }
          : row
      )
    );

    setNotice(
      nextPublished
        ? `${item.candidat_nom} est maintenant visible dans la liste officielle sur l'accueil.`
        : `${item.candidat_nom} a Ã©tÃ© retirÃ© de la liste officielle sur l'accueil.`
    );
  }

  async function handleDeleteCandidature(item: EnrichedCandidature) {
    if (!isAdmin) return;
    setBusyId(item.id);
    setNotice("");

    const { error } = await supabase
      .from("candidatures")
      .delete()
      .eq("id", item.id);

    setBusyId(null);

    if (error) {
      setNotice("Erreur lors de la suppression : " + error.message);
      return;
    }

    setCandidatures((prev) => prev.filter((row) => row.id !== item.id));
    setNotice(`La candidature de ${item.candidat_nom} a Ã©tÃ© supprimÃ©e.`);
  }

  const filteredList = useMemo(() => {
    const q = search.trim().toLowerCase();
    return candidatures.filter((c) => {
      const matchesStatus =
        statusFilter === "tous" || c.statut === statusFilter;
      const matchesQuery =
        !q ||
        c.candidat_nom.toLowerCase().includes(q) ||
        c.candidat_tel.toLowerCase().includes(q) ||
        c.offre_titre.toLowerCase().includes(q) ||
        c.entreprise.toLowerCase().includes(q) ||
        c.candidat_ville.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [candidatures, search, statusFilter]);

  if (checkingAuth) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-10">
        <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-600">
          VÃ©rification des droits d&apos;administration...
        </div>
      </main>
    );
  }

  if (!isAdmin) {
    return (
      <main className="mx-auto max-w-lg px-4 py-10">
        <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8 space-y-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-amber-700">
              ACCÃˆS PRIVÃ‰ â€¢ ADMINISTRATEUR
            </p>
            <h1 className="mt-1 text-2xl font-extrabold text-gray-900">
              Espace Administrateur AKAZI BURUNDI
            </h1>
            <p className="mt-1 text-sm text-gray-600">
              Cette page est rÃ©servÃ©e Ã {" "}
              <span className="font-semibold text-gray-800">
                {ADMIN_EMAIL}
              </span>{" "}
              pour valider, refuser ou supprimer les candidatures.
            </p>
          </div>

          {userEmail && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
              ConnectÃ© avec <strong>{userEmail}</strong> â€” ce compte
              n&apos;est pas autorisÃ© Ã  gÃ©rer les validations.
            </div>
          )}

          {authError && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs font-medium text-red-900">
              {authError}
            </div>
          )}

          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-gray-700">
                E-mail administrateur
              </label>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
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
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Votre mot de passe"
                className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900"
              />
            </div>

            <button
              type="submit"
              disabled={authLoading}
              className="w-full rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-800 disabled:opacity-50"
            >
              {authLoading ? "Connexion..." : "Se connecter en tant qu'Admin"}
            </button>
          </form>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-4 text-xs">
            <Link
              href="/inscription"
              className="rounded-lg bg-emerald-600 px-3.5 py-2 font-semibold text-white hover:bg-emerald-700"
            >
              CrÃ©er un compte
            </Link>
            <Link
              href="/"
              className="font-semibold text-gray-600 hover:text-blue-700"
            >
              â† Retour Ã  l&apos;accueil
            </Link>
          </div>
        </section>
      </main>
    );
  }

  const totalCount = candidatures.length;
  const acceptedCount = candidatures.filter(
    (c) => c.statut === "acceptee"
  ).length;
  const pendingCount = candidatures.filter(
    (c) => c.statut === "en_attente"
  ).length;
  const publishedCount = candidatures.filter(
    (c) => Boolean(c.publie_sur_accueil)
  ).length;

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
              ADMINISTRATION â€¢ {ADMIN_EMAIL}
            </p>
            <h1 className="mt-1 text-2xl font-extrabold text-gray-900 sm:text-3xl">
              Gestion des candidatures dÃ©posÃ©es
            </h1>
            <p className="mt-1 text-sm text-gray-600">
              Consultez toutes les candidatures reÃ§ues, acceptez ou refusez les
              dossiers, publiez les retenus sur l&apos;accueil ou supprimez une
              candidature.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href="/inscription"
              className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              CrÃ©er un compte
            </Link>
            <button
              type="button"
              onClick={loadAllCandidatures}
              className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
            >
              Actualiser
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
            >
              DÃ©connexion
            </button>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
            <p className="text-xs font-semibold text-gray-500">
              Total candidatures
            </p>
            <p className="mt-1 text-2xl font-extrabold text-gray-900">
              {totalCount}
            </p>
          </div>
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
            <p className="text-xs font-semibold text-amber-800">En attente</p>
            <p className="mt-1 text-2xl font-extrabold text-amber-900">
              {pendingCount}
            </p>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
            <p className="text-xs font-semibold text-emerald-800">AcceptÃ©es</p>
            <p className="mt-1 text-2xl font-extrabold text-emerald-900">
              {acceptedCount}
            </p>
          </div>
          <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4">
            <p className="text-xs font-semibold text-blue-800">
              PubliÃ©es accueil
            </p>
            <p className="mt-1 text-2xl font-extrabold text-blue-900">
              {publishedCount}
            </p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher un candidat, tÃ©lÃ©phone, poste ou entreprise..."
            className="rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 sm:col-span-2"
          />

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900"
          >
            <option value="tous">Tous les statuts</option>
            <option value="en_attente">En attente</option>
            <option value="acceptee">AcceptÃ©e</option>
            <option value="refusee">RefusÃ©e</option>
          </select>
        </div>
      </section>

      {notice && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm font-medium text-blue-950">
          {notice}
        </div>
      )}

      <section className="space-y-4">
        {loadingData ? (
          <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-600">
            Chargement des candidatures dÃ©posÃ©es...
          </div>
        ) : filteredList.length === 0 ? (
          <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-600">
            Aucune candidature trouvÃ©e pour le moment.
          </div>
        ) : (
          filteredList.map((item) => {
            const isBusy = busyId === item.id;
            return (
              <article
                key={item.id}
                className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-bold text-gray-900">
                        {item.candidat_nom}
                      </h2>
                      <span
                        className={`rounded-full px-3 py-0.5 text-xs font-semibold ${
                          item.statut === "acceptee"
                            ? "bg-emerald-100 text-emerald-800"
                            : item.statut === "refusee"
                              ? "bg-red-100 text-red-800"
                              : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {item.statut === "acceptee"
                          ? "AcceptÃ©e"
                          : item.statut === "refusee"
                            ? "RefusÃ©e"
                            : "En attente"}
                      </span>
                      {item.publie_sur_accueil && (
                        <span className="rounded-full bg-blue-100 px-3 py-0.5 text-xs font-semibold text-blue-800">
                          PubliÃ©e sur l&apos;accueil
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-gray-600">
                      Poste :{" "}
                      <strong className="text-gray-800">
                        {item.offre_titre}
                      </strong>{" "}
                      â€¢ Entreprise :{" "}
                      <strong className="text-gray-800">
                        {item.entreprise}
                      </strong>{" "}
                      â€¢ Ville : {item.candidat_ville}
                    </p>
                    <p className="text-xs text-gray-600">
                      TÃ©lÃ©phone :{" "}
                      <strong className="text-gray-800">
                        {item.candidat_tel}
                      </strong>
                      {item.created_at
                        ? ` â€¢ DÃ©posÃ©e le ${formatDateFr(item.created_at)}`
                        : ""}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleUpdateStatut(item, "acceptee")}
                      className="rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                      Accepter
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleUpdateStatut(item, "refusee")}
                      className="rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
                    >
                      Refuser
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleTogglePublish(item)}
                      className="rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
                    >
                      {item.publie_sur_accueil
                        ? "Retirer de l'accueil"
                        : "Publier sur l'accueil"}
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDeleteCandidature(item)}
                      className="rounded-lg bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                    >
                      Supprimer
                    </button>
                  </div>
                </div>

                {item.candidat_competences && (
                  <p className="text-xs text-gray-700">
                    <strong className="text-gray-900">Compétences :</strong>{" "}
                    {item.candidat_competences}
                  </p>
                )}

                {item.lettre_motivation && (
                  <div className="rounded-xl bg-gray-50 p-3.5 text-xs leading-relaxed text-gray-700">
                    <strong className="block text-gray-900 mb-1">
                      Lettre de motivation :
                    </strong>
                    <p className="whitespace-pre-line">
                      {item.lettre_motivation}
                    </p>
                  </div>
                )}

                {item.cv_url && (
                  <div>
                    <a
                      href={item.cv_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block text-xs font-semibold text-blue-700 underline hover:text-blue-900"
                    >
                      Consulter le CV / lien joint →
                    </a>
                  </div>
                )}
              </article>
            );
          })
        )}
      </section>
    </main>
  );
}