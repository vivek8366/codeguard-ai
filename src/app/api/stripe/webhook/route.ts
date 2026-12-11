import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { db } from "@/lib/db";
import { planForPrice, stripe } from "@/lib/stripe";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const body = await req.text();
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, req.headers.get("stripe-signature") ?? "", process.env.STRIPE_WEBHOOK_SECRET!);
  } catch {
    return NextResponse.json({ error: "invalid signature" }, { status: 400 });
  }

  switch (event.type) {
    case "checkout.session.completed": {
      const s = event.data.object as Stripe.Checkout.Session;
      if (s.mode === "subscription" && s.subscription && s.client_reference_id) {
        const sub = await stripe.subscriptions.retrieve(s.subscription as string);
        await db.user.update({
          where: { id: s.client_reference_id },
          data: { plan: planForPrice(sub.items.data[0]?.price.id), stripeCustomer: s.customer as string },
        });
      }
      break;
    }
    case "customer.subscription.updated":
    case "customer.subscription.deleted": {
      const sub = event.data.object as Stripe.Subscription;
      const active = sub.status === "active" || sub.status === "trialing";
      await db.user.updateMany({
        where: { stripeCustomer: sub.customer as string },
        data: { plan: active ? planForPrice(sub.items.data[0]?.price.id) : "FREE" },
      });
      break;
    }
  }
  return NextResponse.json({ received: true });
}
