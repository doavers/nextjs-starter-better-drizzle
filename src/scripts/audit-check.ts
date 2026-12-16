import { strict as assert } from "node:assert";

import { diffFields, redact } from "../lib/audit-utils";
import { classifyNewIp } from "../lib/notification-utils";
import { getClientIp } from "../lib/request-ip";

const main = async () => {
  const redacted = redact({
    name: "Fyan",
    password: "secret",
    nested: { token: "abc", keep: 1 },
    list: [{ refreshToken: "x" }],
  }) as Record<string, unknown>;
  assert.equal(redacted.name, "Fyan");
  assert.equal(redacted.password, "[REDACTED]");
  assert.deepEqual(redacted.nested, { token: "[REDACTED]", keep: 1 });
  assert.deepEqual(redacted.list, [{ refreshToken: "[REDACTED]" }]);

  const diff = diffFields({ name: "A", role: "user", banned: false }, { name: "B", role: "user", banned: true });
  assert.deepEqual(diff, {
    name: { from: "A", to: "B" },
    banned: { from: false, to: true },
  });

  const cf = new Headers({ "cf-connecting-ip": "203.0.113.10", "x-forwarded-for": "198.51.100.1" });
  assert.equal(getClientIp(cf), "203.0.113.10");

  const xff = new Headers({ "x-forwarded-for": "198.51.100.7, 10.0.0.1" });
  assert.equal(getClientIp(xff), "198.51.100.7");

  const invalid = new Headers({ "x-forwarded-for": "not-an-ip" });
  assert.equal(getClientIp(invalid), null);

  assert.equal(classifyNewIp({ knownIps: [], ip: "203.0.113.10" }), "first");
  assert.equal(classifyNewIp({ knownIps: ["203.0.113.10"], ip: "203.0.113.10" }), "known");
  assert.equal(classifyNewIp({ knownIps: ["203.0.113.10"], ip: "203.0.113.11" }), "new");

  console.log("audit checks passed");
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
