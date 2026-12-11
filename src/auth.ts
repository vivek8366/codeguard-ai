import NextAuth from "next-auth";
import GitHub from "next-auth/providers/github";
import { db } from "@/lib/db";

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [GitHub],
  session: { strategy: "jwt" },
  callbacks: {
    async jwt({ token, profile }) {
      // On first sign-in, create or update our own User row and remember its id.
      if (profile) {
        const user = await db.user.upsert({
          where: { githubId: Number(profile.id) },
          update: { login: String(profile.login), email: profile.email ?? null, avatarUrl: String(profile.avatar_url ?? "") },
          create: { githubId: Number(profile.id), login: String(profile.login), email: profile.email ?? null, avatarUrl: String(profile.avatar_url ?? "") },
        });
        token.uid = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      (session.user as { id?: string }).id = token.uid as string;
      return session;
    },
  },
});

export async function requireUser() {
  const session = await auth();
  const id = (session?.user as { id?: string } | undefined)?.id;
  if (!id) return null;
  return db.user.findUnique({ where: { id } });
}
