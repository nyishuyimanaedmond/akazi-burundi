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

function formatStatutFr(statut?: string | null): string {
  const val = (statut || "").toLowerCase().trim();
  if (val === "acceptee" || val === "acceptée" || val === "retenu" || val === "retenue") {
    return "Retenu / Accepté";
  }
  if (val === "en_attente" || val === "en attente") {
    return "En attente";
  }
  if (val === "refusee" || val === "refusée") {
    return "Refusé";
  }
  return statut || "Retenu";
}

function formatDateFr(value?: string | null): string {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function getNomComplet(row: CandidaturePubliee): string {
  const fullName =
    (row.nom_complet as string | undefined) ||
    (row.full_name as string | undefined) ||
    (row.candidat_nom as string | undefined) ||
    "";
  if (fullName.trim()) return fullName.trim();

  const nom = (row.nom as string | undefined) || "";
  const prenom = (row.prenom as string | undefined) || "";
  const combined = `${nom} ${prenom}`.trim();
  return combined || "Candidat retenu";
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

  return (
    <section className="rounded-3xl bg-white/95 p-8 shadow-lg">
      <h2 className="text-2xl font-bold text-gray-900">
        Liste officielle des candidats retenus
      </h2>
      <p className="mt-1 text-sm text-gray-600">
        Candidats retenus et validés par l&apos;administration avec leurs
        informations complètes afin d&apos;éviter toute confusion.
      </p>

      {candidatsPublies.length === 0 ? (
        <p className="mt-4 rounded-xl bg-gray-50 p-4 text-sm text-gray-600">
          Aucune publication officielle n&apos;est encore affichée sur
          l&apos;accueil.
        </p>
      ) : (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {candidatsPublies.map((row, idx) => {
            const nomComplet = getNomComplet(row);
            const poste =
              (row.poste as string | undefined) ||
              (row.titre_offre as string | undefined) ||
              (row.offre_titre as string | undefined) ||
              "";
            const entreprise =
              (row.entreprise as string | undefined) ||
              (row.employeur as string | undefined) ||
              "";
            const ville =
              (row.ville as string | undefined) ||
              (row.adresse as string | undefined) ||
              (row.localite as string | undefined) ||
              "";
            const telephone =
              (row.telephone as string | undefined) ||
              (row.tel as string | undefined) ||
              (row.phone as string | undefined) ||
              "";
            const email = (row.email as string | undefined) || "";
            const reference =
              row.reference_dossier || row.id.slice(0, 8).toUpperCase();
            const dateStr = formatDateFr(row.created_at);

            return (
              <div
                key={row.id}
                className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-gray-900 px-3 py-1 text-xs font-bold text-white">
                    N° #{row.rang ?? idx + 1}
                  </span>
                  <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                    {formatStatutFr(row.statut)}
                  </span>
                </div>

                <h3 className="mt-3 text-lg font-extrabold text-gray-900">
                  {nomComplet}
                </h3>

                <dl className="mt-3 space-y-1.5 text-sm text-gray-700">
                  <div>
                    <span className="font-semibold text-gray-900">
                      Référence dossier :{" "}
                    </span>
                    <span className="font-mono font-bold text-blue-900">
                      {reference}
                    </span>
                  </div>

                  {(poste || entreprise) && (
                    <div>
                      <span className="font-semibold text-gray-900">
                        Poste / Structure :{" "}
                      </span>
                      <span>
                        {[poste, entreprise].filter(Boolean).join(" — ")}
                      </span>
                    </div>
                  )}

                  {ville && (
                    <div>
                      <span className="font-semibold text-gray-900">
                        Lieu / Ville :{" "}
                      </span>
                      <span>{ville}</span>
                    </div>
                  )}

                  {telephone && (
                    <div>
                      <span className="font-semibold text-gray-900">
                        Téléphone :{" "}
                      </span>
                      <span>{telephone}</span>
                    </div>
                  )}

                  {email && (
                    <div>
                      <span className="font-semibold text-gray-900">
                        E-mail :{" "}
                      </span>
                      <span>{email}</span>
                    </div>
                  )}

                  {dateStr && (
                    <div>
                      <span className="font-semibold text-gray-900">
                        Date d&apos;enregistrement :{" "}
                      </span>
                      <span>{dateStr}</span>
                    </div>
                  )}
                </dl>
              </div>
            );
          })}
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