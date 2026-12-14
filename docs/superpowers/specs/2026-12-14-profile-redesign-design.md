# Profile Page Redesign — Design

Date: 2026-12-14
Status: Approved
Scope: `src/app/(protected)/profile/page.tsx`

## Goal

Turn the bare profile page (one card with name, email and role) into a page
worth looking at, and replace the "Create Post" button with a call to action to
the dashboard.

## Context

- `/profile` sits under the `(protected)` layout, which renders the marketing
  site header and footer. The redesign follows that public style, not the
  dashboard style.
- The page is a server component with the session already loaded. Every value
  used comes from that session: name, email, image, role, email verification,
  join date, and (when the MFA plugin is loaded) the two-factor flag.
- The "Create Post" button pointed at `/post/create`, a route that does not
  exist.
- The page is hardcoded English today; the rest of the public site is
  translated. New strings go into a new `profile` i18n namespace (en + id).

## Layout

### Hero

A wide card, `relative overflow-hidden rounded-3xl border`, background
`bg-gradient-to-br from-primary/15 via-background to-accent/40 p-8 md:p-12`.
Two `aria-hidden` blurred circles (primary and chart-3 at low opacity) sit in
the corners as static decoration; no animation loops, so it stays calm in every
theme and preset.

Content, left to right on desktop, stacked on mobile:

- Avatar (size 24) with ring and initials fallback.
- Name in `text-4xl font-semibold`.
- Role badge (`secondary`, capitalized).
- Email with a mail icon and a verification state: "Verified" (check icon) or
  "Unverified" (muted).
- "Member since <month year>" from `formatDate(user.createdAt, { month: "long", year: "numeric" })`.

Actions on the right (desktop), below the info on mobile:

- Primary: **Go to Dashboard** linking to `AUTH_CONFIG.dashboardPage` with an
  arrow icon.
- Secondary outline: Settings linking to `/dashboard/settings`.

The hero enters with `Reveal`.

### Stats row

`StaggerGrid` of `StaggerCard`s, two columns on mobile and four on desktop.
Each tile shows a muted label, an icon and a value:

| Tile         | Value                                             |
| ------------ | ------------------------------------------------- |
| Role         | Capitalized role                                  |
| Member since | Month + year                                      |
| Email        | Verified / Unverified                             |
| Two-factor   | Enabled / Disabled, only when `MFA_ENABLED` is on |

The two-factor tile is gated on `MFA_ENABLED`, not on the presence of the
field: the users table defines the column even when the plugin is off, so the
value arrives either way. Gating on the switch keeps the page from claiming
"Disabled" for a feature that is switched off. The field itself is read through
a narrow cast because the conditional plugin spread keeps it out of the
inferred session type.

### Quick links

`StaggerGrid` of three `SpotlightCard`s, each wrapping a `Link`:

| Link      | Target                | Description                       |
| --------- | --------------------- | --------------------------------- |
| Dashboard | `/dashboard`          | Open your workspace               |
| Settings  | `/dashboard/settings` | Profile, security and preferences |
| Docs      | `/docs`               | Guides and reference              |

## Data

Everything comes from `session.user`, already fetched by the page. No new
queries, actions or client state.

## Implementation notes

- The page stays a server component. Animation comes from the existing client
  primitives in `src/components/main/motion/motion-primitives.tsx`
  (`Reveal`, `StaggerGrid`, `StaggerCard`, `SpotlightCard`); no new motion
  components.
- Files touched: `src/app/(protected)/profile/page.tsx`,
  `src/i18n/locales/en.json`, `src/i18n/locales/id.json`.

## i18n keys (`profile` namespace)

`title`, `welcome`, `member-since`, `verified`, `unverified`, `role`,
`two-factor`, `enabled`, `disabled`, `go-to-dashboard`, `settings`,
`quick-links`, `dashboard`, `dashboard-description`, `settings-description`,
`docs`, `docs-description`.

## Not included

Editing profile data, activity history, organization list, and any new API
calls. The dashboard remains the place for those.

## Verification

No test runner; checks are `tsc`, eslint, `next build`, and a Playwright pass on
the dev server at http://localhost:3000:

1. Desktop and mobile screenshots of `/profile` in light, dark and the Glass
   preset; the hero and cards stay readable.
2. The primary button goes to `/dashboard`, Settings to `/dashboard/settings`,
   Docs to `/docs`.
3. Two-factor tile appears or disappears according to `MFA_ENABLED`.
4. No console errors and no hydration warnings.
