import { App } from "octokit";

let app: App | null = null;

export function getApp() {
  if (!app) {
    app = new App({
      appId: process.env.GITHUB_APP_ID!,
      privateKey: (process.env.GITHUB_APP_PRIVATE_KEY ?? "").replace(/\\n/g, "\n"),
    });
  }
  return app;
}

export async function installationClient(installationId: number) {
  return getApp().getInstallationOctokit(installationId);
}

const SKIP = [/package-lock\.json$/, /yarn\.lock$/, /pnpm-lock\.yaml$/, /\.min\.(js|css)$/, /\.(png|jpe?g|gif|svg|ico|woff2?|pdf|zip)$/i, /(^|\/)(dist|build|node_modules|\.next)\//];
const MAX_DIFF_CHARS = 60_000;

/** Fetch the changed files of a PR and build one compact diff string for the model. */
export async function fetchPrDiff(installationId: number, owner: string, repo: string, prNumber: number) {
  const octokit = await installationClient(installationId);
  const files = await octokit.paginate(octokit.rest.pulls.listFiles, { owner, repo, pull_number: prNumber, per_page: 100 });

  let diff = "";
  let included = 0;
  for (const f of files) {
    if (!f.patch || SKIP.some((r) => r.test(f.filename))) continue;
    const chunk = `### ${f.filename} (${f.status}, +${f.additions}/-${f.deletions})\n${f.patch}\n\n`;
    if (diff.length + chunk.length > MAX_DIFF_CHARS) break;
    diff += chunk;
    included++;
  }
  return { diff, included, total: files.length };
}

export async function postComment(installationId: number, owner: string, repo: string, prNumber: number, body: string) {
  const octokit = await installationClient(installationId);
  await octokit.rest.issues.createComment({ owner, repo, issue_number: prNumber, body });
}
