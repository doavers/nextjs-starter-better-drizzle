import type { AuditActor } from "@/lib/audit";

export const actorFromJwt = (jwtData: unknown): AuditActor => {
  const data = (jwtData ?? {}) as { id?: unknown; sub?: unknown; email?: unknown; role?: unknown };
  return {
    id: typeof data.id === "string" ? data.id : typeof data.sub === "string" ? data.sub : null,
    email: typeof data.email === "string" ? data.email : null,
    role: typeof data.role === "string" ? data.role : null,
  };
};

export const actorFromSession = (
  session: { user?: { id?: string; email?: string; role?: string | null } } | null,
): AuditActor => ({
  id: session?.user?.id ?? null,
  email: session?.user?.email ?? null,
  role: session?.user?.role ?? null,
});
