import type { Metadata, Viewport } from "next";
import Link from "next/link";
import PwaInstallBanner from "../components/PwaInstallBanner";
import "./globals.css";

export const metadata: Metadata = {
  title: "AKAZI BURUNDI — Plateforme d'emploi et de recrutement",
  description:
    "Trouvez des offres d'emploi et des stages au Burundi, déposez votre candidature et suivez la liste officielle des candidats recrutés.",
  manifest: "/manifest.json",
  icons: {
    icon: "/icon-192.png",
    apple: "/icon-512.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "AKAZI BURUNDI",
  },
};

export const viewport: Viewport = {
  themeColor: "#1d4ed8",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr">
      <body className="min-h-screen flex flex-col bg-slate-900 text-gray-900 antialiased">
        <div
          className="min-h-screen flex flex-col bg-cover bg-center bg-fixed"
          style={{ backgroundImage: "url('/edmond-bg.jpg')" }}
        >
          <div className="min-h-screen flex flex-col bg-slate-950/65 backdrop-blur-[1px]">
            <PwaInstallBanner />

            <header className="sticky top-0 z-40 border-b border-gray-200 bg-white/95 backdrop-blur">
              <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3.5">
                <Link href="/" className="flex items-center gap-2">
                  <span className="text-lg font-extrabold tracking-tight text-blue-700">
                    AKAZI BURUNDI
                  </span>
                  <span className="rounded bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-blue-700">
                    BI
                  </span>
                </Link>

                <nav className="flex flex-wrap items-center gap-2 sm:gap-4 text-sm font-medium">
                  <Link
                    href="/"
                    className="rounded-lg px-2.5 py-1.5 text-gray-700 hover:bg-gray-100 hover:text-blue-700"
                  >
                    Accueil
                  </Link>
                  <Link
                    href="/offres"
                    className="rounded-lg px-2.5 py-1.5 text-gray-700 hover:bg-gray-100 hover:text-blue-700"
                  >
                    Offres
                  </Link>
                  <Link
                    href="/dashboard/candidat"
                    className="rounded-lg px-2.5 py-1.5 text-gray-700 hover:bg-gray-100 hover:text-blue-700"
                  >
                    Candidat
                  </Link>
                  <Link
                    href="/connexion"
                    className="rounded-lg border border-gray-300 px-3.5 py-1.5 text-xs font-semibold text-gray-800 hover:bg-gray-50"
                  >
                    Connexion
                  </Link>
                  <Link
                    href="/inscription"
                    className="rounded-lg bg-blue-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-800"
                  >
                    Inscription
                  </Link>
                </nav>
              </div>
            </header>

            <div className="flex-1">{children}</div>

            <footer className="border-t border-gray-200 bg-white/95 py-6 text-center text-xs text-gray-600">
              <div className="mx-auto max-w-6xl space-y-1 px-4">
                <p className="font-bold text-gray-800">
                  AKAZI BURUNDI — Plateforme d&apos;emploi et de recrutement
                </p>
                <p>
                  Contact :{" "}
                  <span className="font-semibold text-blue-700">
                    Tel : 62515736
                  </span>{" "}
                  •{" "}
                  <span className="font-semibold text-gray-800">
                    Edmond NYISHUYIMANA
                  </span>{" "}
                  • © {new Date().getFullYear()}
                </p>
              </div>
            </footer>
          </div>
        </div>
      </body>
    </html>
  );
}