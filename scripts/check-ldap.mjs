import { Client, escapeFilter } from "ldapts";

const required = ["LDAP_URL", "LDAP_BASE_DN", "LDAP_BIND_DN", "LDAP_BIND_PASSWORD"];
for (const key of required) {
  if (!process.env[key]) throw new Error(`${key} is not set`);
}

const url = process.env.LDAP_URL;
const base = `ou=people,${process.env.LDAP_BASE_DN}`;
const email = process.env.LDAP_CHECK_EMAIL ?? "fyan@djagadkreasi.id";
const password = process.env.LDAP_CHECK_PASSWORD;
if (!password) throw new Error("LDAP_CHECK_PASSWORD is not set");

const service = new Client({ url, timeout: 5000, connectTimeout: 5000 });
try {
  await service.bind(process.env.LDAP_BIND_DN, process.env.LDAP_BIND_PASSWORD);
  const { searchEntries } = await service.search(base, {
    scope: "sub",
    filter: escapeFilter`(mail=${email})`,
    attributes: ["uid", "mail", "displayName"],
  });
  const entry = searchEntries[0];
  if (!entry) throw new Error(`LDAP user not found: ${email}`);
  console.log("found:", entry.dn);

  const user = new Client({ url, timeout: 5000, connectTimeout: 5000 });
  try {
    await user.bind(entry.dn, password);
    console.log("bind: ok");
  } finally {
    await user.unbind().catch(() => undefined);
  }
} finally {
  await service.unbind().catch(() => undefined);
}
