import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser, signOut } from "@/auth";
import { db } from "@/lib/db";
import { PLANS, startOfMonth } from "@/lib/plans";
import { ScoreBadge, StatusBadge } from "@/components/Badges";

export default async function Dashboard() {
  const user = await requireUser();
  if (!user) redirect("/");

  const [repos, reviews, used] = await Promise.all([
    db.repository.findMany({ where: { installation: { userId: user.id } }, orderBy: { fullName: "asc" } }),
    db.review.findMany({
      where: { repo: { installation: { userId: user.id } } },
      include: { repo: true, _count: { select: { findings: true } } },
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
    db.review.count({ where: { createdAt: { gte: startOfMonth() }, repo: { installation: { userId: user.id } } } }),
  ]);

  const plan = PLANS[user.plan];
  const done = reviews.filter((r) => r.score !== null);
  const avg = done.length ? Math.round(done.reduce((n, r) => n + (r.score ?? 0), 0) / done.length) : null;
  const installUrl = `https://github.com/apps/${process.env.GITHUB_APP_SLUG}/installations/new`;

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <header className="flex items-center justify-between">
        <span className="text-lg font-bold tracking-tight">CodeGuard AI</span>
        <div className="flex items-center gap-4 text-sm">
          <span className="text-low">{user.login}</span>
          <form action={async () => { "use server"; await signOut({ redirectTo: "/" }); }}>
            <button className="font-medium hover:underline">Sign out</button>
          </form>
        </div>
      </header>

      <section className="mt-8 grid gap-4 md:grid-cols-3">
        <Stat label="Average score" value={avg === null ? "–" : String(avg)} />
        <Stat label="Reviews this month" value={`${used} / ${plan.monthlyReviews}`} />
        <div className="rounded-lg border border-line bg-white p-4">
          <p className="text-sm text-low">Plan</p>
          <p className="mt-1 text-xl font-semibold">{plan.name}</p>
          <div className="mt-3 flex gap-2">
            {user.plan === "FREE" ? (
              (["PRO", "TEAM"] as const).map((p) => (
                <form key={p} action="/api/stripe/checkout" method="post">
                  <input type="hidden" name="plan" value={p} />
                  <button className="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-white">Upgrade to {PLANS[p].name}</button>
                </form>
              ))
            ) : (
              <form action="/api/stripe/portal" method="post">
                <button className="rounded-md border border-line px-3 py-1.5 text-sm font-medium">Manage billing</button>
              </form>
            )}
          </div>
        </div>
      </section>

      <section className="mt-10">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Repositories</h2>
          <a href={installUrl} className="text-sm font-medium text-accent hover:underline">Add repositories on GitHub</a>
        </div>
        {repos.length === 0 ? (
          <p className="mt-3 rounded-lg border border-dashed border-line p-6 text-sm text-low">
            No repositories yet. Install the GitHub app and choose which repositories CodeGuard can review.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-line rounded-lg border border-line bg-white">
            {repos.map((r) => (
              <li key={r.id} className="px-4 py-3 font-mono text-sm">{r.fullName}</li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-semibold">Recent reviews</h2>
        {reviews.length === 0 ? (
          <p className="mt-3 rounded-lg border border-dashed border-line p-6 text-sm text-low">
            Open a pull request in a connected repository and its review will appear here.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-line rounded-lg border border-line bg-white">
            {reviews.map((r) => (
              <li key={r.id}>
                <Link href={`/reviews/${r.id}`} className="flex items-center gap-4 px-4 py-3 hover:bg-mist">
                  <div className="w-10 text-right"><ScoreBadge score={r.score} /></div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{r.prTitle}</p>
                    <p className="font-mono text-xs text-low">{r.repo.fullName}#{r.prNumber}</p>
                  </div>
                  <span className="text-sm text-low">{r._count.findings} findings</span>
                  <StatusBadge status={r.status} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-line bg-white p-4">
      <p className="text-sm text-low">{label}</p>
      <p className="mt-1 font-mono text-2xl font-medium">{value}</p>
    </div>
  );
}
