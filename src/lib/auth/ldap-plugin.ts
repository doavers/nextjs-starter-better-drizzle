import type { BetterAuthPlugin } from "better-auth";
import { APIError, createAuthEndpoint } from "better-auth/api";
import { setSessionCookie } from "better-auth/cookies";
import { z } from "zod";

import { isLdapEmail } from "@/config/ldap-config";
import { UserRole } from "@/config/role-config";
import { authenticateLdap } from "@/lib/auth/ldap";

const signInLdapBody = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  rememberMe: z.boolean().optional(),
});

export const ldapPlugin = (): BetterAuthPlugin => ({
  id: "ldap",
  rateLimit: [
    {
      window: 60,
      max: 5,
      pathMatcher: (path: string) => path === "/ldap/sign-in",
    },
  ],
  endpoints: {
    signInLdap: createAuthEndpoint(
      "/ldap/sign-in",
      {
        method: "POST",
        body: signInLdapBody,
      },
      async (ctx) => {
        const { email, password, rememberMe } = ctx.body;

        if (!isLdapEmail(email)) {
          throw APIError.from("BAD_REQUEST", {
            code: "LDAP_NOT_APPLICABLE",
            message: "Email ini tidak menggunakan LDAP.",
          });
        }

        const result = await authenticateLdap(email, password);
        if (!result.ok) {
          if (result.reason === "unavailable") {
            throw new APIError("SERVICE_UNAVAILABLE", {
              message: "LDAP tidak dapat dihubungi.",
            });
          }
          throw new APIError("UNAUTHORIZED", {
            message: "Email atau password salah.",
          });
        }

        const normalizedEmail = result.profile.email.toLowerCase();
        const existing = await ctx.context.internalAdapter.findUserByEmail(normalizedEmail, {
          includeAccounts: true,
        });

        let user = existing?.user;
        if (!user) {
          try {
            user = await ctx.context.internalAdapter.createUser(
              {
                email: normalizedEmail,
                name: result.profile.name,
                emailVerified: true,
                role: UserRole.USER,
                isOnboarded: false,
              },
              { method: "ldap" },
            );
          } catch (error) {
            try {
              const raced = await ctx.context.internalAdapter.findUserByEmail(normalizedEmail, {
                includeAccounts: true,
              });
              user = raced?.user;
            } catch {
              // Re-read failed; fall through to the original error with cause.
            }
            if (!user) {
              throw APIError.from(
                "INTERNAL_SERVER_ERROR",
                { code: "INTERNAL_SERVER_ERROR", message: "Gagal membuat user." },
                { cause: error },
              );
            }
          }
        }

        if (!user) {
          throw new APIError("INTERNAL_SERVER_ERROR", {
            message: "Gagal membuat user.",
          });
        }

        const session = await ctx.context.internalAdapter.createSession(user.id, rememberMe === false);
        await setSessionCookie(ctx, { session, user }, rememberMe === false);

        return ctx.json({ user, token: session.token });
      },
    ),
  },
});
