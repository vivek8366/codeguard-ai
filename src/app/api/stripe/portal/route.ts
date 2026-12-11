import { NextResponse } from "next/server";
import { requireUser } from "@/auth";
import { stripe } from "@/lib/stripe";

export async function POST() {
  const user = await requireUser();
  if (!user?.stripeCustomer) return NextResponse.json({ error: "no subscription" }, { status: 400 });
  const session = await stripe.billingPortal.sessions.create({
    customer: user.stripeCustomer,
    return_url: `${process.env.APP_URL}/dashboard`,
  });
  return NextResponse.redirect(session.url, 303);
}
