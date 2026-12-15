# Multi-Factor Authentication (MFA)

Optional two-factor authentication for email and password sign-in: a 6-digit code
from an authenticator app (TOTP), with one-time backup codes as fallback. It is
provided by the Better Auth `twoFactor` plugin.

## 1. Turn it on

Add the switch to `.env` and restart the server:

```env
MFA_ENABLED=true
```

The default is `false`. While it is off, the plugin is not loaded at all:

- `/api/auth/two-factor/*` endpoints do not exist.
- The Two-Factor Authentication card is hidden in Settings.
- Users who enrolled earlier sign in with their password only.

Enrollment data stays in the database, so turning the switch back on challenges
those users again on their next password sign-in.

Deploy the code and the `two_factors` migration together. With the switch on and
the migration missing, Better Auth rejects auth requests with a schema mismatch.

## 2. What users see

- **Enroll:** Dashboard → Settings → Security → "Set Up 2FA". Confirm the
  password, scan the QR code (or enter the manual key), then enter the 6-digit
  code from the app. MFA is activated only after that first code verifies.
- **Backup codes:** 10 codes are shown once after enrollment. Each works once.
  "Regenerate backup codes" replaces them.
- **Sign in:** after the password, `/auth/two-factor` asks for the code, or a
  backup code.
- **Disable:** Settings → Security → "Disable 2FA", with the password.

## 3. Rules enforced by the plugin

| Rule                      | Value                                                                                                    |
| ------------------------- | -------------------------------------------------------------------------------------------------------- |
| Code lifetime             | 30 seconds, 6 digits                                                                                     |
| Challenge cookie          | 10 minutes                                                                                               |
| Wrong codes per challenge | 5. The next request ends the challenge and asks for a new sign-in                                        |
| Account lock              | 15 minutes after 10 consecutive failures                                                                 |
| Rate limit                | 3 requests per 10 seconds on `/two-factor/*` (when Better Auth rate limiting is active, i.e. production) |
| Storage                   | Secret and backup codes encrypted with the Better Auth secret                                            |

## 4. Known limitations

- **Google sign-in bypasses MFA**, also for enrolled users. The plugin only
  challenges email and password sign-in.
- `POST /api/v1/auth/login` answers `400` with "Two-factor authentication is
  required for this account." for enrolled users. That endpoint cannot complete
  the second factor.
- The `events.onSignIn` webhook to `BACKEND_URL` is skipped while a second factor
  is pending, because the session is deleted right after the password step.

## 5. Emergency reset

For a user who lost the authenticator app and the backup codes, with the switch
still on:

```sql
UPDATE users SET two_factor_enabled = false WHERE email = 'user@example.com';
DELETE FROM two_factors WHERE user_id = (SELECT id FROM users WHERE email = 'user@example.com');
```

## 6. Not included

Trusted devices ("remember this device"), codes by email, an admin UI for
resetting another user's MFA, and mandatory enrollment.

## 7. Database

Migration `0005` adds:

- `users.two_factor_enabled` (boolean, default `false`)
- table `two_factors`: `id`, `secret`, `backup_codes`, `user_id` (cascade delete
  with the user), `verified`, `failed_verification_count`, `locked_until`

In the Drizzle schema the table is exported as `twoFactors`, because the Better
Auth adapter runs with `usePlural` and looks tables up by their plural model name.
