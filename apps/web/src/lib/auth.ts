import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { prisma } from "@omnichat/db";

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      authorization: {
        params: {
          scope: [
            "openid",
            "email",
            "profile",
            "https://www.googleapis.com/auth/gmail.readonly",
            "https://www.googleapis.com/auth/gmail.send",
            "https://www.googleapis.com/auth/gmail.modify",
            "https://www.googleapis.com/auth/drive",
            "https://www.googleapis.com/auth/drive.file",
            "https://www.googleapis.com/auth/calendar",
            "https://www.googleapis.com/auth/calendar.events",
            "https://www.googleapis.com/auth/documents",
            "https://www.googleapis.com/auth/spreadsheets",
          ].join(" "),
          access_type: "offline",
          prompt: "consent",
        },
      },
    }),
  ],
  secret: process.env.NEXTAUTH_SECRET,
  callbacks: {
    async signIn({ user, account }) {
      if (!user.email) return false;

      try {
        // Upsert user in our DB when the local database is available.
        await prisma.user.upsert({
          where: { email: user.email },
          create: {
            email: user.email,
            name: user.name ?? null,
            image: user.image ?? null,
          },
          update: {
            name: user.name ?? undefined,
            image: user.image ?? undefined,
          },
        });

        // Store Google OAuth tokens.
        if (account?.provider === "google" && account.access_token) {
          const { encrypt } = await import("@omnichat/db");
          const dbUser = await prisma.user.findUnique({ where: { email: user.email } });
          if (dbUser) {
            await prisma.integration.upsert({
              where: { userId_service: { userId: dbUser.id, service: "google" } },
              create: {
                userId: dbUser.id,
                service: "google",
                accessToken: encrypt(account.access_token),
                refreshToken: account.refresh_token ? encrypt(account.refresh_token) : null,
                expiresAt: account.expires_at ? new Date(account.expires_at * 1000) : null,
                scopes: JSON.stringify(account.scope?.split(" ") ?? []),
              },
              update: {
                accessToken: encrypt(account.access_token),
                refreshToken: account.refresh_token ? encrypt(account.refresh_token) : undefined,
                expiresAt: account.expires_at ? new Date(account.expires_at * 1000) : null,
                scopes: JSON.stringify(account.scope?.split(" ") ?? []),
              },
            });
          }
        }
      } catch (error) {
        console.error("Google sign-in DB sync failed; allowing auth to continue without DB:", error);
      }

      return true;
    },

    async session({ session, token }) {
      if (session.user?.email) {
        try {
          const dbUser = await prisma.user.upsert({
            where: { email: session.user.email },
            create: {
              email: session.user.email,
              name: session.user.name ?? null,
              image: session.user.image ?? null,
            },
            update: {
              name: session.user.name ?? undefined,
              image: session.user.image ?? undefined,
            },
            select: { id: true },
          });
          (session.user as typeof session.user & { id: string }).id = dbUser.id;
        } catch (error) {
          console.error("Session user lookup failed; continuing without DB-backed user id:", error);
        }
      }
      return session;
    },

    async jwt({ token, account }) {
      if (account) {
        token.accessToken = account.access_token;
      }
      return token;
    },
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
});
