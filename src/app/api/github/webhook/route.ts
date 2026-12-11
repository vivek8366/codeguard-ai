import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { enqueueReview } from "@/lib/queue";
import { PLANS, startOfMonth } from "@/lib/plans";

export const runtime = "nodejs";

function validSignature(body: string, header: string | null) {
  if (!header) return false;
  const expected = "sha256=" + crypto.createHmac("sha256", process.env.GITHUB_WEBHOOK_SECRET!).update(body).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(header);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

const REVIEW_ACTIONS = new Set(["opened", "synchronize", "reopened", "ready_for_review"]);

export async function POST(req: Request) {
  const body = await req.text();
  if (!validSignature(body, req.headers.get("x-hub-signature-256"))) {
    return NextResponse.json({ error: "invalid signature" }, { status: 401 });
  }

  const event = req.headers.get("x-github-event");
  const payload = JSON.parse(body);

  if (event === "installation" && payload.action === "deleted") {
    await db.installation.deleteMany({ where: { githubInstallId: payload.installation.id } });
    return NextResponse.json({ ok: true });
  }

  if (event !== "pull_request" || !REVIEW_ACTIONS.has(payload.action)) {
    return NextResponse.json({ ignored: true });
  }

  const pr = payload.pull_request;
  if (pr.draft) return NextResponse.json({ ignored: "draft" });

  const repo = await db.repository.findUnique({
    where: { githubRepoId: payload.repository.id },
    include: { installation: { include: { user: true } } },
  });
  if (!repo || !repo.enabled) return NextResponse.json({ ignored: "repo not connected" });

  // Enforce the monthly plan limit.
  const user = repo.installation.user;
  const used = await db.review.count({
    where: { createdAt: { gte: startOfMonth() }, repo: { installation: { userId: user.id } } },
  });
  if (used >= PLANS[user.plan].monthlyReviews) return NextResponse.json({ ignored: "plan limit reached" });

  try {
    const review = await db.review.create({
      data: { repoId: repo.id, prNumber: pr.number, prTitle: pr.title, prUrl: pr.html_url, headSha: pr.head.sha },
    });
    await enqueueReview(review.id);
  } catch (e: unknown) {
    // Unique violation means this exact commit was already queued. Safe to ignore.
    if ((e as { code?: string }).code !== "P2002") throw e;
  }
  return NextResponse.json({ queued: true });
}
