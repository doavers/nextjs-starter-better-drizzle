import { recordAudit } from "@/lib/audit";
import { getRequestContext } from "@/lib/request-ip";

const LOGIN_PATHS = new Set([
  "/sign-in/email",
  "/ldap/sign-in",
  "/sign-in/social",
  "/two-factor/verify-totp",
  "/two-factor/verify-backup-code",
]);

const FAILURE_STATUSES = new Set([400, 401, 403, 429]);

export const handleAuthPost = async (
  request: Request,
  handler: (request: Request) => Promise<Response>,
): Promise<Response> => {
  const url = new URL(request.url);
  const path = url.pathname.startsWith("/api/auth") ? url.pathname.slice("/api/auth".length) : url.pathname;
  const isLogin = LOGIN_PATHS.has(path) || path.startsWith("/two-factor/verify-");

  let attemptedEmail: string | null = null;
  if (isLogin) {
    try {
      const body = (await request.clone().json()) as { email?: unknown };
      if (typeof body?.email === "string") attemptedEmail = body.email;
    } catch {
      attemptedEmail = null;
    }
  }

  const response = await handler(request);

  if (isLogin && FAILURE_STATUSES.has(response.status)) {
    await recordAudit({
      eventType: "auth.login.failed",
      category: "auth",
      action: "login_failed",
      actor: attemptedEmail ? { email: attemptedEmail } : undefined,
      target: attemptedEmail ? { type: "user", label: attemptedEmail } : undefined,
      metadata: { path, status: response.status },
      context: getRequestContext(request.headers),
    });
  }

  return response;
};
