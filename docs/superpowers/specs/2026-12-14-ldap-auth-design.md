# LDAP Sign-In — Design

Date: 2026-12-14
Status: Approved
Scope: `nextjs-starter-better-drizzle` (Next.js 16.5.1, Better Auth 1.7.30, Drizzle)

## Goal

Users whose email belongs to `LDAP_DOMAIN` sign in with their LDAP password.
All other users keep the existing Better Auth email/password and Google flows.
The whole feature is switched on or off with `USE_LDAP` in `.env`.

Decisions taken during brainstorming:

| Question                                     | Decision                                                                    |
| -------------------------------------------- | --------------------------------------------------------------------------- |
| Where LDAP runs                              | New LLDAP instance on `vps-sg01` (Docker)                                   |
| Where the app runs                           | Docker on `vps-sg01`, same Docker network as LLDAP                          |
| LDAP protocol exposure                       | Never public. Only LLDAP's web UI is published, behind Caddy                |
| First LDAP login for an unknown user         | Auto-provision a local Better Auth user (`role=user`, `emailVerified=true`) |
| Local password login for `LDAP_DOMAIN` users | Blocked while `USE_LDAP=true`                                               |
| Local 2FA for LDAP users                     | Bypassed. MFA, if required, is enforced upstream                            |
| Backup on the Mac                            | Pull LLDAP data from `vps-sg01` and run a local LLDAP container             |

## Current state (verified 2026-12-14)

- `ldap.djagadkreasi.id` resolves to `43.133.41.151` (`vps-sg01`).
- `vps-sg01` has **no LDAP server**: no listener on 389/636/3890/6360/17170,
  no `slapd`/`lldap`/`389-ds` package or container, and `/etc/ldap` contains
  only the default client `ldap.conf`.
- A separate LLDAP instance exists on `vps-id01` (`103.180.164.163`). It is
  not part of this design and is not modified.
- Caddy runs on `vps-sg01` on ports 80/443 and imports site fragments from
  `/etc/caddy/acli.d/sites/*.caddy`.

The existing app login form calls `signIn.email` from `authClient`
(`src/components/auth/login-form.tsx`). The external API login endpoint
(`src/app/api/v1/auth/login/route.ts`) uses `userEmailSignIn`
(`src/server/users.ts`).

## Infrastructure: LLDAP on vps-sg01

### Container

`/opt/lldap/docker-compose.yml`:

```yaml
services:
  lldap:
    image: lldap/lldap:stable
    container_name: lldap
    restart: unless-stopped
    networks: [app-net]
    ports:
      - "127.0.0.1:17170:17170"
    volumes:
      - ./data:/data
    environment:
      - TZ=Asia/Jakarta
      - LLDAP_JWT_SECRET=${LLDAP_JWT_SECRET}
      - LLDAP_KEY_SEED=${LLDAP_KEY_SEED}
      - LLDAP_LDAP_BASE_DN=dc=djagadkreasi,dc=id
      - LLDAP_LDAP_USER_PASS=${LLDAP_LDAP_USER_PASS}
      - LLDAP_HTTP_URL=https://ldap.djagadkreasi.id

networks:
  app-net:
    external: true
```

- `/opt/lldap/.env` holds the generated secrets, `chmod 600`.
- `app-net` is an external Docker network shared with the Next.js container.
  LLDAP is reachable at `ldap://lldap:3890` from that network. Port 3890 is
  not published on the host.
- Port `17170` is published on loopback only, for Caddy.

### Web UI

Caddy site fragment `/etc/caddy/acli.d/sites/ldap-djagadkreasi.caddy`:

```
ldap.djagadkreasi.id {
    reverse_proxy 127.0.0.1:17170
}
```

Reload Caddy and verify `https://ldap.djagadkreasi.id` returns HTTP 200 with a
valid certificate.

### Directory

- Base DN: `dc=djagadkreasi,dc=id`
- People root: `ou=people,dc=djagadkreasi,dc=id`
- Admin bind DN: `uid=admin,ou=people,dc=djagadkreasi,dc=id`
- User DN: `uid=<username>,ou=people,dc=djagadkreasi,dc=id`
- Email attribute: `mail`
- Display name attribute: `displayName`

Create `fyan` (`mail=fyan@djagadkreasi.id`) through the LLDAP web UI or API
after the container is healthy. The password is set by the owner.

## Application configuration

New server-only variables:

```
USE_LDAP=true
LDAP_DOMAIN=djagadkreasi.id
LDAP_URL=ldap://lldap:3890
LDAP_BASE_DN=dc=djagadkreasi,dc=id
LDAP_BIND_DN=uid=admin,ou=people,dc=djagadkreasi,dc=id
LDAP_BIND_PASSWORD=<admin password from /opt/lldap/.env>
```

- Local development on the Mac: `LDAP_URL=ldap://localhost:3890` against the
  local LLDAP container described in "Backup on the Mac".
- `.env.example` lists the keys with safe placeholders. The owner edits `.env`.

`src/config/ldap-config.ts`:

```ts
export const LDAP_ENABLED = process.env.USE_LDAP === "true";
export const LDAP_DOMAIN = (process.env.LDAP_DOMAIN ?? "").trim().toLowerCase();
export const LDAP_URL = process.env.LDAP_URL ?? "";
export const LDAP_BASE_DN = process.env.LDAP_BASE_DN ?? "";
export const LDAP_BIND_DN = process.env.LDAP_BIND_DN ?? "";
export const LDAP_BIND_PASSWORD = process.env.LDAP_BIND_PASSWORD ?? "";
export const LDAP_PEOPLE_BASE = `ou=people,${LDAP_BASE_DN}`;

export const isLdapEmail = (email: string) =>
  LDAP_ENABLED && LDAP_DOMAIN.length > 0 && email.trim().toLowerCase().endsWith(`@${LDAP_DOMAIN}`);
```

## Authentication flow

### Web login

1. The login page (`src/app/(auth)/auth/login/page.tsx`) imports the config on
   the server and passes `ldapDomain={LDAP_ENABLED ? LDAP_DOMAIN : null}` to
   `LoginForm`.
2. `LoginForm` checks the email suffix:
   - matches `ldapDomain` → `POST /api/auth/ldap/sign-in` with
     `{ email, password, rememberMe }` and `credentials: "include"`;
   - otherwise → existing `signIn.email` path, unchanged.
3. The LDAP response sets the Better Auth session cookie. The form reads
   `set-auth-token` (Bearer plugin header) when present, stores it like the
   current flow, toasts success, and redirects to
   `AUTH_CONFIG.afterLoginRedirect`.
4. Errors show a generic toast: "Email atau password salah." Connection
   failures show "LDAP tidak dapat dihubungi."

### LDAP verification

`src/lib/auth/ldap.ts` exports:

```ts
export type LdapProfile = {
  uid: string;
  email: string;
  name: string;
  dn: string;
};

export type LdapAuthResult = { ok: true; profile: LdapProfile } | { ok: false; reason: "invalid" | "unavailable" };
```

`authenticateLdap(email, password)`:

1. Reject empty config (`LDAP_URL`, `LDAP_BASE_DN`, `LDAP_BIND_DN`,
   `LDAP_BIND_PASSWORD`) as `unavailable`.
2. Create a client with `url: LDAP_URL`, `timeout: 5000`,
   `connectTimeout: 5000`.
3. Bind as `LDAP_BIND_DN`.
4. Search `LDAP_PEOPLE_BASE` with scope `sub`, filter
   `(mail=<escaped email>)`, attributes `uid mail displayName cn givenName sn`.
5. No result → `invalid`.
6. Bind a second client as the found `dn` with the user password.
7. Bind failure → `invalid`.
8. Build the profile:
   - `uid` from `uid`;
   - `email` from `mail` (fallback: the input email);
   - `name` from `displayName`, then `cn`, then `givenName`, then the email
     local part.
9. Always unbind both clients in `finally`.
10. Network/LDAP errors → `unavailable`, logged without the password.

The filter value is escaped for LDAP special characters: `\`, `*`, `(`, `)`,
and NUL.

Dependency: `ldapts@9.3.6` (runtime dependency).

### Better Auth endpoint

`src/lib/auth/ldap-plugin.ts` defines a plugin with one endpoint:

- Path: `/ldap/sign-in`
- Method: `POST`
- Body: `{ email: string, password: string, rememberMe?: boolean }`

Handler:

1. If `!isLdapEmail(email)` → `APIError` 400 `LDAP_NOT_APPLICABLE`.
2. `authenticateLdap`.
   - `invalid` → 401, message "Email atau password salah."
   - `unavailable` → 503, message "LDAP tidak dapat dihubungi."
3. Find the local user:
   `ctx.context.internalAdapter.findUserByEmail(email.toLowerCase(), { includeAccounts: true })`.
4. If missing, create it:

   ```ts
   const user = await ctx.context.internalAdapter.createUser(
     {
       email: profile.email.toLowerCase(),
       name: profile.name,
       emailVerified: true,
       role: UserRole.USER,
       isOnboarded: false,
     },
     { method: "ldap" },
   );
   ```

   Existing users are reused unchanged; their role is never modified.

5. `const session = await ctx.context.internalAdapter.createSession(user.id, body.rememberMe === false)`.
6. `await setSessionCookie(ctx, { session, user }, body.rememberMe === false)`.
7. Return `{ user, token: session.token }`.

The plugin is registered unconditionally in `src/lib/auth.ts`; the handler
itself checks `LDAP_ENABLED`, so the endpoint exists but is inert when the flag
is off.

### Blocking local credentials for the LDAP domain

Two `hooks.before` entries in `src/lib/auth.ts`, active only when
`LDAP_ENABLED`:

- `/sign-in/email`: if `isLdapEmail(email)` → throw `APIError` 400
  `USE_LDAP` with "Domain ini harus login lewat LDAP."
- `/sign-up/email`: same rejection, so a local password account cannot be
  created for the LDAP domain.

This also blocks the external API login (`/api/v1/auth/login`) for LDAP-domain
emails, because `userEmailSignIn` calls `auth.api.signInEmail`. The API returns
the rejection message. Supporting bearer tokens for LDAP users is out of scope
for this version.

### 2FA interaction

`MFA_ENABLED` and `twoFactor` remain unchanged. The LDAP endpoint creates the
session directly and therefore does not issue a TOTP challenge, even for users
with `twoFactorEnabled`. This is intentional: LDAP is the identity authority;
MFA must be enforced there. The behaviour is documented in
`docs/development/ldap.md`.

## Backup on the Mac

- `docker/ldap-local/compose.yml`:

  ```yaml
  services:
    lldap:
      image: lldap/lldap:stable
      container_name: lldap-local
      restart: unless-stopped
      ports:
        - "127.0.0.1:3890:3890"
        - "127.0.0.1:17170:17170"
      volumes:
        - ./data:/data
      environment:
        - TZ=Asia/Jakarta
        - LLDAP_JWT_SECRET=local-development-only
        - LLDAP_KEY_SEED=local-development-only
        - LLDAP_LDAP_BASE_DN=dc=djagadkreasi,dc=id
        - LLDAP_LDAP_USER_PASS=local-development-only
        - LLDAP_HTTP_URL=http://localhost:17170
  ```

- `scripts/ldap-backup.sh`:
  1. `rsync -az --delete vps-sg01:/opt/lldap/data/ docker/ldap-local/data/`
  2. `docker compose -f docker/ldap-local/compose.yml up -d`
  3. Print the local URLs.
- `package.json` script: `"ldap:backup": "bash scripts/ldap-backup.sh"`.
- `docker/ldap-local/data/` is gitignored and chmod 600: it contains password
  hashes and LLDAP secrets.
- The backup is manual (one command), not scheduled.

## Error handling summary

| Situation                                 | Result                                                                        |
| ----------------------------------------- | ----------------------------------------------------------------------------- |
| LDAP disabled or email outside the domain | Endpoint 400 `LDAP_NOT_APPLICABLE`; the form never calls it for other domains |
| User not found or wrong password          | 401, generic "Email atau password salah."                                     |
| LDAP unreachable / timeout                | 503, "LDAP tidak dapat dihubungi."                                            |
| Missing LDAP config                       | 503, logged once per request                                                  |
| User creation race (two first logins)     | Unique-email insert fails; handler re-reads the user and continues            |
| Local password or sign-up for LDAP domain | 400 `USE_LDAP`                                                                |

## Testing and verification

1. Unit-level check: `scripts/check-ldap.mjs` (run with `node`) binds the
   service account, searches `fyan@djagadkreasi.id`, and verifies a correct
   bind and a wrong-password rejection. It reads the same env variables.
2. UI: sign in as `fyan@djagadkreasi.id`; a `users` row and a session are
   created; the session works on protected pages.
3. Regression: `admin@doavers.local` still signs in with the local password;
   a local password attempt for the LDAP domain is rejected; registering the
   LDAP domain is rejected.
4. Backup: run `npm run ldap:backup`; the local container starts; the same
   user can bind against `ldap://localhost:3890`.
5. `npx tsc --noEmit`, `npm run lint`, `npm run build`.

## Out of scope

- Public LDAP/LDAPS exposure.
- Bearer/JWT login for LDAP users through `/api/v1/auth/login`.
- LDAP group-to-role mapping.
- Migrating users from the LLDAP instance on `vps-id01`.
- Password reset through LDAP.
- Scheduled backups (manual command only).
