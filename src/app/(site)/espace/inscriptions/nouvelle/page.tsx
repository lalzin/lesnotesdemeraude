import Link from "next/link";
import { redirect } from "next/navigation";
import { demanderInscription } from "@/actions/famille";
import Message from "@/components/Message";
import { exigerFamille, familleComplete } from "@/lib/auth";
import { ACTIVITES, INSTRUMENTS, SITES, estAdulte, type Activite } from "@/lib/pricing";
import { db } from "@/lib/supabase/admin";
import type { Member } from "@/lib/types";

export default async function Nouvelle({ searchParams }: { searchParams: Promise<{ eleve?: string; erreur?: string }> }) {
  const sp = await searchParams;
  const { famille } = await exigerFamille();
  if (!familleComplete(famille)) redirect("/espace/famille?erreur=" + encodeURIComponent("Complétez d'abord les coordonnées de votre famille."));
  const { data } = await db().from("members").select("*").eq("family_id", famille.id).order("date_naissance");
  const membres = (data as Member[]) ?? [];
  if (membres.length === 0) redirect("/espace/famille?erreur=" + encodeURIComponent("Ajoutez d'abord un élève."));
  const eleve = membres.find((m) => m.id === sp.eleve) ?? (membres.length === 1 ? membres[0] : null);

  if (!eleve)
    return (
      <div className="max-w-xl">
        <h2 className="text-3xl">Qui souhaitez-vous inscrire ?</h2>
        <ul className="mt-6 space-y-3">
          {membres.map((m) => (
            <li key={m.id}>
              <Link href={`/espace/inscriptions/nouvelle?eleve=${m.id}`} className="carte flex items-center justify-between hover:border-bleu-fonce">
                <strong>{m.prenom} {m.nom}</strong>
                <span className="text-galet">{estAdulte(m.date_naissance) ? "Adulte" : "Enfant"}</span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-6"><Link href="/espace/famille" className="lien">Ajouter un autre élève</Link></p>
      </div>
    );

  const adulte = estAdulte(eleve.date_naissance);
  const choix = (Object.keys(ACTIVITES) as Activite[]).filter(
    (a) => ACTIVITES[a].public === "tous" || ACTIVITES[a].public === (adulte ? "adulte" : "enfant")
  );

  return (
    <form action={demanderInscription} className="carte max-w-2xl space-y-6">
      <Message erreur={sp.erreur} />
      <h2 className="text-3xl">Inscription de {eleve.prenom}</h2>
      <input type="hidden" name="eleve" value={eleve.id} />

      <fieldset>
        <legend className="etiquette">Cours demandé</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {choix.map((a) => (
            <label key={a} className="flex cursor-pointer items-start gap-3 rounded-lg border border-brume p-3 has-[:checked]:border-bleu-fonce has-[:checked]:bg-ecume">
              <input type="radio" name="activite" value={a} required className="mt-1 h-4 w-4 accent-bleu-fonce" />
              <span>
                <span className="font-semibold">{ACTIVITES[a].titre}</span>
                {ACTIVITES[a].precision && <span className="block text-sm text-galet">{ACTIVITES[a].precision}</span>}
              </span>
            </label>
          ))}
        </div>
        <p className="aide">Un élève peut suivre plusieurs cours : envoyez une demande par cours.</p>
      </fieldset>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="instrument" className="etiquette">Instrument</label>
          <select id="instrument" name="instrument" defaultValue="" className="champ">
            <option value="">Sans objet</option>
            {INSTRUMENTS.map((i) => <option key={i}>{i}</option>)}
          </select>
          <p className="aide">À préciser pour un cours d&apos;instrument ou de chant individuel.</p>
        </div>
        <div>
          <label htmlFor="site" className="etiquette">Site souhaité</label>
          <select id="site" name="site" required defaultValue="" className="champ">
            <option value="" disabled>Choisir</option>
            {SITES.map((s) => <option key={s}>{s}</option>)}
          </select>
          <p className="aide">Tous les cours n&apos;existent pas sur les deux sites : voir la page Cours.</p>
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div><label htmlFor="voeu_2" className="etiquette">2e vœu (facultatif)</label><input id="voeu_2" name="voeu_2" placeholder="Guitare à Saint-Briac" className="champ" /></div>
        <div><label htmlFor="voeu_3" className="etiquette">3e vœu (facultatif)</label><input id="voeu_3" name="voeu_3" className="champ" /></div>
      </div>

      <div>
        <label htmlFor="commentaire" className="etiquette">Précisions pour le bureau (facultatif)</label>
        <textarea id="commentaire" name="commentaire" rows={3} placeholder="Niveau, professeur de l'an dernier, disponibilités, demande de prêt d'instrument" className="champ" />
      </div>

      <label className="flex items-start gap-3"><input type="checkbox" name="nouvel_eleve" defaultChecked className="mt-1 h-4 w-4 accent-bleu-fonce" /><span>{eleve.prenom} est un nouvel élève de l&apos;école</span></label>
      <label className="flex items-start gap-3 rounded-xl bg-ecume p-4">
        <input type="checkbox" name="engagement" required className="mt-1 h-4 w-4 accent-bleu-fonce" />
        <span>J&apos;ai lu le règlement intérieur de l&apos;école. L&apos;engagement de l&apos;élève vaut pour l&apos;année entière : aucun remboursement n&apos;est possible en cours d&apos;année.</span>
      </label>

      <div className="flex flex-wrap gap-3">
        <button className="btn btn-bleu">Envoyer la demande</button>
        <Link href="/espace" className="btn btn-contour">Revenir à mes inscriptions</Link>
      </div>
    </form>
  );
}
