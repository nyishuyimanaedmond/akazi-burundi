"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { createClient } from "../utils/supabase/client";

type OffreEmploi = {
  id: string;
  titre: string;
  entreprise: string;
  ville?: string | null;
  type_contrat?: string | null;
  salaire?: string | null;
  description: string;
  created_at?: string;
};

type RecrutePublicItem = {
  id: string;
  offre_id: string;
  candidat_id: string;
  full_name: string;
  city: string;
  phone_masked: string;
  competences: string;
  poste_titre: string;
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
  const [userId, setUserId] = useState<string | null>(null);
  const [appliedOffreIds, setAppliedOffreIds] = useState<string[]>([]);

  // Gusaba akazi ako kanya kuri /
  const [activeOffreId, setActiveOffreId] = useState<string | null>(null);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("Bujumbura");
  const [competences, setCompetences] = useState("");
  const [motivation, setMotivation] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadHome() {
      const [{ data: offresData }, { data: recrutesData }, { data: authData }] =
        await Promise.all([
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
          supabase.auth.getUser(),
        ]);

      const listOffres = offresData ?? [];
      setOffres(listOffres);

      const currentUid = authData?.user?.id ?? null;
      setUserId(currentUid);

      if (currentUid) {
        const [{ data: prof }, { data: myCands }] = await Promise.all([
          supabase
            .from("profiles")
            .select("full_name, phone, city, competences")
            .eq("id", currentUid)
            .maybeSingle(),
          supabase
            .from("candidatures")
            .select("offre_id")
            .eq("candidat_id", currentUid),
        ]);

        if (prof) {
          setFullName(prof.full_name || "");
          setPhone(prof.phone || "");
          setCity(prof.city || "Bujumbura");
          setCompetences(prof.competences || "");
        }
        setAppliedOffreIds((myCands ?? []).map((c) => c.offre_id));
      }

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

        setRecrutes(
          rawRecrutes.map((r) => {
            const prof = profileMap.get(r.candidat_id);
            const off = offreMap.get(r.offre_id);
            return {
              id: r.id,
              offre_id: r.offre_id,
              candidat_id: r.candidat_id,
              full_name: prof?.full_name || "Candidat retenu",
              city: prof?.city || "Burundi",
              phone_masked: maskPhone(prof?.phone),
              competences: prof?.competences || "Non précisées",
              poste_titre: off?.titre || "Poste attribué",
              entreprise: off?.entreprise || "AKAZI BURUNDI",
            };
          })
        );
      } else {
        setRecrutes([]);
      }

      setLoading(false);
    }

    loadHome();
  }, [supabase]);

  async function handleQuickApply(e: FormEvent<HTMLFormElement>, offreId: string) {
    e.preventDefault();
    setFeedbackMsg("");

    if (!userId) {
      setFeedbackMsg(
        "Kugira ngo usabe akazi, banza winjire mu rubuga ukoresheje konti yawe."
      );
      return;
    }

    setSubmitting(true);

    await supabase
      .from("profiles")
      .update({
        full_name: fullName.trim() || null,
        phone: phone.trim() || null,
        city: city.trim() || null,
        competences: competences.trim() || null,
      })
      .eq("id", userId);

    const { error } = await supabase.from("candidatures").insert({
      offre_id: offreId,
      candidat_id: userId,
      lettre_motivation: motivation.trim() || null,
      statut: "en_attente",
      publie_sur_accueil: false,
    });

    setSubmitting(false);

    if (error) {
      setFeedbackMsg("Ntivyashobotse kohereza ubusabe : " + error.message);
      return;
    }

    setAppliedOffreIds((prev) => [...prev, offreId]);
    setActiveOffreId(null);
    setMotivation("");
    setFeedbackMsg(
      "Ubusabe bwawe bwoherejwe neza ! Urashobora kurindira itangazo ry'abatsinze hano munsi."
    );
  }

  return (
    <main className="min-h-screen bg-gray-100 px-4 py-8">
      <div className="mx-auto max-w-4xl space-y-8">
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-6 shadow">
          <div className="space-y-1">
            <p className="text-xs font-bold uppercase tracking-wide text-blue-700">
              AKAZI BURUNDI • ESPACE COMMUN
            </p>
            <h1 className="text-2xl font-extrabold text-gray-900 sm:text-3xl">
              Amahirwe y&apos;akazi n&apos;urutonde rw&apos;abatsinze
            </h1>
            <p className="text-sm text-gray-600">
              Saba akazi ako kanya canke reba abatoranijwe ku rutonde ruri
              munsi utiriwe usubira inyuma.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href="/connexion"
              className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-800"
            >
              Connexion / Inscription
            </Link>
            <a
              href="#recrutes"
              className="rounded-lg border border-emerald-700 bg-emerald-50 px-4 py-2.5 text-sm font-bold text-emerald-800 hover:bg-emerald-100"
            >
              Abatsinze ({recrutes.length})
            </a>
          </div>
        </section>

        {feedbackMsg && (
          <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm font-semibold text-blue-900 shadow-sm">
            {feedbackMsg}
          </div>
        )}

        <section className="rounded-2xl bg-white p-6 shadow space-y-4">
          <h2 className="text-xl font-bold text-gray-900">
            Amatangazo y&apos;akazi ({offres.length})
          </h2>

          {loading ? (
            <p className="text-sm text-gray-600">Biriko birafunguka...</p>
          ) : offres.length === 0 ? (
            <p className="text-sm text-gray-600">
              Nta tangazo ry&apos;akazi rirashirwaho ubu.
            </p>
          ) : (
            <div className="space-y-4">
              {offres.map((offre) => {
                const alreadyApplied = appliedOffreIds.includes(offre.id);
                const isFormOpen = activeOffreId === offre.id;

                return (
                  <div
                    key={offre.id}
                    className="rounded-xl border border-gray-200 p-5 space-y-3"
                  >
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-lg font-extrabold text-blue-800">
                            {offre.titre}
                          </h3>
                          {offre.type_contrat && (
                            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                              {offre.type_contrat}
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-gray-800">
                          <strong>Entreprise :</strong> {offre.entreprise} •{" "}
                          <strong>Ville :</strong> {offre.ville || "Burundi"}
                          {offre.created_at && (
                            <> • {formatDateFr(offre.created_at)}</>
                          )}
                        </p>
                        {offre.salaire && (
                          <p className="text-sm font-semibold text-emerald-700">
                            Salaire : {offre.salaire}
                          </p>
                        )}
                        <p className="text-sm text-gray-700">
                          {offre.description}
                        </p>
                      </div>

                      <div className="shrink-0">
                        {alreadyApplied ? (
                          <span className="inline-block rounded-lg bg-emerald-100 px-4 py-2 text-xs font-bold text-emerald-800">
                            Wamaze gusaba ✓
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              setActiveOffreId(isFormOpen ? null : offre.id)
                            }
                            className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-bold text-white hover:bg-blue-800"
                          >
                            {isFormOpen ? "Funga" : "Postuler ici"}
                          </button>
                        )}
                      </div>
                    </div>

                    {isFormOpen && !alreadyApplied && (
                      <form
                        onSubmit={(e) => handleQuickApply(e, offre.id)}
                        className="mt-3 space-y-3 rounded-xl border border-blue-200 bg-blue-50/40 p-4"
                      >
                        <div className="grid gap-3 sm:grid-cols-2">
                          <input
                            type="text"
                            required
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            placeholder="Amazina yawe yose"
                            className="rounded-lg border bg-white p-2.5 text-sm text-gray-900"
                          />
                          <input
                            type="text"
                            required
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="Téléphone (nk'akarorero: 62515736)"
                            className="rounded-lg border bg-white p-2.5 text-sm text-gray-900"
                          />
                          <input
                            type="text"
                            required
                            value={city}
                            onChange={(e) => setCity(e.target.value)}
                            placeholder="Ville / Province"
                            className="rounded-lg border bg-white p-2.5 text-sm text-gray-900"
                          />
                          <input
                            type="text"
                            value={competences}
                            onChange={(e) => setCompetences(e.target.value)}
                            placeholder="Compétences (nk'akarorero: Web, Comptabilité)"
                            className="rounded-lg border bg-white p-2.5 text-sm text-gray-900"
                          />
                        </div>

                        <textarea
                          rows={2}
                          value={motivation}
                          onChange={(e) => setMotivation(e.target.value)}
                          placeholder="Ico uvuga ku busabe bwawe (facultatif)"
                          className="w-full rounded-lg border bg-white p-2.5 text-sm text-gray-900"
                        />

                        <button
                          type="submit"
                          disabled={submitting}
                          className="rounded-lg bg-emerald-600 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                        >
                          {submitting
                            ? "Biriko birungikwa..."
                            : "Ohereza ubusabe"}
                        </button>
                      </form>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section
          id="recrutes"
          className="rounded-2xl border-2 border-emerald-200 bg-white p-6 shadow space-y-4"
        >
          <div>
            <p className="text-xs font-bold uppercase text-emerald-700">
              RÉSULTATS OFFICIELS
            </p>
            <h2 className="text-xl font-extrabold text-gray-900">
              Liste des candidats recrutés ({recrutes.length})
            </h2>
          </div>

          {recrutes.length === 0 ? (
            <p className="rounded-xl bg-gray-50 p-4 text-sm text-gray-600">
              Nta rutonde rw&apos;abatsinze ruratangazwa kuri uru rupapuro.
            </p>
          ) : (
            <div className="space-y-3">
              {recrutes.map((rec, idx) => {
                const refCode = `AKZ-${rec.candidat_id
                  .slice(0, 5)
                  .toUpperCase()}`;
                return (
                  <div
                    key={rec.id}
                    className="flex flex-col justify-between gap-2 rounded-xl border border-emerald-100 bg-emerald-50/30 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-lg bg-emerald-700 px-2.5 py-0.5 text-xs font-extrabold text-white">
                          {formatRankFr(idx)}
                        </span>
                        <span className="text-base font-extrabold text-gray-900">
                          {rec.full_name}
                        </span>
                        <span className="rounded border bg-white px-2 py-0.5 font-mono text-xs text-gray-700">
                          Réf : {refCode}
                        </span>
                      </div>
                      <p className="text-sm text-gray-800">
                        <strong>Poste :</strong> {rec.poste_titre} (
                        {rec.entreprise})
                      </p>
                      <p className="text-xs text-gray-700">
                        <strong>Ville :</strong> {rec.city} •{" "}
                        <strong>Tél :</strong> {rec.phone_masked} •{" "}
                        <strong>Compétences :</strong> {rec.competences}
                      </p>
                    </div>

                    <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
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