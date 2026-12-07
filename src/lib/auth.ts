/**
 * NextAuth v4 configuration + server-side session helper.
 *
 * Replaces the demo's fake `loginUser()` (which auto-created users and accepted
 * any 4+ char password). Real auth here: bcrypt-hashed passwords, JWT sessions,
 * role-based access, and the active learner resolved from a cookie so server
 * route handlers know which grade to drive the tutor with.
 *
 * Wire-up:
 *   1. Create `src/app/api/auth/[...nextauth]/route.ts` exporting GET/POST from
 *      `handlers` below (or `NextAuth(authOptions)` directly).
 *   2. Wrap the app in <SessionProvider> in layout.tsx.
 *   3. Replace LoginModal's `loginUser()` call with `signIn("credentials", ...)`.
 */

import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/credentials";
import { compare } from "bcryptjs";
import { prisma } from "./db";
import type { Role } from "./store";

/** Roles recognised by the academy. */
export const ROLES: Role[] = ["PARENT", "TEACHER", "ADMIN"];

export const authOptions: NextAuthOptions = {
  // JWT strategy keeps the app stateless on Vercel (no session DB row needed).
  session: { strategy: "jwt", maxAge: 30 * 24 * 60 * 60 }, // 30 days
  pages: { signIn: "/login" }, // add a /login page in production
  providers: [
    CredentialsProvider({
      name: "Midlands Academy",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const email = credentials?.email?.trim().toLowerCase();
        const password = credentials?.password ?? "";
        if (!email || password.length < 8) return null;

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user || !user.passwordHash) return null;
        const ok = await compare(password, user.passwordHash);
        if (!ok) return null;

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role as Role,
          province: user.province ?? undefined,
        } as const;
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as { role: Role }).role;
        token.province = (user as { province?: string }).province;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as { id?: string }).id = token.id as string;
        (session.user as { role?: Role }).role = token.role as Role;
        (session.user as { province?: string }).province = token.province as string | undefined;
      }
      return session;
    },
  },
  // Rotate secrets on every deploy — set NEXTAUTH_SECRET in Vercel env.
  secret: process.env.NEXTAUTH_SECRET,
};

/**
 * Resolve the signed-in user + their active learner for a server route handler.
 *
 * The active learner id is carried in the `mta-active-learner` cookie (set by
 * the client store on switch). Server-side we look it up in Postgres so a
 * tampered cookie can't escalate to another family's learner.
 */
export interface SessionUser {
  user: { id: string; email: string; name: string; role: Role; province?: string };
  activeLearner: { id: string; name: string; grade: string } | null;
}

export async function getSessionUser(): Promise<SessionUser | null> {
  // Imported lazily so this module stays importable in non-request contexts.
  const { getServerSession } = await import("next-auth");
  // `headers()`/`cookies()` from next/headers give us the request cookies.
  const { cookies } = await import("next/headers");
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) return null;

  const dbUser = await prisma.user.findUnique({
    where: { email: session.user.email },
    include: { learners: { orderBy: { createdAt: "asc" } } },
  });
  if (!dbUser) return null;

  const cookieId = cookies().get("mta-active-learner")?.value;
  const activeLearner =
    dbUser.learners.find((l) => l.id === cookieId && l.userId === dbUser.id) ?? dbUser.learners[0] ?? null;

  return {
    user: {
      id: dbUser.id,
      email: dbUser.email,
      name: dbUser.name,
      role: dbUser.role as Role,
      province: dbUser.province ?? undefined,
    },
    activeLearner: activeLearner
      ? { id: activeLearner.id, name: activeLearner.name, grade: activeLearner.grade }
      : null,
  };
}

/** Hash a password for storage. Used by the signup route + admin seeding. */
export async function hashPassword(plain: string): Promise<string> {
  const { hash } = await import("bcryptjs");
  return hash(plain, 12);
}
