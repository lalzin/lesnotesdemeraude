import { ajouterEleve, enregistrerFamille, retirerEleve } from "@/actions/famille";
import Message from "@/components/Message";
import { exigerFamille } from "@/lib/auth";
import { dateLongue } from "@/lib/dates";
import { COMMUNES, COMMUNES_PASS_CULTURE, COMMUNES_QF, estAdulte } from "@/lib/pricing";
import { db } from "@/lib/supabase/admin";
import type { Member } from "@/lib/types";

export default async function Famille({ searchParams }: { searchParams: Promise<{ ok?: string; erreur?: string }> }) {
  const sp = await searchParams;
  const { famille: f } = await exigerFamille();
  const { data } = await db().from("members").select("*").eq("family_id", f.id).order("date_naissance");
  const membres = (data as Member[]) ?? [];

  return (
    <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr]">
      <div>
        <Message {...sp} />
        <form action={enregistrerFamille} className="carte space-y-5">
          <h2 className="text-3xl">Coordonnées</h2>
          <p className="text-galet">Le responsable du compte : un parent, ou vous-même si vous êtes l&apos;élève.</p>
          <div className="grid gap-5 sm:grid-cols-2">
            <div><label htmlFor="prenom" className="etiquette">Prénom</label><input id="prenom" name="prenom" required defaultValue={f.prenom ?? ""} autoComplete="given-name" className="champ" /></div>
            <div><label htmlFor="nom" className="etiquette">Nom</label><input id="nom" name="nom" required defaultValue={f.nom ?? ""} autoComplete="family-name" className="champ" /></div>
          </div>
          <div><label htmlFor="telephone" className="etiquette">Téléphone</label><input id="telephone" name="telephone" type="tel" required defaultValue={f.telephone ?? ""} autoComplete="tel" className="champ sm:max-w-xs" /></div>
          <div><label htmlFor="adresse" className="etiquette">Adresse</label><input id="adresse" name="adresse" required defaultValue={f.adresse ?? ""} autoComplete="street-address" className="champ" /></div>
          <div className="grid gap-5 sm:grid-cols-[9rem_1fr]">
            <div><label htmlFor="code_postal" className="etiquette">Code postal</label><input id="code_postal" name="code_postal" required inputMode="numeric" defaultValue={f.code_postal ?? ""} autoComplete="postal-code" className="champ" /></div>
            <div><label htmlFor="ville" className="etiquette">Ville</label><input id="ville" name="ville" required defaultValue={f.ville ?? ""} autoComplete="address-level2" className="champ" /></div>
          </div>
          <div>
            <label htmlFor="commune" className="etiquette">Commune de résidence pour le tarif</label>
            <select id="commune" name="commune" required defaultValue={f.commune ?? ""} className="champ sm:max-w-sm">
              <option value="" disabled>Choisir</option>
              {COMMUNES.map((c) => <option key={c.nom} value={c.nom}>{c.nom}</option>)}
            </select>
            <p className="aide">Le tarif dépend de la subvention de votre commune. Un justificatif de domicile est obligatoire : déposez-le dans l&apos;onglet « Mes justificatifs ».</p>
          </div>

          <h3 className="pt-3 text-2xl">Second parent (facultatif)</h3>
          <div><label htmlFor="parent2_nom" className="etiquette">Nom et prénom</label><input id="parent2_nom" name="parent2_nom" defaultValue={f.parent2_nom ?? ""} className="champ" /></div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div><label htmlFor="parent2_telephone" className="etiquette">Téléphone</label><input id="parent2_telephone" name="parent2_telephone" type="tel" defaultValue={f.parent2_telephone ?? ""} className="champ" /></div>
            <div><label htmlFor="parent2_email" className="etiquette">E-mail</label><input id="parent2_email" name="parent2_email" type="email" defaultValue={f.parent2_email ?? ""} className="champ" /></div>
          </div>

          <h3 className="pt-3 text-2xl">Aides et autorisations</h3>
          <div>
            <label htmlFor="quotient_familial" className="etiquette">Quotient familial CAF (facultatif)</label>
            <input id="quotient_familial" name="quotient_familial" inputMode="numeric" pattern="\d*" defaultValue={f.quotient_familial ?? ""} className="champ max-w-40" />
            <p className="aide">
              Habitants de {COMMUNES_QF.join(", ").replace(/, ([^,]*)$/, " et $1")} : une réduction est possible. De 10 à 50 % sur les cours enfants jusqu&apos;à un quotient de 1 300. Déposez le dernier courrier de la CAF dans l&apos;onglet « Mes justificatifs » : la réduction s&apos;applique une fois ce courrier validé par le bureau.
            </p>
          </div>
          {f.quotient_familial != null && COMMUNES_QF.includes(f.commune ?? "") && (
            <p className={`rounded-lg p-3 text-sm ${f.quotient_valide ? "bg-[#d9f2e6]" : "bg-[#fdf0c8]"}`}>
              {f.quotient_valide ? "Votre quotient familial est vérifié : la réduction est appliquée à vos tarifs." : "Quotient en attente : déposez le courrier de la CAF dans l'onglet « Mes justificatifs », la réduction s'appliquera une fois validé."}
            </p>
          )}
          <fieldset>
            <legend className="etiquette">Percevez-vous l&apos;allocation de rentrée scolaire (ARS) ?</legend>
            <div className="mt-1 flex gap-6">
              <label className="flex items-center gap-2"><input type="radio" name="allocation_rentree" value="oui" required defaultChecked={f.allocation_rentree === true} className="h-4 w-4 accent-bleu-fonce" /> Oui</label>
              <label className="flex items-center gap-2"><input type="radio" name="allocation_rentree" value="non" required defaultChecked={f.allocation_rentree === false} className="h-4 w-4 accent-bleu-fonce" /> Non</label>
            </div>
            <p className="aide">Réponse obligatoire, demandée par l&apos;association.</p>
          </fieldset>
          <label className="flex items-start gap-3">
            <input type="checkbox" name="pass_culture" defaultChecked={f.pass_culture} className="mt-1 h-4 w-4 accent-bleu-fonce" />
            <span>Je remettrai un Pass Culture de ma commune<span className="aide block">Habitants de {COMMUNES_PASS_CULTURE.join(", ").replace(/, ([^,]*)$/, " et $1")}. Remettez-le au bureau : son montant est déduit de ce qu&apos;il vous reste à régler.</span></span>
          </label>
          <label className="flex items-start gap-3"><input type="checkbox" name="droit_image" defaultChecked={f.droit_image} className="mt-1 h-4 w-4 accent-bleu-fonce" /><span>J&apos;autorise l&apos;association à publier des photos des élèves de ma famille prises lors des activités, sur ses supports papier et Internet</span></label>
          <button className="btn btn-bleu">Enregistrer mes informations</button>
        </form>
      </div>

      <div className="space-y-6">
        <div className="carte">
          <h2 className="text-3xl">Élèves</h2>
          {membres.length === 0 ? (
            <p className="mt-3 text-galet">Ajoutez chaque personne qui prendra des cours : vos enfants, vous-même, votre conjoint.</p>
          ) : (
            <ul className="mt-4 divide-y divide-brume">
              {membres.map((m) => (
                <li key={m.id} className="flex items-center justify-between gap-3 py-3">
                  <span>
                    <strong>{m.prenom} {m.nom}</strong>
                    <span className="block text-sm text-galet">
                      {estAdulte(m.date_naissance) ? "Adulte" : "Enfant"}, né(e) le {dateLongue(m.date_naissance)}{m.classe ? `, ${m.classe}` : ""}
                    </span>
                  </span>
                  <form action={retirerEleve}><input type="hidden" name="id" value={m.id} /><button className="lien text-sm">Retirer</button></form>
                </li>
              ))}
            </ul>
          )}
        </div>
        <form action={ajouterEleve} className="carte space-y-4">
          <h3 className="text-2xl">Ajouter un élève</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label htmlFor="e_prenom" className="etiquette">Prénom</label><input id="e_prenom" name="prenom" required className="champ" /></div>
            <div><label htmlFor="e_nom" className="etiquette">Nom</label><input id="e_nom" name="nom" required defaultValue={f.nom ?? ""} className="champ" /></div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label htmlFor="e_naissance" className="etiquette">Date de naissance</label><input id="e_naissance" name="date_naissance" type="date" required className="champ" /></div>
            <div><label htmlFor="e_classe" className="etiquette">Classe (enfants)</label><input id="e_classe" name="classe" placeholder="CE2" className="champ" /></div>
          </div>
          <button className="btn btn-contour">Ajouter l&apos;élève</button>
        </form>
      </div>
    </div>
  );
}
