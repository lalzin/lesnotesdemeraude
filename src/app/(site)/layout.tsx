import Entete from "@/components/Entete";
import PiedDePage from "@/components/PiedDePage";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a href="#contenu" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-full focus:bg-bouee focus:px-4 focus:py-2">
        Aller au contenu
      </a>
      <Entete />
      <main id="contenu" className="flex-1">{children}</main>
      <PiedDePage />
    </>
  );
}
