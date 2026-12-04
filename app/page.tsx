import { Suspense } from "react";
import Link from "next/link";
import { createClient } from "../utils/supabase/server";

type OffreRow = {
  id: string;
  titre: string;
  entreprise: string;
  ville?: string | null;
  type_contrat?: string | null;
  created_at?: string;
};

type CandidaturePubliee = Record<string, unknown> & {
  id: string;
  statut?: string | null;
  rang?: number | null;
  reference_dossier?: string | null;
  candidat_id?: string | null;
  offre_id?: string | null;
  created_at?: string | null;
};

type ProfilRow = Record<string, unknown> & {
  id: string;
};

type OffreInfoRow = Record<string, unknown> & {
  id: string;
};

function firstNonEmpty(...values: unknown[]): string {
  for (const v of values) {
    if (typeof v === "string" && v.trim().length > 0) {
      return v.trim();
    }
    if (typeof v === "number" && !Number.isNaN(v)) {
      return String(v);
    }
  }
  return "";
}

function formatStatutFr(statut?: string | null): string {
  const val = (statut || "").toLowerCase().trim();
  if (
    val === "acceptee" ||
    val === "acceptée" ||
    val === "retenu" ||
    val === "retenue"
  ) {
    return "Retenu";
  }
  if (val === "en_attente" || val === "en attente") {
    return "En attente";
  }
  if (val === "refusee" || val === "refusée") {
    return "Refusé";
  }
  return statut || "Retenu";
}

async function OffresRecentesSection() {
  const supabase = await createClient();
  const { data: offres } = await supabase
    .from("offres_emploi")
    .select("id, titre, entreprise, ville, type_contrat, created_at")
    .order("created_at", { ascending: false })
    .limit(6);

  const offresList: OffreRow[] = offres ?? [];

  return (
    <section className="rounded-3xl bg-white/95 p-8 shadow-lg">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">
            Offres récentes au Burundi
          </h2>
          <p className="text-sm text-gray-600">
            Découvrez les dernières opportunités publiées sur la plateforme.
          </p>
        </div>
        <Link
          href="/offres"
          className="text-sm font-bold text-blue-700 hover:underline"
        >
          Toutes les offres →
        </Link>
      </div>

      {offresList.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 p-8 text-center text-sm text-gray-600">
          Aucune offre n&apos;est affichée pour le moment. Revenez bientôt ou
          cliquez sur <strong>Créer un compte</strong> pour préparer votre
          profil.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {offresList.map((offre) => (
            <div
              key={offre.id}
              className="flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs font-semibold text-blue-700">
                  <span>{offre.type_contrat || "Emploi"}</span>
                  <span>{offre.ville || "Burundi"}</span>
                </div>
                <h3 className="text-base font-bold text-gray-900">
                  {offre.titre}
                </h3>
                <p className="text-xs font-medium text-gray-600">
                  {offre.entreprise}
                </p>
              </div>

              <div className="mt-5 pt-3 border-t border-gray-100">
                <Link
                  href={`/offres/${offre.id}`}
                  className="inline-block rounded-lg bg-blue-700 px-4 py-2 text-xs font-bold text-white hover:bg-blue-800"
                >
                  Consulter et postuler
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

async function ListeOfficielleSection() {
  const supabase = await createClient();
  const { data: publiees } = await supabase
    .from("candidatures")
    .select("*")
    .eq("publie_sur_accueil", true)
    .order("rang", { ascending: true, nullsFirst: false });

  const candidatsPublies: CandidaturePubliee[] = publiees ?? [];

  const candidatIds = Array.from(
    new Set(
      candidatsPublies
        .map((c) => c.candidat_id)
        .filter((id): id is string => typeof id === "string" && id.length > 0)
    )
  );

  const offreIds = Array.from(
    new Set(
      candidatsPublies
        .map((c) => c.offre_id)
        .filter((id): id is string => typeof id === "string" && id.length > 0)
    )
  );

  const profilsMap = new Map<string, ProfilRow>();
  if (candidatIds.length > 0) {
    const { data: profils } = await supabase
      .from("profiles")
      .select("*")
      .in("id", candidatIds);
    for (const p of profils ?? []) {
      profilsMap.set(String((p as ProfilRow).id), p as ProfilRow);
    }
  }

  const offresMap = new Map<string, OffreInfoRow>();
  if (offreIds.length > 0) {
    const { data: offresRows } = await supabase
      .from("offres_emploi")
      .select("*")
      .in("id", offreIds);
    for (const o of offresRows ?? []) {
      offresMap.set(String((o as OffreInfoRow).id), o as OffreInfoRow);
    }
  }

  return (
    <section className="rounded-3xl bg-white/95 p-8 shadow-lg">
      <h2 className="text-2xl font-bold text-gray-900">
        Liste officielle des candidats retenus
      </h2>
      <p className="mt-1 text-sm text-gray-600">
        Candidats retenus et publiés sur l&apos;accueil avec leurs informations
        ordonnées par candidat.
      </p>

      {candidatsPublies.length === 0 ? (
        <p className="mt-4 rounded-xl bg-gray-50 p-4 text-sm text-gray-600">
          Aucune publication officielle n&apos;est encore affichée sur
          l&apos;accueil.
        </p>
      ) : (
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[740px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50 text-xs uppercase text-gray-700">
                <th className="px-4 py-3 font-bold">N°</th>
                <th className="px-4 py-3 font-bold">Nom</th>
                <th className="px-4 py-3 font-bold">Téléphone</th>
                <th className="px-4 py-3 font-bold">Ville</th>
                <th className="px-4 py-3 font-bold">Entreprise</th>
                <th className="px-4 py-3 font-bold">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {candidatsPublies.map((row, idx) => {
                const profil = row.candidat_id
                  ? profilsMap.get(String(row.candidat_id))
                  : undefined;
                const offre = row.offre_id
                  ? offresMap.get(String(row.offre_id))
                  : undefined;

                const numero = row.rang ?? idx + 1;

                const nomCombine = [
                  firstNonEmpty(row.nom, profil?.nom),
                  firstNonEmpty(row.prenom, profil?.prenom),
                ]
                  .filter(Boolean)
                  .join(" ");

                const nom = firstNonEmpty(
                  row.nom_complet,
                  profil?.nom_complet,
                  row.full_name,
                  profil?.full_name,
                  row.candidat_nom,
                  nomCombine,
                  "Non renseigné"
                );

                const telephone = firstNonEmpty(
                  row.telephone,
                  row.tel,
                  row.phone,
                  row.numero_telephone,
                  row.telephone_candidat,
                  profil?.telephone,
                  profil?.tel,
                  profil?.phone,
                  "Non renseigné"
                );

                const ville = firstNonEmpty(
                  row.ville,
                  row.localite,
                  row.adresse,
                  row.commune,
                  row.province,
                  profil?.ville,
                  profil?.localite,
                  profil?.adresse,
                  offre?.ville,
                  "Non renseignée"
                );

                const entreprise = firstNonEmpty(
                  row.entreprise,
                  row.employeur,
                  offre?.entreprise,
                  "Non renseignée"
                );

                const statutLibelle = formatStatutFr(row.statut);

                return (
                  <tr key={row.id} className="hover:bg-emerald-50/40">
                    <td className="px-4 py-3.5 font-extrabold text-gray-900">
                      {numero}
                    </td>
                    <td className="px-4 py-3.5 font-bold text-gray-900">
                      {nom}
                    </td>
                    <td className="px-4 py-3.5 text-gray-800">{telephone}</td>
                    <td className="px-4 py-3.5 text-gray-800">{ville}</td>
                    <td className="px-4 py-3.5 font-medium text-gray-800">
                      {entreprise}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="inline-block rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                        {statutLibelle}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default function AccueilPage() {
  return (
    <main className="mx-auto max-w-6xl space-y-12 px-4 py-10">
      <section className="rounded-3xl bg-white/95 p-8 shadow-xl backdrop-blur">
        <div className="max-w-3xl space-y-5">
          <span className="inline-block rounded-full bg-blue-50 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-blue-700">
            Bienvenue sur AKAZI BURUNDI
          </span>
          <h1 className="text-3xl font-extrabold tracking-tight text-gray-900 sm:text-5xl">
            Trouvez votre emploi ou recrutez les meilleurs talents au Burundi
          </h1>
          <p className="text-base leading-relaxed text-gray-600">
            AKAZI BURUNDI centralise les offres d&apos;emploi, les stages, le
            dépôt de candidature en ligne et la publication officielle des
            candidats retenus dans un espace simple, rapide et transparent.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/inscription"
              className="rounded-xl bg-blue-700 px-5 py-3 text-sm font-bold text-white shadow hover:bg-blue-800"
            >
              Créer un compte
            </Link>
            <Link
              href="/connexion"
              className="rounded-xl border border-gray-300 bg-white px-5 py-3 text-sm font-bold text-gray-800 hover:bg-gray-50"
            >
              Connexion
            </Link>
            <Link
              href="/offres"
              className="rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-700"
            >
              Voir toutes les offres
            </Link>
          </div>
        </div>
      </section>

      <section className="grid gap-6 md:grid-cols-3">
        <div className="rounded-2xl bg-white/95 p-6 shadow-md">
          <h2 className="text-lg font-bold text-gray-900">
            1. Créer votre compte
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-gray-600">
            Inscrivez-vous en quelques clics pour préparer votre profil
            professionnel, vos compétences et votre dossier de candidature.
          </p>
        </div>

        <div className="rounded-2xl bg-white/95 p-6 shadow-md">
          <h2 className="text-lg font-bold text-gray-900">
            2. Postuler aux offres
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-gray-600">
            Consultez les opportunités disponibles au Burundi et soumettez
            directement votre candidature avec votre lettre de motivation et CV.
          </p>
        </div>

        <div className="rounded-2xl bg-white/95 p-6 shadow-md">
          <h2 className="text-lg font-bold text-gray-900">
            3. Résultats officiels
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-gray-600">
            Suivez les dossiers validés et les listes publiées officiellement
            après examen administratif complet.
          </p>
        </div>
      </section>

      <Suspense
        fallback={
          <section className="rounded-3xl bg-white/95 p-8 shadow-lg text-sm text-gray-600">
            Chargement des offres récentes...
          </section>
        }
      >
        <OffresRecentesSection />
      </Suspense>

      <Suspense
        fallback={
          <section className="rounded-3xl bg-white/95 p-8 shadow-lg text-sm text-gray-600">
            Chargement de la liste officielle...
          </section>
        }
      >
        <ListeOfficielleSection />
      </Suspense>
    </main>
  );
}