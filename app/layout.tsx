"use client";

import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import Link from "next/link";
import "./globals.css";

type Lang = "fr" | "rn" | "en";

const NAV_LABELS: Record<
  Lang,
  {
    brandSub: string;
    home: string;
    offers: string;
    candidate: string;
    login: string;
    register: string;
    admin: string;
    footerTagline: string;
    rights: string;
  }
> = {
  fr: {
    brandSub: "Emploi & Recrutement au Burundi",
    home: "Accueil",
    offers: "Offres",
    candidate: "Candidat",
    login: "Connexion",
    register: "Inscription",
    admin: "Admin",
    footerTagline: "AKAZI BURUNDI — Plateforme d'emploi et de recrutement",
    rights: "Tous droits réservés",
  },
  rn: {
    brandSub: "Akazi n'Ugutanga Imirimo mu Burundi",
    home: "Intango",
    offers: "Imirimo",
    candidate: "Umukandida",
    login: "Kwinjira",
    register: "Kwiyandikisha",
    admin: "Admin",
    footerTagline: "AKAZI BURUNDI — Urubuga rw'akazi n'ukwakira abakozi",
    rights: "Uburenganzira bwose burazigamwe",
  },
  en: {
    brandSub: "Jobs & Recruitment in Burundi",
    home: "Home",
    offers: "Offers",
    candidate: "Candidate",
    login: "Login",
    register: "Register",
    admin: "Admin",
    footerTagline: "AKAZI BURUNDI — Job & recruitment platform in Burundi",
    rights: "All rights reserved",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>("fr");

  useEffect(() => {
    const saved =
      typeof window !== "undefined"
        ? (window.localStorage.getItem("akazi_lang") as Lang | null)
        : null;
    if (saved === "fr" || saved === "rn" || saved === "en") {
      setLang(saved);
    }
  }, []);

  function handleLangChange(nextLang: Lang) {
    setLang(nextLang);
    if (typeof window !== "undefined") {
      window.localStorage.setItem("akazi_lang", nextLang);
    }
  }

  const t = NAV_LABELS[lang];

  return (
    <html lang={lang}>
      <head>
        <title>AKAZI BURUNDI — {t.brandSub}</title>
        <meta
          name="description"
          content="Plateforme burundaise de recherche d'emploi et de recrutement au Burundi."
        />
      </head>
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
                {t.home}
              </Link>
              <Link
                href="/offres"
                className="rounded-lg px-3 py-2 text-gray-700 hover:bg-gray-100"
              >
                {t.offers}
              </Link>
              <Link
                href="/dashboard/candidat"
                className="rounded-lg px-3 py-2 text-gray-700 hover:bg-gray-100"
              >
                {t.candidate}
              </Link>
              <Link
                href="/connexion"
                className="rounded-lg border border-blue-700 px-3 py-2 text-blue-700 hover:bg-blue-50"
              >
                {t.login}
              </Link>
              <Link
                href="/inscription"
                className="rounded-lg bg-blue-700 px-3.5 py-2 text-white hover:bg-blue-800"
              >
                {t.register}
              </Link>

              <span className="mx-1 hidden h-5 w-px bg-gray-300 sm:inline-block" />

              <Link
                href="/dashboard/admin"
                className="rounded-lg border border-amber-600 bg-amber-50 px-3 py-2 font-bold text-amber-900 hover:bg-amber-100"
              >
                {t.admin}
              </Link>

              <div className="ml-1 flex items-center rounded-lg border border-gray-300 bg-gray-50 p-0.5 text-xs">
                {(["fr", "rn", "en"] as Lang[]).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => handleLangChange(code)}
                    className={`rounded-md px-2 py-1 font-bold uppercase transition ${
                      lang === code
                        ? "bg-blue-800 text-white"
                        : "text-gray-700 hover:bg-gray-200"
                    }`}
                  >
                    {code}
                  </button>
                ))}
              </div>
            </nav>
          </div>
        </header>

        <div className="flex-1">{children}</div>

        <footer className="border-t border-gray-200 bg-white py-6 text-center text-sm text-gray-700">
          <div className="mx-auto max-w-6xl space-y-1.5 px-4">
            <p className="font-bold text-gray-900">{t.footerTagline}</p>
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
              • © 2026 — {t.rights}
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}