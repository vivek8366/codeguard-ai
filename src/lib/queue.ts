import { Queue } from "bullmq";
import IORedis from "ioredis";

export const QUEUE_NAME = "reviews";

export function createRedis() {
  return new IORedis(process.env.REDIS_URL ?? "redis://localhost:6379", { maxRetriesPerRequest: null });
}

const g = globalThis as unknown as { reviewQueue?: Queue };

export function getQueue() {
  if (!g.reviewQueue) g.reviewQueue = new Queue(QUEUE_NAME, { connection: createRedis() });
  return g.reviewQueue;
}

export async function enqueueReview(reviewId: string) {
  await getQueue().add(
    "review",
    { reviewId },
    { jobId: reviewId, attempts: 3, backoff: { type: "exponential", delay: 10_000 }, removeOnComplete: 1000, removeOnFail: 1000 },
  );
}
