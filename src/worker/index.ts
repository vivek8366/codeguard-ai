import { Worker } from "bullmq";
import { db } from "@/lib/db";
import { fetchPrDiff, postComment } from "@/lib/github";
import { QUEUE_NAME, createRedis } from "@/lib/queue";
import { formatComment, reviewDiff, scoreFindings } from "@/lib/review";

async function processReview(reviewId: string) {
  const review = await db.review.findUniqueOrThrow({
    where: { id: reviewId },
    include: { repo: { include: { installation: true } } },
  });
  await db.review.update({ where: { id: reviewId }, data: { status: "RUNNING", error: null } });

  const [owner, name] = review.repo.fullName.split("/");
  const installId = review.repo.installation.githubInstallId;

  const { diff } = await fetchPrDiff(installId, owner, name, review.prNumber);
  const result = diff
    ? await reviewDiff(review.prTitle, diff)
    : { summary: "No reviewable code changes (lockfiles, binaries, or generated files only).", findings: [] };

  const score = scoreFindings(result.findings);
  await db.$transaction([
    db.finding.deleteMany({ where: { reviewId } }),
    db.finding.createMany({
      data: result.findings.map((f) => ({
        reviewId,
        file: f.file,
        line: f.line ?? null,
        category: f.category,
        severity: f.severity,
        title: f.title,
        explanation: f.explanation,
        suggestion: f.suggestion ?? null,
      })),
    }),
    db.review.update({ where: { id: reviewId }, data: { status: "DONE", score, summary: result.summary } }),
  ]);

  const link = `${process.env.APP_URL}/reviews/${reviewId}`;
  await postComment(installId, owner, name, review.prNumber, formatComment(result, score, link));
}

const worker = new Worker(QUEUE_NAME, async (job) => processReview(job.data.reviewId), {
  connection: createRedis(),
  concurrency: 3,
  limiter: { max: 20, duration: 60_000 }, // stay inside AI rate limits
});

worker.on("failed", async (job, err) => {
  console.error(`review ${job?.data.reviewId} failed:`, err.message);
  if (job && job.attemptsMade >= (job.opts.attempts ?? 1)) {
    await db.review.update({ where: { id: job.data.reviewId }, data: { status: "FAILED", error: err.message.slice(0, 500) } });
  }
});

console.log("CodeGuard worker listening on queue:", QUEUE_NAME);
