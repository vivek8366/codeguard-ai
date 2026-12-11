import type { Plan } from "@prisma/client";

export const PLANS: Record<Plan, { name: string; price: string; monthlyReviews: number; blurb: string }> = {
  FREE: { name: "Free", price: "$0", monthlyReviews: 10, blurb: "10 reviews a month, all repositories." },
  PRO: { name: "Pro", price: "$19/mo", monthlyReviews: 200, blurb: "200 reviews a month for active projects." },
  TEAM: { name: "Team", price: "$79/mo", monthlyReviews: 2000, blurb: "2,000 reviews a month for your whole team." },
};

export function startOfMonth(d = new Date()) {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}
