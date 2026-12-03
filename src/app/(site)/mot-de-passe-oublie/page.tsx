import { demanderReinitialisation } from "@/actions/auth";
import CadreCompte from "@/components/CadreCompte";
import Message from "@/components/Message";

export const metadata = { title: "Mot de passe oublié" };

export default async function Oubli({ searchParams }: { searchParams: Promise<{ erreur?: string; ok?: string }> }) {
  const sp = await searchParams;
  return (
    <CadreCompte titre="Mot de passe oublié" chapo="Indiquez l'adresse e-mail de votre compte : nous vous envoyons un lien pour choisir un nouveau mot de passe.">
      <Message {...sp} />
      <form action={demanderReinitialisation} className="space-y-5">
        <div>
          <label htmlFor="email" className="etiquette">Adresse e-mail</label>
          <input id="email" name="email" type="email" required autoComplete="email" className="champ" />
        </div>
        <button className="btn btn-bleu w-full">Recevoir le lien</button>
      </form>
    </CadreCompte>
  );
}
