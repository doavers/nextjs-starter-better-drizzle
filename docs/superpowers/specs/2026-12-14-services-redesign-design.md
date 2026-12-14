# Services Page Redesign — Design

Date: 2026-12-14
Status: Approved
Scope: `/services` page and its service section

## Goal

Make the services page feel as polished as the redesigned home and profile
pages: a proper hero, service cards with the same visual language as the home
page's core services, and a consistent closing CTA.

## Context

The page today is a breadcrumb, one section of plain shadcn cards (icon, title,
description, hardcoded English feature list, "Request a Quote"), and a plain
portfolio link. The home page already has a richer card treatment in
`CoreServicesClient` but that component is not used here, and the service copy
(feature lists) is not translated.

## Layout

### Hero

Under the existing breadcrumb, a section with a soft gradient background
(`bg-gradient-to-br from-primary/15 via-background to-accent/40`) and two
static blurred circles (primary, chart-3), matching the profile hero. Content:
the page title (`services.title`) as an `h1` and the page description
(`services.description`). Enters with `Reveal`.

### Service cards

Server wrapper `services.tsx` keeps fetching translations and passes plain data
to a new client component `services-client.tsx`.

Each card follows the home page's language: `rounded-2xl border`, hover lift
(-8px), a primary accent line that grows across the top on hover, an icon tile
that scales and tilts slightly, title, description, and the feature list with
check icons. The footer action is a "Request a Quote" button linking to
`/contact?service=<id>`, keeping the current per-service targets. Cards enter
with `StaggerGrid`/`StaggerCard`.

Feature lists and the button label move to i18n (`service-list.N.features`,
`request-a-quote`), translated into English and Indonesian.

## Closing CTA

The portfolio block keeps its `SectionHeader`. The plain link becomes the same
dark pill button with an arrow used by the home services CTA, wrapped in
`Reveal` with a hover scale and an arrow that slides on hover.

## Files

- Modify: `src/app/(main)/services/page.tsx` (hero, CTA button)
- Modify: `src/components/main/section/services/services.tsx` (data from i18n,
  delegate rendering)
- Create: `src/components/main/section/services/services-client.tsx`
- Modify: `src/i18n/locales/en.json`, `src/i18n/locales/id.json`

The home page and `CoreServicesClient` are not touched.

## Not included

New sections (process, social proof), new copy beyond the feature lists and the
button label, and changes to the contact page or its query handling.

## Verification

No test runner; checks are `tsc`, eslint, `next build`, and a Playwright pass on
the dev server at http://localhost:3000:

1. Desktop and mobile screenshots of `/services`; hero, cards and CTA render
   without overlap under the absolute header.
2. Hover a card: it lifts, the icon tilts and the accent line grows.
3. Each "Request a Quote" goes to the right `service` query.
4. Dark mode and the Glass preset stay readable.
5. No console errors and no hydration warnings.
