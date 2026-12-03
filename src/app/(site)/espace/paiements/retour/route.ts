import { redirect } from "next/navigation";
import { getStripe, stripeConfigure, traiterPaiementReussi } from "@/lib/stripe";

// Retour de la page de paiement Stripe. On enregistre le paiement tout de
// suite, sans attendre le webhook (qui fera la même chose, sans doublon).
export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("session_id");
  let etat = "abandonne";
  if (id && stripeConfigure()) {
    try {
      const session = await getStripe().checkout.sessions.retrieve(id, { expand: ["payment_intent"] });
      const pi = session.payment_intent;
      if (pi && typeof pi !== "string" && pi.status === "succeeded") {
        await traiterPaiementReussi(pi);
        etat = "recu";
      }
    } catch (e) {
      console.error("[retour paiement]", e);
    }
  }
  redirect(`/espace/paiements?paiement=${etat}`);
}
