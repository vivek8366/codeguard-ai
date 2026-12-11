import Stripe from "stripe";
import type { Plan } from "@prisma/client";

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY ?? "sk_test_placeholder");

export function priceFor(plan: Exclude<Plan, "FREE">) {
  return plan === "PRO" ? process.env.STRIPE_PRICE_PRO! : process.env.STRIPE_PRICE_TEAM!;
}

export function planForPrice(priceId?: string | null): Plan {
  if (priceId && priceId === process.env.STRIPE_PRICE_TEAM) return "TEAM";
  if (priceId && priceId === process.env.STRIPE_PRICE_PRO) return "PRO";
  return "FREE";
}
