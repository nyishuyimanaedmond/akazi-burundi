import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "AKAZI BURUNDI — Emploi & Recrutement au Burundi",
  description:
    "Plateforme burundaise de recherche d'emploi et de recrutement à Bujumbura, Gitega et dans toutes les provinces du Burundi.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr">
      <body className="flex min-h-screen flex-col bg-gray-100 text-gray-900 antialiased">
        <header className="sticky top-0 z-40 border-b border-gray-200 bg-white/95 backdrop-blur">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3.5">
            <Link href="/" className="flex items-center gap-2">
              <span className="text-lg font-extrabold tracking-tight text-blue-800">
                AKAZI BURUNDI
              </span>
              <span className="rounded bg-blue-100 px-2 py-0.5 text-[11px] font-bold text-blue-800">
                .BI
              </span>
            </Link>

            <nav className="flex flex-wrap items-center gap-4 text-sm font-medium">
              <Link href="/" className="text-gray-700 hover:text-blue-700">
                Offres
              </Link>
              <Link
                href="/#recrutes"
                className="text-gray-700 hover:text-blue-700"
              >
                Candidats recrutés
              </Link>
              <Link
                href="/connexion"
                className="text-gray-700 hover:text-blue-700"
              >
                Connexion
              </Link>
              <Link
                href="/inscription"
                className="rounded-lg bg-blue-700 px-3.5 py-1.5 font-semibold text-white hover:bg-blue-800"
              >
                Inscription
              </Link>
            </nav>
          </div>
        </header>

        <div className="flex-1">{children}</div>

        <footer className="border-t border-gray-200 bg-white py-6 text-center text-sm text-gray-600">
          <div className="mx-auto max-w-5xl space-y-2 px-4">
            <p className="font-bold text-gray-800">
              AKAZI BURUNDI — Connecter les talents et les opportunités au
              Burundi
            </p>
            <p className="text-sm text-gray-700">
              Développé au Burundi par{" "}
              <a
                href="tel:+25762515736"
                className="inline-block rounded-md bg-blue-50 px-2.5 py-0.5 font-bold text-blue-800 hover:bg-blue-100"
              >
                Tel : 62515736
              </a>{" "}
              •{" "}
              <span className="font-bold text-gray-900">
                Edmond NYISHUYIMANA
              </span>{" "}
              • © {new Date().getFullYear()}
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}