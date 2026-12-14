import { Client, InvalidCredentialsError, escapeFilter, type Entry } from "ldapts";

import { LDAP_BASE_DN, LDAP_BIND_DN, LDAP_BIND_PASSWORD, LDAP_PEOPLE_BASE, LDAP_URL } from "@/config/ldap-config";

export type LdapProfile = {
  uid: string;
  email: string;
  name: string;
  dn: string;
};

export type LdapAuthResult = { ok: true; profile: LdapProfile } | { ok: false; reason: "invalid" | "unavailable" };

const FIRST = (value: unknown) => {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.find((item): item is string => typeof item === "string");
  return undefined;
};

const createClient = () =>
  new Client({
    url: LDAP_URL,
    timeout: 5000,
    connectTimeout: 5000,
  });

export const authenticateLdap = async (email: string, password: string): Promise<LdapAuthResult> => {
  if (!LDAP_URL || !LDAP_BASE_DN || !LDAP_BIND_DN || !LDAP_BIND_PASSWORD) {
    console.error("LDAP configuration is incomplete");
    return { ok: false, reason: "unavailable" };
  }

  const normalizedEmail = email.trim().toLowerCase();
  const serviceClient = createClient();
  let entry: Entry | undefined;

  try {
    try {
      await serviceClient.bind(LDAP_BIND_DN, LDAP_BIND_PASSWORD);
    } catch (error) {
      console.error("LDAP service bind failed", error instanceof Error ? error.message : error);
      return { ok: false, reason: "unavailable" };
    }

    try {
      const { searchEntries } = await serviceClient.search(LDAP_PEOPLE_BASE, {
        scope: "sub",
        filter: escapeFilter`(mail=${normalizedEmail})`,
        attributes: ["uid", "mail", "displayName", "cn", "givenName", "sn"],
      });
      entry = searchEntries[0];
    } catch (error) {
      console.error("LDAP search failed", error instanceof Error ? error.message : error);
      return { ok: false, reason: "unavailable" };
    }

    if (!entry?.dn) {
      return { ok: false, reason: "invalid" };
    }

    const userClient = createClient();
    try {
      await userClient.bind(entry.dn, password);
    } catch (error) {
      if (error instanceof InvalidCredentialsError) {
        return { ok: false, reason: "invalid" };
      }
      console.error("LDAP user bind failed", error instanceof Error ? error.message : error);
      return { ok: false, reason: "unavailable" };
    } finally {
      await userClient.unbind().catch(() => undefined);
    }

    const profileEmail = FIRST(entry.mail)?.toLowerCase() ?? normalizedEmail;
    const uid = FIRST(entry.uid) ?? profileEmail.split("@")[0];
    const name = FIRST(entry.displayName) ?? FIRST(entry.cn) ?? FIRST(entry.givenName) ?? profileEmail.split("@")[0];

    return {
      ok: true,
      profile: {
        uid,
        email: profileEmail,
        name,
        dn: entry.dn,
      },
    };
  } finally {
    await serviceClient.unbind().catch(() => undefined);
  }
};
