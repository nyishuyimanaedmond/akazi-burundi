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

type CandidaturePubliee = {
  id: string;
  statut: string;
  rang?: number | null;
  reference_dossier?: string | null;
  candidat_id: string;
  offre_id: string;
};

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
    .select("id, statut, rang, reference_dossier, candidat_id, offre_id")
    .eq("publie_sur_accueil", true)
    .order("rang", { ascending: true, nullsFirst: false });

  const candidatsPublies: CandidaturePubliee[] = publiees ?? [];

  return (
    <section className="rounded-3xl bg-white/95 p-8 shadow-lg">
      <h2 className="text-2xl font-bold text-gray-900">
        Liste officielle publiée
      </h2>
      <p className="mt-1 text-sm text-gray-600">
        Candidats retenus et validés publiés sur l&apos;accueil par
        l&apos;administration.
      </p>

      {candidatsPublies.length === 0 ? (
        <p className="mt-4 rounded-xl bg-gray-50 p-4 text-sm text-gray-600">
          Aucune publication officielle n&apos;est encore affichée sur
          l&apos;accueil.
        </p>
      ) : (
        <div className="mt-5 overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-xs uppercase text-gray-500">
                <th className="py-3 pr-4">Rang</th>
                <th className="py-3 pr-4">Référence dossier</th>
                <th className="py-3 pr-4">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {candidatsPublies.map((row, idx) => (
                <tr key={row.id}>
                  <td className="py-3 pr-4 font-bold text-gray-900">
                    #{row.rang ?? idx + 1}
                  </td>
                  <td className="py-3 pr-4 font-medium text-gray-800">
                    {row.reference_dossier || row.id.slice(0, 8).toUpperCase()}
                  </td>
                  <td className="py-3 pr-4">
                    <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                      {row.statut}
                    </span>
                  </td>
                </tr>
              ))}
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