import Titre from "@/components/Titre";
import { ECOLE } from "@/lib/site";

export const metadata = { title: "Mentions légales et données personnelles" };

export default function Mentions() {
  return (
    <>
      <Titre titre="Mentions légales et données personnelles" />
      <div className="conteneur max-w-3xl space-y-10 py-14">
        <section>
          <h2 className="text-3xl">Éditeur du site</h2>
          <p className="mt-3">Association Les Notes d&apos;Émeraude, école de musique intercommunale de la Côte d&apos;Émeraude (association loi 1901). Siège : {ECOLE.siege}. Téléphone : 02 99 88 70 15. E-mail : {ECOLE.email}.</p>
          <p className="mt-3">Hébergement : Vercel Inc. (site) et Supabase (base de données).</p>
        </section>
        <section>
          <h2 className="text-3xl">Vos données personnelles</h2>
          <p className="mt-3">Les informations saisies dans votre compte famille servent uniquement à gérer les inscriptions, les cours et les règlements. Elles sont conservées jusqu&apos;à leur modification ou à leur suppression, demandée à la fin de l&apos;activité.</p>
          <p className="mt-3">Conformément au RGPD, vous pouvez accéder à vos données, les rectifier, demander leur effacement, limiter leur traitement ou vous y opposer pour un motif légitime. Écrivez au président de l&apos;école de musique : <a className="lien" href={`mailto:${ECOLE.email}`}>{ECOLE.email}</a>.</p>
        </section>
        <section>
          <h2 className="text-3xl">Paiement en ligne</h2>
          <p className="mt-3">Les paiements par carte sont traités par Stripe. L&apos;association ne voit ni ne conserve votre numéro de carte. Si vous choisissez le prélèvement automatique des échéances, Stripe mémorise votre carte pour ces seuls prélèvements ; vous pouvez l&apos;arrêter à tout moment depuis votre espace famille.</p>
          <p className="mt-3">L&apos;engagement de l&apos;élève vaut pour l&apos;année entière : aucun remboursement n&apos;est possible en cours d&apos;année.</p>
        </section>
        <section>
          <h2 className="text-3xl">Droit à l&apos;image</h2>
          <p className="mt-3">Pour ses supports papier et Internet, l&apos;association réalise des reportages photo lors des activités et des manifestations. Elle demande au préalable votre autorisation, que vous donnez ou refusez dans votre compte famille.</p>
        </section>
      </div>
    </>
  );
}
