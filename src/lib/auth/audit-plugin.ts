import type { BetterAuthPlugin } from "better-auth";
import { createAuthMiddleware } from "better-auth/api";

import { recordAudit, type AuditCategory } from "@/lib/audit";
import { handleNewLoginIp } from "@/lib/notifications";
import { getRequestContext } from "@/lib/request-ip";

const LOGIN_PATHS: Record<string, string> = {
  "/sign-in/email": "password",
  "/sign-in/social": "google",
  "/ldap/sign-in": "ldap",
  "/two-factor/verify-totp": "password+2fa",
  "/two-factor/verify-backup-code": "password+2fa",
};

const SECURITY_EVENTS: Record<string, { eventType: string; category: AuditCategory; action: string }> = {
  "/sign-up/email": { eventType: "user.register", category: "user", action: "create" },
  "/change-password": { eventType: "auth.password_changed", category: "auth", action: "password_change" },
  "/two-factor/enable": { eventType: "auth.2fa_enabled", category: "security", action: "enable" },
  "/two-factor/disable": { eventType: "auth.2fa_disabled", category: "security", action: "disable" },
  "/two-factor/verify-totp": { eventType: "auth.2fa_verified", category: "security", action: "verify" },
  "/two-factor/verify-backup-code": { eventType: "auth.2fa_verified", category: "security", action: "verify" },
  "/update-user": { eventType: "auth.user_updated", category: "user", action: "update" },
  "/delete-user": { eventType: "auth.user_deleted", category: "user", action: "delete" },
  "/revoke-session": { eventType: "auth.session_revoked", category: "security", action: "revoke" },
  "/revoke-sessions": { eventType: "auth.session_revoked", category: "security", action: "revoke" },
  "/revoke-other-sessions": { eventType: "auth.session_revoked", category: "security", action: "revoke" },
  "/admin/update-user": { eventType: "auth.admin_user_updated", category: "security", action: "update" },
  "/admin/ban-user": { eventType: "auth.admin_ban_changed", category: "security", action: "ban" },
  "/admin/unban-user": { eventType: "auth.admin_ban_changed", category: "security", action: "unban" },
  "/admin/create-user": { eventType: "auth.admin_user_changed", category: "security", action: "create" },
  "/admin/remove-user": { eventType: "auth.admin_user_changed", category: "security", action: "remove" },
  "/admin/set-role": { eventType: "auth.admin_user_changed", category: "security", action: "set_role" },
  "/admin/impersonate-user": { eventType: "auth.admin_impersonated", category: "security", action: "impersonate" },
};

const loginMethod = (path: string): string =>
  LOGIN_PATHS[path] ?? (path.startsWith("/callback/") ? "google" : "unknown");

const actorFromUser = (user: { id?: string; email?: string; role?: string | null } | undefined) => ({
  id: user?.id ?? null,
  email: user?.email ?? null,
  role: user?.role ?? null,
});

export const auditPlugin = (): BetterAuthPlugin => ({
  id: "audit",
  hooks: {
    after: [
      {
        matcher: (ctx) => {
          const path = ctx.path ?? "";
          return path in LOGIN_PATHS || path.startsWith("/callback/");
        },
        handler: createAuthMiddleware(async (ctx) => {
          if (ctx.context.returned instanceof Error) return;
          const newSession = ctx.context.newSession;
          if (!newSession?.session || !newSession.user) return;

          const path = ctx.path ?? "";
          const headers = ctx.headers ?? ctx.request?.headers ?? new Headers();
          const context = getRequestContext(headers);
          const ipAddress = newSession.session.ipAddress || context.ipAddress || null;
          const user = newSession.user as { id: string; email?: string; role?: string | null };

          await recordAudit({
            eventType: "auth.login.success",
            category: "auth",
            action: "login",
            actor: actorFromUser(user),
            target: { type: "user", id: user.id, label: user.email ?? null },
            metadata: { method: loginMethod(path), path },
            context,
          });

          if (newSession.session.impersonatedBy) return;

          await handleNewLoginIp({
            userId: user.id,
            sessionId: newSession.session.id,
            ipAddress,
            userAgent: newSession.session.userAgent || context.userAgent || null,
            occurredAt: new Date(),
          });
        }),
      },
      {
        matcher: (ctx) => {
          const path = ctx.path ?? "";
          return path in SECURITY_EVENTS;
        },
        handler: createAuthMiddleware(async (ctx) => {
          if (ctx.context.returned instanceof Error) return;
          const path = ctx.path ?? "";
          const event = SECURITY_EVENTS[path];
          if (!event) return;

          const sessionUser = (ctx.context.session?.user ?? ctx.context.newSession?.user) as
            { id?: string; email?: string; role?: string | null } | undefined;
          const body = (ctx.body ?? {}) as { email?: unknown; userId?: unknown };
          const bodyEmail = typeof body.email === "string" ? body.email : null;
          const bodyUserId = typeof body.userId === "string" ? body.userId : null;
          const headers = ctx.headers ?? ctx.request?.headers ?? new Headers();
          const actor = actorFromUser(sessionUser);
          if (path === "/sign-up/email" && bodyEmail) actor.email = bodyEmail;
          const targetId = bodyUserId ?? sessionUser?.id ?? null;
          const targetLabel = bodyEmail ?? sessionUser?.email ?? null;

          await recordAudit({
            eventType: event.eventType,
            category: event.category,
            action: event.action,
            actor,
            target: targetId || targetLabel ? { type: "user", id: targetId, label: targetLabel } : undefined,
            metadata: { path },
            context: getRequestContext(headers),
          });
        }),
      },
      {
        matcher: (ctx) => {
          const path = ctx.path ?? "";
          if (!path.startsWith("/organization/")) return false;
          if (ctx.request?.method === "GET") return false;
          const tail = path.slice("/organization/".length);
          const firstSegment = tail.split("/")[0] ?? "";
          return !/^(get|list|has|check)-/.test(firstSegment);
        },
        handler: createAuthMiddleware(async (ctx) => {
          if (ctx.context.returned instanceof Error) return;
          const path = ctx.path ?? "";
          const tail = path.slice("/organization/".length);
          const action = tail.replace(/-/g, "_");
          const sessionUser = ctx.context.session?.user ?? ctx.context.newSession?.user;
          const body = (ctx.body ?? {}) as { organizationId?: unknown; id?: unknown };
          const organizationId =
            typeof body.organizationId === "string"
              ? body.organizationId
              : typeof body.id === "string"
                ? body.id
                : null;
          const headers = ctx.headers ?? ctx.request?.headers ?? new Headers();

          await recordAudit({
            eventType: `organization.${action}`,
            category: "organization",
            action,
            actor: actorFromUser(sessionUser as { id?: string; email?: string; role?: string | null } | undefined),
            target: { type: "organization", id: organizationId, label: null },
            metadata: { path },
            context: getRequestContext(headers),
          });
        }),
      },
    ],
  },
});
