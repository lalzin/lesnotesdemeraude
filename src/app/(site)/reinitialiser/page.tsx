import { changerMotDePasse } from "@/actions/auth";
import CadreCompte from "@/components/CadreCompte";
import Message from "@/components/Message";

export const metadata = { title: "Nouveau mot de passe" };

export default async function Reinitialiser({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const sp = await searchParams;
  return (
    <CadreCompte titre="Choisir un nouveau mot de passe">
      <Message erreur={sp.erreur} />
      <form action={changerMotDePasse} className="space-y-5">
        <div>
          <label htmlFor="mot_de_passe" className="etiquette">Nouveau mot de passe</label>
          <input id="mot_de_passe" name="mot_de_passe" type="password" required minLength={8} autoComplete="new-password" className="champ" />
          <p className="aide">8 caractères au minimum.</p>
        </div>
        <button className="btn btn-bleu w-full">Enregistrer le mot de passe</button>
      </form>
    </CadreCompte>
  );
}
