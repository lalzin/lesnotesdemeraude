import { confirmerJeton } from "@/actions/auth";
import CadreCompte from "@/components/CadreCompte";

export const metadata = { title: "Confirmation", robots: { index: false } };

// Le lien de l'e-mail mène ici ; la confirmation ne se fait qu'au clic sur le
// bouton, pour que les antivirus qui ouvrent les liens ne consomment pas le jeton.
export default async function Confirmer({ searchParams }: { searchParams: Promise<{ jeton?: string; type?: string }> }) {
  const sp = await searchParams;
  const mdp = sp.type === "recovery";
  return (
    <CadreCompte titre={mdp ? "Choisir un nouveau mot de passe" : "Activer votre compte famille"}>
      <p>{mdp ? "Confirmez pour choisir votre nouveau mot de passe." : "Confirmez votre adresse e-mail pour ouvrir votre espace famille."}</p>
      <form action={confirmerJeton} className="mt-6">
        <input type="hidden" name="jeton" value={sp.jeton ?? ""} />
        <input type="hidden" name="type" value={sp.type ?? ""} />
        <button className="btn btn-bleu w-full">{mdp ? "Continuer" : "Activer mon compte"}</button>
      </form>
    </CadreCompte>
  );
}
