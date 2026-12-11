import { NextResponse } from "next/server";
import { requireUser } from "@/auth";
import { db } from "@/lib/db";
import { priceFor, stripe } from "@/lib/stripe";

export async function POST(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const form = await req.formData();
  const plan = form.get("plan");
  if (plan !== "PRO" && plan !== "TEAM") return NextResponse.json({ error: "bad plan" }, { status: 400 });

  let customer = user.stripeCustomer;
  if (!customer) {
    const c = await stripe.customers.create({ email: user.email ?? undefined, metadata: { userId: user.id } });
    customer = c.id;
    await db.user.update({ where: { id: user.id }, data: { stripeCustomer: customer } });
  }

  const base = process.env.APP_URL!;
  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer,
    client_reference_id: user.id,
    line_items: [{ price: priceFor(plan), quantity: 1 }],
    success_url: `${base}/dashboard?upgraded=1`,
    cancel_url: `${base}/dashboard`,
  });
  return NextResponse.redirect(session.url!, 303);
}
