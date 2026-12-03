import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "AKAZI BURUNDI — Emplois, Stages & Opportunités au Burundi",
  description:
    "Plateforme d'emploi et de recrutement au Burundi : Bujumbura, Gitega, Burunga, Butanyerera et Buhumuza.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="fr">
      <body className="flex min-h-screen flex-col bg-gray-100 text-gray-900 antialiased">
        <nav className="sticky top-0 z-30 border-b bg-white/95 backdrop-blur">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3.5">
            <Link
              href="/"
              className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-blue-800"
            >
              <span>AKAZI BURUNDI</span>
              <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700 border border-blue-200">
                .BI
              </span>
            </Link>

            <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-sm font-semibold">
              <Link
                href="/"
                className="rounded-lg px-3 py-1.5 text-gray-700 hover:bg-gray-100 hover:text-blue-800"
              >
                Offres
              </Link>
              <Link
                href="/connexion"
                className="rounded-lg px-3 py-1.5 text-blue-700 hover:bg-blue-50"
              >
                Connexion
              </Link>
              <Link
                href="/inscription"
                className="rounded-lg bg-blue-700 px-3.5 py-1.5 text-white hover:bg-blue-800"
              >
                Inscription
              </Link>
            </div>
          </div>
        </nav>

        <div className="flex-1">{children}</div>

        <footer className="border-t bg-white">
          <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-2 px-4 py-5 text-center text-xs text-gray-600 sm:flex-row sm:text-left">
            <p>
              <strong className="text-gray-800">AKAZI BURUNDI</strong> —
              Connecter les talents au Burundi (Bujumbura, Gitega, Burunga,
              Butanyerera, Buhumuza).
            </p>
            <p>
              Réalisé par{" "}
              <strong className="text-gray-800">Edmond NYISHUYIMANA</strong> •
              © 2026
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}