import type { Metadata } from "next";
import { Gloock, Hanken_Grotesk } from "next/font/google";
import "./globals.css";
import { SITE_URL } from "@/lib/config";

const gloock = Gloock({ variable: "--font-gloock", weight: "400", subsets: ["latin"] });
const hanken = Hanken_Grotesk({ variable: "--font-hanken", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Les Notes d'Émeraude — École de musique intercommunale de la Côte d'Émeraude",
    template: "%s — Les Notes d'Émeraude",
  },
  description:
    "École de musique associative à Pleurtuit et Saint-Briac-sur-Mer : instruments, chant, chorales, éveil musical et orchestre pour enfants et adultes.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr" className={`${gloock.variable} ${hanken.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
