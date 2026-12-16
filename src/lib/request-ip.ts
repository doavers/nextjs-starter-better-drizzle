import { isIP } from "node:net";

export type AuditRequestContext = {
  ipAddress?: string | null;
  userAgent?: string | null;
  requestId?: string | null;
};

const DEFAULT_IP_HEADERS = "cf-connecting-ip,x-forwarded-for";

export const getTrustedIpHeaders = (): string[] =>
  (process.env.TRUSTED_IP_HEADERS ?? DEFAULT_IP_HEADERS)
    .split(",")
    .map((header) => header.trim().toLowerCase())
    .filter((header) => header.length > 0);

export const isValidIp = (value: string): boolean => isIP(value.trim()) !== 0;

export const getClientIp = (headers: Headers): string | null => {
  for (const name of getTrustedIpHeaders()) {
    const raw = headers.get(name);
    if (!raw) continue;
    const candidate = raw.split(",")[0]?.trim() ?? "";
    if (isValidIp(candidate)) return candidate;
  }
  return null;
};

export const getRequestContext = (headers: Headers): AuditRequestContext => ({
  ipAddress: getClientIp(headers),
  userAgent: headers.get("user-agent"),
  requestId: headers.get("x-request-id"),
});
