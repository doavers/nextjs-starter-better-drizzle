# Auth Pages Motion — Design

Date: 2026-12-14
Status: Approved
Scope: every page under `/auth/*` in `nextjs-starter-better-drizzle`

## Goal

Make the auth pages feel alive and consistent with the animated home page:
staggered entrances, a living brand panel, directed transitions between auth
pages, and small interactions inside the forms.

Decisions taken during brainstorming:

| Question       | Decision                                                              |
| -------------- | --------------------------------------------------------------------- |
| How bold       | Expressive: ambient brand panel, micro-interactions, page transitions |
| Implementation | Shell + frame client components (approach A), not per-page wrappers   |

## Pages in scope

`/auth/login`, `/auth/register`, `/auth/forgot-password`, `/auth/new-password`,
`/auth/two-factor`, `/auth/error`.

## Structure

Motion lives only in client components. The pages and `auth/layout.tsx` stay
server components and keep using `getTranslations`.

- `src/components/auth/layout/auth-shell.tsx` (client). Rendered by
  `src/app/(auth)/auth/layout.tsx`, which passes the brand panel strings as
  props. Owns the two-column grid, the page transition area and the brand
  panel. Wraps everything in `MotionConfig reducedMotion="user"`, the same
  convention as the home page.
- `src/components/auth/layout/brand-panel.tsx` (client). The `bg-primary`
  panel and its moving layers.
- `src/components/auth/auth-page.tsx` (client). The form column frame: title,
  description, optional social button and divider, the form slot, the top
  links and the bottom bar. Props:
  - `title: string`, `description: string`
  - `topLinks: Array<{ text?: string; label: string; href: string }>`
  - `withSocial?: boolean` (renders `GoogleButton` and the divider)
  - `copyright: string`
  - `children` (the form)
    Each page becomes a short server component that passes translated strings
    and its form. The column, top-bar and bottom-bar markup currently copied in
    every page is removed with this.
- `src/components/auth/motion/auth-variants.ts` (plain module). Variant objects
  and durations shared by the components above. Reuses `EASE_OUT_EXPO` from
  `src/components/main/motion/motion-primitives.tsx`.
- `src/styles/auth-motion.css`, imported from `globals.css`. The CSS effects
  inside the form slot.

Positions and sizes of the existing layout are kept: column `sm:w-[350px]`,
top links `top-5`, bottom bar `bottom-5`, brand panel hidden below `lg`.

## Entrance choreography (every page load and every transition)

| Time        | What moves                                                   |
| ----------- | ------------------------------------------------------------ |
| 0.00 s      | Brand panel slides in from the right (40px) and fades in     |
| 0.10 s      | Logo mark scales in, then floats gently in a loop            |
| 0.05 s      | Title rises word by word from behind a mask (60 ms per word) |
| 0.15 s      | Description fades up                                         |
| 0.20 s      | Social button, divider, then the form block, 80 ms apart     |
| inside form | Fields and the submit button appear in order, 60 ms apart    |
| 0.40 s      | Top links and bottom bar fade in                             |

The bottom texts of the brand panel fade up with the same stagger as the logo.

## Page transitions

- The page area is keyed by `usePathname()` and plays an entrance only.
- Direction comes from the position in the flow order
  `login → register → forgot-password → new-password → two-factor`. Moving
  forward, the new content enters from the right; moving backward, from the
  left. Any other target counts as forward.
- Enter 0.30 s, 40 px slide with `EASE_OUT_EXPO`.
- No exit animation: the App Router replaces the layout's children in place, so
  a retained outgoing page already renders the next page's content while it
  animates out (verified frame by frame during implementation). The first paint
  skips the slide because the page has its own entrance choreography.
- The brand panel does not move between pages.

## Living brand panel (desktop)

- Three large blurred gradient orbs move slowly in loops of 14 s, 17 s and
  20 s (position and scale), so they never sync.
- A soft spotlight follows the pointer inside the panel, smoothed with a
  spring, and fades out when the pointer leaves.
- Colors come from theme tokens (`primary-foreground` at low opacity), so the
  panel stays readable in dark mode and in every preset, including Glass.

## Inside the forms (CSS, forms untouched)

A small stylesheet scopes these to the form slot through the `data-auth-form`
attribute that `AuthPage` sets:

- Fields (`[data-slot="form-item"]`) and the submit button enter in sequence
  using a keyframe with `animation-fill-mode: backwards`, so nothing flashes
  before its delay.
- Error messages (`[data-slot="form-message"]`) slide in with a light shake each time the
  element appears.
- The submit button scales to 0.98 while pressed.

## Two-factor page (Framer Motion)

- Each OTP slot pops when a digit is filled. The slot element is animated
  imperatively: a custom component wrapped in `motion()` gets no starting
  style, so a declarative spring only ran from the resting value.
- The six slots stretch to the full form width, the same width as the Verify
  button.
- Switching between authenticator code and backup code uses `AnimatePresence`
  with fade and slide.
- A wrong code shakes the form once before the message shows.

## Error page

`/auth/error` keeps its content and behaviour, but its gray card is replaced by
the project's UI card centered in the form column. It enters with scale and
fade, and the error code shakes once.

## Reduced motion

- `MotionConfig reducedMotion="user"` makes every Framer Motion transition
  instant when the user asks the OS to reduce motion.
- CSS effects use `motion-reduce:animate-none`.
- The orbs stop moving.

## Not included

Password eye icon animation, password strength animation, animation on the
redirect to the dashboard, and shared-element morphs between pages.

## Verification

The repository has no test runner and none is added. Checks: `tsc`, eslint,
`next build`, and a Playwright pass on the dev server:

1. Screenshots of all six pages on desktop and mobile.
2. Login to register and back: new content enters from the direction of travel in the
   right direction.
3. A real sign-in still succeeds. A wrong code on the two-factor page shakes
   the form and shows the message. OTP slots pop and the mode switch animates.
4. With `prefers-reduced-motion: reduce`, content is visible immediately and
   nothing moves.
5. Dark mode and the Glass preset: the brand panel stays readable.
6. No console errors and no hydration warnings.
