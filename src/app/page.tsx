import { redirect } from "next/navigation";
import { auth, signIn } from "@/auth";
import { PLANS } from "@/lib/plans";

export default async function Home() {
  if (await auth()) redirect("/dashboard");

  return (
    <main className="mx-auto max-w-5xl px-6 py-16">
      <header className="flex items-center justify-between">
        <span className="text-lg font-bold tracking-tight">CodeGuard AI</span>
        <SignInButton label="Sign in" ghost />
      </header>

      <section className="mt-20 grid items-center gap-12 md:grid-cols-2">
        <div>
          <h1 className="text-4xl font-bold leading-tight tracking-tight md:text-5xl">
            Every pull request gets a careful second reviewer.
          </h1>
          <p className="mt-5 max-w-md text-lg text-low">
            Install the GitHub app and CodeGuard reads each PR, flags bugs and security risks, explains why, and posts
            a scored review as a comment.
          </p>
          <div className="mt-8"><SignInButton label="Continue with GitHub" /></div>
        </div>

        {/* The product's real output: the comment CodeGuard leaves on a PR. */}
        <div className="rounded-lg border border-line bg-white p-5 text-sm shadow-sm">
          <div className="flex items-baseline justify-between">
            <span className="font-semibold">CodeGuard AI review</span>
            <span className="font-mono text-lg font-medium text-med">63/100</span>
          </div>
          <p className="mt-2 text-low">Adds password reset by email. Token handling needs changes before merge.</p>
          <div className="mt-4 space-y-3">
            <div>
              <span className="rounded bg-crit px-2 py-0.5 text-xs font-medium text-white">critical</span>
              <span className="ml-2 font-medium">Reset token is never expired</span>
              <p className="mt-1 font-mono text-xs text-low">auth/reset.ts:42</p>
              <p className="mt-1">Tokens stay valid forever, so a leaked link allows account takeover. Store an expiry and check it on use.</p>
            </div>
            <div>
              <span className="rounded bg-med/15 px-2 py-0.5 text-xs font-medium text-med">medium</span>
              <span className="ml-2 font-medium">Unhandled rejection in sendMail</span>
              <p className="mt-1 font-mono text-xs text-low">auth/mail.ts:18</p>
            </div>
          </div>
        </div>
      </section>

      <section className="mt-24">
        <h2 className="text-2xl font-bold tracking-tight">Pricing</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {Object.values(PLANS).map((p) => (
            <div key={p.name} className="rounded-lg border border-line bg-white p-5">
              <div className="flex items-baseline justify-between">
                <span className="font-semibold">{p.name}</span>
                <span className="font-mono">{p.price}</span>
              </div>
              <p className="mt-3 text-sm text-low">{p.blurb}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}

function SignInButton({ label, ghost }: { label: string; ghost?: boolean }) {
  return (
    <form action={async () => { "use server"; await signIn("github", { redirectTo: "/dashboard" }); }}>
      <button className={ghost ? "text-sm font-medium hover:underline" : "rounded-md bg-accent px-5 py-2.5 font-medium text-white hover:bg-accent/90"}>
        {label}
      </button>
    </form>
  );
}
