const WINDOW_MS = 60_000;
const MAX_ATTEMPTS = 5;
const attempts = new Map<string, { count: number; resetAt: number }>();

const prune = (now: number) => {
  if (attempts.size < 10_000) return;
  for (const [key, entry] of attempts) {
    if (entry.resetAt <= now) attempts.delete(key);
  }
};

/** Returns true when this email has exceeded the login-attempt window. */
export const isLdapRateLimited = (key: string) => {
  const now = Date.now();
  prune(now);
  const entry = attempts.get(key);
  if (!entry || entry.resetAt <= now) {
    attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > MAX_ATTEMPTS;
};

export const clearLdapRateLimit = (key: string) => {
  attempts.delete(key);
};
