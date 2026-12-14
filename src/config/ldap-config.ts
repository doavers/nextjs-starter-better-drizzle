/**
 * LDAP sign-in switch. When disabled, the LDAP endpoint is inert, local
 * password sign-in stays open for every domain, and no LDAP network calls are
 * made.
 */
export const LDAP_ENABLED = process.env.USE_LDAP === "true";
export const LDAP_DOMAIN = (process.env.LDAP_DOMAIN ?? "").trim().toLowerCase();
export const LDAP_URL = process.env.LDAP_URL ?? "";
export const LDAP_BASE_DN = process.env.LDAP_BASE_DN ?? "";
export const LDAP_BIND_DN = process.env.LDAP_BIND_DN ?? "";
export const LDAP_BIND_PASSWORD = process.env.LDAP_BIND_PASSWORD ?? "";
export const LDAP_PEOPLE_BASE = `ou=people,${LDAP_BASE_DN}`;

export const isLdapEmail = (email: string) =>
  LDAP_ENABLED && LDAP_DOMAIN.length > 0 && email.trim().toLowerCase().endsWith(`@${LDAP_DOMAIN}`);
