import { Client, InvalidCredentialsError, escapeFilter, type Entry } from "ldapts";

import { LDAP_BASE_DN, LDAP_BIND_DN, LDAP_BIND_PASSWORD, LDAP_PEOPLE_BASE, LDAP_URL } from "../../config/ldap-config";

export type LdapProfile = {
  uid: string;
  email: string;
  name: string;
  dn: string;
};

export type LdapAuthResult = { ok: true; profile: LdapProfile } | { ok: false; reason: "invalid" | "unavailable" };

export type LdapClientLike = {
  bind(dn: string, password: string): Promise<void>;
  search(
    base: string,
    options: { scope: "sub"; filter: string; attributes: string[] },
  ): Promise<{ searchEntries: Entry[] }>;
  unbind(): Promise<void>;
};

export type LdapConnectionConfig = {
  url: string;
  baseDn: string;
  bindDn: string;
  bindPassword: string;
  peopleBase: string;
};

const FIRST = (value: unknown) => {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.find((item): item is string => typeof item === "string");
  return undefined;
};

const createClient = (url: string) =>
  new Client({
    url,
    timeout: 5000,
    connectTimeout: 5000,
  });

export const authenticateLdapWith = async (
  config: LdapConnectionConfig,
  email: string,
  password: string,
  clientFactory: (url: string) => LdapClientLike,
): Promise<LdapAuthResult> => {
  if (password.length === 0) {
    return { ok: false, reason: "invalid" };
  }

  if (!config.url || !config.baseDn || !config.bindDn || !config.bindPassword) {
    console.error("LDAP configuration is incomplete");
    return { ok: false, reason: "unavailable" };
  }

  const normalizedEmail = email.trim().toLowerCase();
  const serviceClient = clientFactory(config.url);
  let entry: Entry | undefined;

  try {
    try {
      await serviceClient.bind(config.bindDn, config.bindPassword);
    } catch (error) {
      console.error("LDAP service bind failed", error instanceof Error ? error.message : error);
      return { ok: false, reason: "unavailable" };
    }

    try {
      const { searchEntries } = await serviceClient.search(config.peopleBase, {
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

    const userClient = clientFactory(config.url);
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

export const authenticateLdap = (email: string, password: string): Promise<LdapAuthResult> =>
  authenticateLdapWith(
    {
      url: LDAP_URL,
      baseDn: LDAP_BASE_DN,
      bindDn: LDAP_BIND_DN,
      bindPassword: LDAP_BIND_PASSWORD,
      peopleBase: LDAP_PEOPLE_BASE,
    },
    email,
    password,
    createClient,
  );
