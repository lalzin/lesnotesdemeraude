import Link from "next/link";
import { renvoyerActivation, seConnecter } from "@/actions/auth";
import CadreCompte from "@/components/CadreCompte";
import Message from "@/components/Message";

export const metadata = { title: "Se connecter" };

export default async function Connexion({ searchParams }: { searchParams: Promise<{ erreur?: string; ok?: string; suite?: string; nonactive?: string }> }) {
  const sp = await searchParams;
  return (
    <CadreCompte titre="Se connecter" chapo="Accédez à votre espace famille : inscriptions, échéancier et paiements.">
      <Message erreur={sp.erreur} ok={sp.ok} />
      {sp.nonactive && (
        <form action={renvoyerActivation} className="mb-6 rounded-xl bg-[#fdf0c8] p-4">
          <p>Votre compte n&apos;est pas encore activé : cliquez sur le lien reçu par e-mail.</p>
          <input type="hidden" name="email" value={sp.nonactive} />
          <button className="btn btn-contour btn-petit mt-3">Renvoyer le lien d&apos;activation</button>
        </form>
      )}
      <form action={seConnecter} className="space-y-5">
        <input type="hidden" name="suite" value={sp.suite ?? ""} />
        <div>
          <label htmlFor="email" className="etiquette">Adresse e-mail</label>
          <input id="email" name="email" type="email" required autoComplete="email" defaultValue={sp.nonactive} className="champ" />
        </div>
        <div>
          <label htmlFor="mot_de_passe" className="etiquette">Mot de passe</label>
          <input id="mot_de_passe" name="mot_de_passe" type="password" required autoComplete="current-password" className="champ" />
        </div>
        <button className="btn btn-bleu w-full">Se connecter</button>
      </form>
      <p className="mt-6 flex flex-wrap justify-between gap-3">
        <Link href="/mot-de-passe-oublie" className="lien">Mot de passe oublié</Link>
        <Link href="/inscription" className="lien">Créer un compte famille</Link>
      </p>
    </CadreCompte>
  );
}
