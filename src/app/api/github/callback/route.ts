import { NextResponse } from "next/server";
import { requireUser } from "@/auth";
import { db } from "@/lib/db";
import { getApp, installationClient } from "@/lib/github";

export const runtime = "nodejs";

/** GitHub redirects here after someone installs the app (the app's "Setup URL"). */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const base = process.env.APP_URL ?? url.origin;
  const user = await requireUser();
  if (!user) return NextResponse.redirect(`${base}/`);

  const installationId = Number(url.searchParams.get("installation_id"));
  if (!installationId) return NextResponse.redirect(`${base}/dashboard`);

  const { data } = await getApp().octokit.rest.apps.getInstallation({ installation_id: installationId });
  const account = data.account && "login" in data.account ? data.account.login : "unknown";

  const installation = await db.installation.upsert({
    where: { githubInstallId: installationId },
    update: { userId: user.id, accountLogin: account },
    create: { githubInstallId: installationId, userId: user.id, accountLogin: account },
  });

  const octokit = await installationClient(installationId);
  const repos = await octokit.paginate(octokit.rest.apps.listReposAccessibleToInstallation, { per_page: 100 });
  for (const r of repos) {
    await db.repository.upsert({
      where: { githubRepoId: r.id },
      update: { fullName: r.full_name, installationId: installation.id },
      create: { githubRepoId: r.id, fullName: r.full_name, installationId: installation.id },
    });
  }
  return NextResponse.redirect(`${base}/dashboard`);
}
