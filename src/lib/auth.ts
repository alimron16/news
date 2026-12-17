import bcrypt from "bcryptjs";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { authConfig } from "@/lib/auth.config";
import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/lib/security/sanitize";

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      name: "Admin Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) {
          return null;
        }

        const { email, password } = parsed.data;

        const admin = await prisma.admin.findUnique({
          where: { email },
          select: {
            id: true,
            email: true,
            name: true,
            passwordHash: true,
            role: true,
            isActive: true,
          },
        });

        // Must exist AND be active
        if (!admin || !admin.isActive) {
          return null;
        }

        const passwordValid = await bcrypt.compare(
          password,
          admin.passwordHash
        );
        if (!passwordValid) {
          return null;
        }

        return {
          id: admin.id,
          email: admin.email,
          name: admin.name,
          role: admin.role,
          isActive: admin.isActive,
        };
      },
    }),
  ],
  callbacks: {
    ...authConfig.callbacks,
    async session({ session, token }) {
      if (!token.id) {
        return session;
      }

      // Live DB verification so deactivated admins or role changes take effect immediately
      const admin = await prisma.admin.findUnique({
        where: { id: token.id },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          isActive: true,
        },
      });

      if (!admin || !admin.isActive) {
        // Clear user identity so requirePermission/requireAuth rejects immediately
        session.user.id = "";
        return session;
      }

      session.user.id = admin.id;
      session.user.email = admin.email;
      session.user.name = admin.name;
      session.user.role = admin.role;
      return session;
    },
  },
});
