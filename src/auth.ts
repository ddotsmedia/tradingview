import NextAuth, { type DefaultSession } from "next-auth";
import Google from "next-auth/providers/google";
import Nodemailer from "next-auth/providers/nodemailer";
import { DrizzleAdapter } from "@auth/drizzle-adapter";
import type { Provider } from "next-auth/providers";
import { db } from "@/db";
import { accounts, sessions, users, verificationTokens } from "@/db/schema";

declare module "next-auth" {
  interface Session {
    user: { id: string; role: "student" | "mentor" | "admin" } & DefaultSession["user"];
  }
}

// Providers are enabled only when their env vars exist, so local dev works with just one of them.
function providers(): Provider[] {
  const list: Provider[] = [];
  if (process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET) list.push(Google);
  if (process.env.EMAIL_SERVER && process.env.EMAIL_FROM) {
    list.push(Nodemailer({ server: process.env.EMAIL_SERVER, from: process.env.EMAIL_FROM }));
  }
  return list;
}

// Config as a function: the DB is only touched at request time, never during `next build`.
export const { handlers, auth, signIn, signOut } = NextAuth(() => ({
  adapter: DrizzleAdapter(db(), { usersTable: users, accountsTable: accounts, sessionsTable: sessions, verificationTokensTable: verificationTokens }),
  providers: providers(),
  session: { strategy: "database" },
  trustHost: true,
  pages: { signIn: "/en/login", verifyRequest: "/en/login?sent=1" },
  callbacks: {
    session({ session, user }) {
      session.user.id = user.id;
      session.user.role = (user as unknown as { role?: "student" | "mentor" | "admin" }).role ?? "student";
      return session;
    },
  },
}));

export async function requireAdmin() {
  const s = await auth();
  return s?.user?.role === "admin" ? s : null;
}
