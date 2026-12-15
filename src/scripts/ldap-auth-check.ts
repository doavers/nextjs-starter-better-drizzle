import { strict as assert } from "node:assert";

import { InvalidCredentialsError, type Entry } from "ldapts";

import { authenticateLdapWith, type LdapClientLike, type LdapConnectionConfig } from "../lib/auth/ldap";
import { clearLdapRateLimit, isLdapRateLimited } from "../lib/auth/ldap-rate-limit";

const config: LdapConnectionConfig = {
  url: "ldap://localhost:3890",
  baseDn: "dc=djagadkreasi,dc=id",
  bindDn: "uid=service,ou=people,dc=djagadkreasi,dc=id",
  bindPassword: "service-secret",
  peopleBase: "ou=people,dc=djagadkreasi,dc=id",
};

const ENTRY: Entry = {
  dn: "uid=fyan,ou=people,dc=djagadkreasi,dc=id",
  uid: "fyan",
  mail: "fyan@djagadkreasi.id",
  displayName: "Fyan",
  cn: "Other",
  givenName: "G",
};

type FakeOptions = {
  bindImpl?: (dn: string, password: string) => Promise<void>;
  searchEntries?: Entry[];
};

class FakeClient implements LdapClientLike {
  readonly binds: Array<{ dn: string; password: string }> = [];
  unbindCalls = 0;

  constructor(private readonly options: FakeOptions = {}) {}

  async bind(dn: string, password: string): Promise<void> {
    this.binds.push({ dn, password });
    await this.options.bindImpl?.(dn, password);
  }

  async search(): Promise<{ searchEntries: Entry[] }> {
    return { searchEntries: this.options.searchEntries ?? [] };
  }

  async unbind(): Promise<void> {
    this.unbindCalls += 1;
  }
}

const factoryFor = (clients: LdapClientLike[]) => {
  let index = 0;
  return (_url: string): LdapClientLike => {
    const client = clients[index];
    index += 1;
    assert.ok(client, `unexpected client creation #${index}`);
    return client;
  };
};

const check = async (name: string, fn: () => Promise<void>) => {
  await fn();
  console.log(`ok - ${name}`);
};

const main = async () => {
  await check("empty password is invalid and creates no client", async () => {
    let created = 0;
    const result = await authenticateLdapWith(config, "fyan@djagadkreasi.id", "", () => {
      created += 1;
      return new FakeClient();
    });
    assert.deepEqual(result, { ok: false, reason: "invalid" });
    assert.equal(created, 0);
  });

  await check("user not found is invalid", async () => {
    const service = new FakeClient({ searchEntries: [] });
    const result = await authenticateLdapWith(config, "fyan@djagadkreasi.id", "secret", factoryFor([service]));
    assert.deepEqual(result, { ok: false, reason: "invalid" });
    assert.equal(service.unbindCalls, 1);
  });

  await check("InvalidCredentialsError on user bind is invalid", async () => {
    const service = new FakeClient({ searchEntries: [ENTRY] });
    const user = new FakeClient({
      bindImpl: async (dn) => {
        if (dn === ENTRY.dn) throw new InvalidCredentialsError("bad credentials");
      },
    });
    const result = await authenticateLdapWith(config, "fyan@djagadkreasi.id", "wrong", factoryFor([service, user]));
    assert.deepEqual(result, { ok: false, reason: "invalid" });
  });

  await check("generic error on user bind is unavailable", async () => {
    const service = new FakeClient({ searchEntries: [ENTRY] });
    const user = new FakeClient({
      bindImpl: async () => {
        throw new Error("connection reset");
      },
    });
    const result = await authenticateLdapWith(config, "fyan@djagadkreasi.id", "secret", factoryFor([service, user]));
    assert.deepEqual(result, { ok: false, reason: "unavailable" });
  });

  await check("generic error on service bind is unavailable", async () => {
    const service = new FakeClient({
      bindImpl: async () => {
        throw new Error("connection reset");
      },
    });
    const result = await authenticateLdapWith(config, "fyan@djagadkreasi.id", "secret", factoryFor([service]));
    assert.deepEqual(result, { ok: false, reason: "unavailable" });
    assert.equal(service.unbindCalls, 1);
  });

  await check("both clients are unbound on success", async () => {
    const service = new FakeClient({ searchEntries: [ENTRY] });
    const user = new FakeClient();
    const result = await authenticateLdapWith(config, "fyan@djagadkreasi.id", "secret", factoryFor([service, user]));
    assert.equal(result.ok, true);
    assert.equal(service.unbindCalls, 1);
    assert.equal(user.unbindCalls, 1);
  });

  await check("rate limit allows five attempts then blocks the sixth", async () => {
    const key = "rate-limit-six@example.test";
    for (let i = 0; i < 5; i += 1) {
      assert.equal(isLdapRateLimited(key), false, `attempt ${i + 1} should be allowed`);
    }
    assert.equal(isLdapRateLimited(key), true);
  });

  await check("clearLdapRateLimit resets a blocked key", async () => {
    const key = "rate-limit-reset@example.test";
    for (let i = 0; i < 5; i += 1) assert.equal(isLdapRateLimited(key), false);
    assert.equal(isLdapRateLimited(key), true);
    clearLdapRateLimit(key);
    assert.equal(isLdapRateLimited(key), false);
  });

  await check("rate limit keys are isolated", async () => {
    const blocked = "rate-limit-blocked@example.test";
    const other = "rate-limit-other@example.test";
    for (let i = 0; i < 5; i += 1) assert.equal(isLdapRateLimited(blocked), false);
    assert.equal(isLdapRateLimited(blocked), true);
    assert.equal(isLdapRateLimited(other), false);
  });

  await check("displayName wins over cn and givenName", async () => {
    const service = new FakeClient({ searchEntries: [ENTRY] });
    const user = new FakeClient();
    const result = await authenticateLdapWith(config, "fyan@djagadkreasi.id", "secret", factoryFor([service, user]));
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.profile.name, "Fyan");
    }
  });
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
