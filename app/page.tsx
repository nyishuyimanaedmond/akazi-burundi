"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "../utils/supabase/client";

type OffreEmploi = {
  id: string;
  titre: string;
  entreprise: string;
  ville?: string;
  description: string;
  created_at?: string;
};

export default function HomePage() {
  const supabase = createClient();
  const [offres, setOffres] = useState<OffreEmploi[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadPublicOffres() {
      const { data } = await supabase
        .from("offres_emploi")
        .select("id, titre, entreprise, ville, description, created_at")
        .order("created_at", { ascending: false });

      if (data) {
        setOffres(data);
      }
      setLoading(false);
    }

    loadPublicOffres();
  }, [supabase]);

  const filteredOffres = offres.filter((offre) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      offre.titre.toLowerCase().includes(q) ||
      offre.entreprise.toLowerCase().includes(q) ||
      (offre.ville ?? "").toLowerCase().includes(q) ||
      offre.description.toLowerCase().includes(q)
    );
  });

  return (
    <main className="min-h-screen bg-gray-100 px-4 py-10">
      <div className="mx-auto max-w-4xl space-y-8">
        <section className="rounded-2xl bg-white p-8 shadow">
          <p className="text-sm font-bold uppercase tracking-wide text-blue-700">
            AKAZI BURUNDI
          </p>

          <h1 className="mt-2 text-3xl font-extrabold text-gray-900 sm:text-4xl">
            Connectez les talents et les opportunités au Burundi
          </h1>

          <p className="mt-4 text-base text-gray-600">
            Trouvez des offres d&apos;emploi à Bujumbura, Gitega, Burunga, Butanyerera, Buhumuza et
            partout au Burundi, ou publiez vos opportunités en tant que
            recruteur.
          </p>

          <div className="mt-6 flex flex-wrap gap-4">
            <Link
              href="/inscription"
              className="rounded-lg bg-blue-700 px-6 py-3 font-bold text-white hover:bg-blue-800"
            >
              Créer un compte
            </Link>

            <Link
              href="/connexion"
              className="rounded-lg border border-blue-700 px-6 py-3 font-bold text-blue-700 hover:bg-blue-50"
            >
              Se connecter
            </Link>
          </div>
        </section>

        <section className="rounded-2xl bg-white p-6 shadow">
          <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <h2 className="text-xl font-bold text-gray-900">
              Dernières offres d&apos;emploi ({filteredOffres.length})
            </h2>

            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher poste, entreprise ou ville..."
              className="w-full rounded-lg border px-3 py-2 text-sm text-gray-900 sm:w-72"
            />
          </div>

          {loading ? (
            <p className="text-sm text-gray-600">Chargement des offres...</p>
          ) : filteredOffres.length === 0 ? (
            <p className="text-sm text-gray-600">
              Aucune offre d&apos;emploi disponible pour le moment.
            </p>
          ) : (
            <div className="space-y-4">
              {filteredOffres.map((offre) => (
                <div
                  key={offre.id}
                  className="flex flex-col justify-between gap-4 rounded-xl border p-5 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <p className="text-lg font-bold text-blue-800">
                      <span className="font-semibold text-gray-700">
                        Titre du poste :{" "}
                      </span>
                      {offre.titre}
                    </p>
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
                    </p>
                    <p className="text-sm text-gray-700">
                      <span className="font-semibold text-gray-700">
                        Description :{" "}
                      </span>
                      {offre.description}
                    </p>
                  </div>

                  <Link
                    href="/connexion"
                    className="rounded-lg bg-blue-700 px-4 py-2 text-center text-sm font-semibold text-white hover:bg-blue-800"
                  >
                    Postuler
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}