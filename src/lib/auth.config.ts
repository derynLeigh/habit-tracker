import type { NextAuthConfig } from "next-auth";

/**
 * Edge-safe auth configuration.
 * Imported by middleware, which runs on the Edge runtime — so nothing here
 * may import Node-only modules (pg, bcryptjs). The Credentials provider and
 * database lookups live in src/lib/auth.ts, which only runs on the server.
 */
export const authConfig = {
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [],
  callbacks: {
    authorized({ auth, request }) {
      const isLoggedIn = !!auth?.user;
      const isAuthPage =
        request.nextUrl.pathname.startsWith("/login") ||
        request.nextUrl.pathname.startsWith("/register");

      if (isAuthPage) return true;
      return isLoggedIn;
    },
    jwt({ token, user }) {
      if (user) token.userId = user.id;
      return token;
    },
    session({ session, token }) {
      if (token.userId && session.user) {
        session.user.id = token.userId as string;
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
