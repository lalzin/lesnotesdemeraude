import type Stripe from "stripe";
import { STRIPE_WEBHOOK_SECRET } from "@/lib/config";
import { getStripe, stripeConfigure, traiterPaiementReussi } from "@/lib/stripe";

// Stripe appelle cette adresse à chaque paiement. À déclarer dans le tableau
// de bord Stripe avec l'événement payment_intent.succeeded.
export async function POST(request: Request) {
  if (!stripeConfigure() || !STRIPE_WEBHOOK_SECRET)
    return new Response("Stripe non configuré", { status: 503 });

  const signature = request.headers.get("stripe-signature") ?? "";
  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(
      await request.text(),
      signature,
      STRIPE_WEBHOOK_SECRET
    );
  } catch {
    return new Response("Signature invalide", { status: 400 });
  }

  if (event.type === "payment_intent.succeeded") {
    await traiterPaiementReussi(event.data.object);
  }
  return Response.json({ recu: true });
}
