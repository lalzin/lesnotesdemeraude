import Link from "next/link";
import { creerCompte, renvoyerActivation } from "@/actions/auth";
import CadreCompte from "@/components/CadreCompte";
import Message from "@/components/Message";

export const metadata = { title: "Créer un compte famille" };

export default async function Inscription({ searchParams }: { searchParams: Promise<{ erreur?: string; envoye?: string }> }) {
  const sp = await searchParams;
  if (sp.envoye)
    return (
      <CadreCompte titre="Consultez votre boîte e-mail">
        <p>Nous venons d&apos;envoyer un lien d&apos;activation à <strong>{sp.envoye}</strong>. Cliquez dessus pour ouvrir votre espace famille.</p>
        <p className="mt-3 text-galet">Rien reçu après quelques minutes ? Regardez dans les courriers indésirables.</p>
        <form action={renvoyerActivation} className="mt-6">
          <input type="hidden" name="email" value={sp.envoye} />
          <button className="btn btn-contour">Renvoyer le lien</button>
        </form>
      </CadreCompte>
    );
  return (
    <CadreCompte titre="Créer un compte famille" chapo="Un seul compte pour toute la famille : vous y ajoutez ensuite les élèves, enfants comme adultes.">
      <Message erreur={sp.erreur} />
      <form action={creerCompte} className="space-y-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="prenom" className="etiquette">Prénom</label>
            <input id="prenom" name="prenom" required autoComplete="given-name" className="champ" />
          </div>
          <div>
            <label htmlFor="nom" className="etiquette">Nom</label>
            <input id="nom" name="nom" required autoComplete="family-name" className="champ" />
          </div>
        </div>
        <div>
          <label htmlFor="email" className="etiquette">Adresse e-mail</label>
          <input id="email" name="email" type="email" required autoComplete="email" className="champ" />
          <p className="aide">Nous y envoyons la confirmation du compte, les validations et les rappels d&apos;échéance.</p>
        </div>
        <div>
          <label htmlFor="mot_de_passe" className="etiquette">Mot de passe</label>
          <input id="mot_de_passe" name="mot_de_passe" type="password" required minLength={8} autoComplete="new-password" className="champ" />
          <p className="aide">8 caractères au minimum.</p>
        </div>
        <button className="btn btn-bleu w-full">Créer mon compte</button>
      </form>
      <p className="mt-6 text-center">Déjà un compte ? <Link href="/connexion" className="lien">Se connecter</Link></p>
    </CadreCompte>
  );
}
