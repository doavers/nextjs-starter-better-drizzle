# LDAP sign-in

`USE_LDAP=true` routes every `@<LDAP_DOMAIN>` email through LDAP. Other
domains keep Better Auth email/password and Google.

## Environment

| Variable             | Meaning                                                                             |
| -------------------- | ----------------------------------------------------------------------------------- |
| `USE_LDAP`           | `true` enables the LDAP endpoint and blocks local credentials for the LDAP domain   |
| `LDAP_DOMAIN`        | Email suffix routed to LDAP, e.g. `djagadkreasi.id`                                 |
| `LDAP_URL`           | `ldap://lldap:3890` in Docker on sg01; `ldap://localhost:3890` for the local backup |
| `LDAP_BASE_DN`       | `dc=djagadkreasi,dc=id`                                                             |
| `LDAP_BIND_DN`       | Service account used for the user search                                            |
| `LDAP_BIND_PASSWORD` | Password for `LDAP_BIND_DN`                                                         |

## Flow

1. `LoginForm` sees an LDAP-domain email and posts to
   `/api/auth/ldap/sign-in`.
2. `src/lib/auth/ldap.ts` binds the service account, finds the user by
   `mail`, then binds as that user to verify the password.
3. The Better Auth plugin auto-provisions a local user (`role=user`,
   `emailVerified=true`) and creates a session.
4. Better Auth hooks reject local password sign-in, sign-up, and password-reset
   requests for the LDAP domain.

## Deployment

The app container must join the `app-net` Docker network so it can resolve the
`lldap` service, and use `LDAP_URL=ldap://lldap:3890`. LDAP port 3890 is not
published on the host.

## Behaviour notes

- LDAP users do not get a local password. The LDAP password is never stored.
- Password reset requests for the LDAP domain are rejected.
- While `USE_LDAP=true`, implicit account linking is disabled. Google sign-in
  for an `@<LDAP_DOMAIN>` email is rejected unless the local user already
  exists and is linked explicitly.
- Local 2FA is bypassed for LDAP sign-in. Enforce MFA upstream if needed.
- The external API login (`POST /api/v1/auth/login`) rejects LDAP-domain emails.
- Errors are generic: wrong user and wrong password are indistinguishable.
- LDAP sign-in is throttled per email address (5 attempts per 60 seconds,
  in-memory). The limit is per app instance.
- The local 2FA switch (`MFA_ENABLED`) is independent of LDAP.

## Operations

- LLDAP on sg01: `/opt/lldap`, container `lldap`, data `/opt/lldap/data`.
- LDAP port 3890 is not published; only the web UI is proxied by Caddy.
- Local backup and dev copy: `npm run ldap:backup`.
- Direct directory check: `node --env-file=.env scripts/check-ldap.mjs`
  with `LDAP_CHECK_PASSWORD` set.
