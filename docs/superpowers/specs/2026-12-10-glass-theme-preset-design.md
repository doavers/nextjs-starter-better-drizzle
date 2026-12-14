# Glass Theme Preset — Design

Date: 2026-12-10
Status: Approved (approach A)

## Goal

Add a glossy / transparent "glass" theme preset inspired by the Lading-style
glassmorphism dashboard: translucent cards over a soft pastel gradient
background, teal accent palette, large radii, diffuse shadows. Scope: entire
app (landing, auth, dashboard, external), light **and** dark variants.

## Approach

Single self-contained preset file — approach A. No component or store changes.
Uses the existing preset machinery:

- `src/styles/presets/glass.css` — all CSS variables plus a few scoped rules
  (background gradient, backdrop blur) keyed on `[data-theme-preset="glass"]`.
- `src/app/globals.css` — add `@import "../styles/presets/glass.css";`
- `npm run generate:presets` regenerates `THEME_PRESET_OPTIONS` in
  `src/types/preferences/theme.ts` (also runs via the pre-push hook).
- The existing sidebar theme Select (`layout-controls.tsx`) picks it up
  automatically; nothing to wire.

## Palette (light)

Derived from the reference image:

| Token                  | Value                                                                              | Notes                                   |
| ---------------------- | ---------------------------------------------------------------------------------- | --------------------------------------- |
| `--background`         | `oklch(0.985 0.01 160)`                                                            | base under gradient                     |
| `--background-image`   | multi-stop mesh: mint `oklch(0.93 0.04 165)` → cream `oklch(0.96 0.03 90)` → white | new token, set on `body` by scoped rule |
| `--foreground`         | `oklch(0.22 0.02 170)`                                                             | near-black with green cast              |
| `--card`               | `oklch(1 0 0 / 0.65)`                                                              | translucent glass                       |
| `--card-foreground`    | `oklch(0.22 0.02 170)`                                                             |                                         |
| `--popover`            | `oklch(1 0 0 / 0.9)`                                                               | light glass: menus, selects, popovers   |
| `--popover-foreground` | `oklch(0.22 0.02 170)`                                                             |                                         |
| `--primary`            | `oklch(0.62 0.11 170)`                                                             | teal                                    |
| `--primary-foreground` | `oklch(0.99 0 0)`                                                                  |                                         |
| `--secondary`          | `oklch(0.92 0.04 90)`                                                              | cream                                   |
| `--accent`             | `oklch(0.85 0.08 85)`                                                              | amber tint                              |
| `--radius`             | `1.25rem`                                                                          |                                         |
| `--chart-1`            | `oklch(0.62 0.11 170)`                                                             | deep teal (Revenue)                     |
| `--chart-2`            | `oklch(0.45 0.09 175)`                                                             | dark teal                               |
| `--chart-3`            | `oklch(0.78 0.10 85)`                                                              | amber                                   |
| `--chart-4`            | `oklch(0.82 0.06 95)`                                                              | light amber/cream                       |
| `--chart-5`            | `oklch(0.72 0.07 165)`                                                             | light teal                              |
| `--sidebar`            | `oklch(1 0 0 / 0.55)`                                                              | translucent floating panel              |
| shadows                | large-blur low-alpha, e.g. `0 8px 32px oklch(0.3 0.03 170 / 0.10)`                 |                                         |

## Dark variant

Full glass dark (approved): charcoal-teal gradient background
(`oklch(0.17 0.015 180)` → `oklch(0.13 0.01 200)`), cards
`oklch(0.25 0.015 180 / 0.55)`, lighter teal primary `oklch(0.72 0.12 170)`,
same structure. Popover stays near-opaque dark.

## Scoped rules inside glass.css

`data-theme-preset` is set on `<html>` (layouts render it server-side;
`updateThemePreset` writes it on `document.documentElement`), and the `.dark`
class sits on the same element. Existing preset files use the
`:root[data-theme-preset="X"]` / `.dark:root[data-theme-preset="X"]`
convention — glass.css follows it.

1. `html[data-theme-preset="glass"] body` background gradient (plus the
   `.dark:root[...] body` dark gradient), `background-attachment: fixed`.
2. Frosted blur via `@apply backdrop-blur-md` (12px) on every surface painting
   translucent `--card`/`--popover`: `[data-slot=card]`, popover, select,
   dropdown/context/hover/menu bar/navigation menu content (incl. sub-content),
   dialog, sheet, sidebar. Never hand-write both `backdrop-filter` and
   `-webkit-backdrop-filter`: lightningcss drops the unprefixed declaration for
   Tailwind's browser targets, leaving Chrome/Firefox with no blur.
3. Dark accents in light mode (per reference image): tooltip already uses
   `bg-foreground`; the sonner toast follows `--popover`, so a scoped rule
   (`:root[data-theme-preset="glass"]:not(.dark) [data-sonner-toast]`) keeps
   `--normal-bg`/`--normal-text` dark.
4. No sidebar layout changes (floating style deferred — YAGNI).

## Constraints / risks

- Card transparency over dense content (data tables): mitigated by
  opacity ≥ 0.65 + blur; verify readability on `/dashboard/user` during review.
- `backdrop-filter` GPU cost on large tables: acceptable, blur only on panels.
- Gradient must not leak into other presets: every rule scoped by
  `[data-theme-preset="glass"]`.

## Acceptance

1. `glass` appears in the sidebar theme Select and applies instantly, no reload.
2. Light + dark both render glass cards over gradient; switching away from the
   preset fully reverts (no residual gradient/blur).
3. `npm run generate:presets` output includes `glass` with light/dark `--primary`.
4. `tsc`, `eslint`, `next build` pass; visual check on `/`, `/auth/login`,
   `/dashboard/user` in both modes.
