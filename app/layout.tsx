import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "AKAZI BURUNDI — Emploi & Recrutement au Burundi",
  description:
    "Plateforme burundaise de recherche d'emploi et de recrutement au Burundi.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <body className="flex min-h-screen flex-col bg-gray-100 text-gray-900 antialiased">
        <header className="sticky top-0 z-40 border-b border-gray-200 bg-white">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5">
            <Link href="/" className="flex items-center gap-2">
              <span className="text-lg font-extrabold tracking-tight text-blue-800">
                AKAZI BURUNDI
              </span>
              <span className="rounded bg-blue-100 px-2 py-0.5 text-[11px] font-bold text-blue-800">
                .BI
              </span>
            </Link>

            <nav className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-semibold">
              <Link
                href="/"
                className="rounded-lg px-3 py-2 text-gray-700 hover:bg-gray-100"
              >
                Accueil
              </Link>
              <Link
                href="/offres"
                className="rounded-lg px-3 py-2 text-gray-700 hover:bg-gray-100"
              >
                Offres
              </Link>
              <Link
                href="/dashboard/candidat"
                className="rounded-lg px-3 py-2 text-gray-700 hover:bg-gray-100"
              >
                Candidat
              </Link>
              <Link
                href="/connexion"
                className="rounded-lg border border-blue-700 px-3 py-2 text-blue-700 hover:bg-blue-50"
              >
                Connexion
              </Link>
              <Link
                href="/inscription"
                className="rounded-lg bg-blue-700 px-3.5 py-2 text-white hover:bg-blue-800"
              >
                Inscription
              </Link>
            </nav>
          </div>
        </header>

        <div className="flex-1">{children}</div>

        <footer className="border-t border-gray-200 bg-white py-6 text-center text-sm text-gray-700">
          <div className="mx-auto max-w-6xl space-y-1.5 px-4">
            <p className="font-bold text-gray-900">
              AKAZI BURUNDI — Plateforme d&apos;emploi et de recrutement
            </p>
            <p>
              <a
                href="tel:+25762515736"
                className="rounded-md bg-blue-50 px-2.5 py-0.5 font-bold text-blue-800 hover:bg-blue-100"
              >
                Tel : 62515736
              </a>{" "}
              •{" "}
              <span className="font-bold text-gray-900">
                Edmond NYISHUYIMANA
              </span>{" "}
              • © 2026 — Tous droits réservés
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}