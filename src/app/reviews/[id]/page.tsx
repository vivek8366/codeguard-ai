import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/auth";
import { db } from "@/lib/db";
import { ScoreBadge, SeverityBadge, StatusBadge } from "@/components/Badges";

const ORDER = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 } as const;

export default async function ReviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  if (!user) redirect("/");

  const review = await db.review.findUnique({
    where: { id },
    include: { repo: { include: { installation: true } }, findings: true },
  });
  if (!review || review.repo.installation.userId !== user.id) notFound();

  const findings = [...review.findings].sort((a, b) => ORDER[a.severity] - ORDER[b.severity]);

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <Link href="/dashboard" className="text-sm text-accent hover:underline">Back to dashboard</Link>

      <div className="mt-4 flex items-start justify-between gap-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{review.prTitle}</h1>
          <a href={review.prUrl} className="font-mono text-sm text-low hover:underline">
            {review.repo.fullName}#{review.prNumber}
          </a>
        </div>
        <div className="text-right">
          <div className="text-3xl"><ScoreBadge score={review.score} /></div>
          <StatusBadge status={review.status} />
        </div>
      </div>

      {review.error && <p className="mt-4 rounded-md bg-crit/10 p-3 text-sm text-crit">Review failed: {review.error}</p>}
      {review.summary && <p className="mt-6 text-lg leading-relaxed">{review.summary}</p>}

      <h2 className="mt-10 text-lg font-semibold">Findings ({findings.length})</h2>
      {review.status === "DONE" && findings.length === 0 && (
        <p className="mt-3 rounded-lg border border-dashed border-line p-6 text-sm text-low">No issues found in the changed lines.</p>
      )}
      <ul className="mt-3 space-y-3">
        {findings.map((f) => (
          <li key={f.id} className="rounded-lg border border-line bg-white p-4">
            <div className="flex items-center gap-2">
              <SeverityBadge severity={f.severity} />
              <span className="text-xs text-low">{f.category.toLowerCase()}</span>
            </div>
            <p className="mt-2 font-semibold">{f.title}</p>
            <p className="mt-1 font-mono text-xs text-low">{f.file}{f.line ? `:${f.line}` : ""}</p>
            <p className="mt-2 text-sm leading-relaxed">{f.explanation}</p>
            {f.suggestion && (
              <p className="mt-3 rounded bg-mist p-3 text-sm"><span className="font-medium">Suggested fix: </span>{f.suggestion}</p>
            )}
          </li>
        ))}
      </ul>
    </main>
  );
}
