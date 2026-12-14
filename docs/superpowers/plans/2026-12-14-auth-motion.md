# Auth Pages Motion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Expressive motion on every `/auth/*` page: staggered entrances, a living brand panel, directed page transitions, and small interactions inside the forms.

**Architecture:** All motion lives in three client components. `AuthShell` (in `auth/layout.tsx`) owns the page transition and the brand panel; `AuthPage` replaces the column and bar markup copied in each page and owns the entrance order; `BrandPanel` is the ambient panel. The pages stay server components and pass translated strings and their form. Simple in-form effects (field order, error shake, press scale) are plain CSS scoped by a `data-auth-form` attribute.

**Tech Stack:** Framer Motion 15.0.2 (already installed), Tailwind CSS 4, next-intl, Playwright for verification.

## Global Constraints

- No new dependencies.
- Pages and `auth/layout.tsx` stay server components; `getTranslations` keeps working.
- Keep the current layout: column `sm:w-[350px]`, links `top-5`, bottom bar `bottom-5`, brand panel hidden below `lg`.
- Every Framer Motion tree is wrapped in `MotionConfig reducedMotion="user"`; CSS effects stop under `prefers-reduced-motion: reduce`.
- Brand panel colors use theme tokens so they work in dark mode and every preset.
- No test runner is added. Verification is `tsc`, eslint, `next build`, and Playwright on the dev server at http://localhost:3000 (HMR, no rebuild needed).
- Commits carry no attribution trailer.

## File map

| File                                                            | Responsibility                        |
| --------------------------------------------------------------- | ------------------------------------- |
| Create `src/components/auth/motion/auth-variants.ts`            | Shared variant objects                |
| Create `src/styles/auth-motion.css`                             | Field order, error shake, press scale |
| Create `src/components/auth/auth-page.tsx`                      | Form column frame and entrance order  |
| Create `src/components/auth/layout/brand-panel.tsx`             | Ambient brand panel                   |
| Create `src/components/auth/layout/auth-shell.tsx`              | Grid, page transition, reduced motion |
| Modify `src/app/globals.css`                                    | Import the new stylesheet             |
| Modify `src/app/(auth)/auth/layout.tsx` and the five page files | Use the new components                |
| Modify `src/components/auth/two-factor-form.tsx`                | OTP pop, mode switch, shake           |

---

### Task 1: Shell, panel, page frame; migrate login and register

**Files:**

- Create: `src/components/auth/motion/auth-variants.ts`
- Create: `src/styles/auth-motion.css`
- Create: `src/components/auth/auth-page.tsx`
- Create: `src/components/auth/layout/brand-panel.tsx`
- Create: `src/components/auth/layout/auth-shell.tsx`
- Modify: `src/app/globals.css` (one import)
- Modify: `src/app/(auth)/auth/layout.tsx`
- Modify: `src/app/(auth)/auth/login/page.tsx`
- Modify: `src/app/(auth)/auth/register/page.tsx`

**Interfaces:**

- Produces: `stagger(n, delay)`, `rise`, `word`, `scaleIn`, `fadeAfter(delay)`, `pageSlide` from `@/components/auth/motion/auth-variants`
- Produces: `AuthPage` with props `title`, `description`, `withSocial?`, `topLinks?: AuthTopLink[]`, `copyright`, `children`
- Produces: `AuthShell` with props `brand: BrandPanelProps`, `children`
- Produces: `BrandPanel` with props `name`, `slogan`, `launchTitle`, `launchText`, `helpTitle`, `helpText`

- [ ] **Step 1: Create the variants module**

`src/components/auth/motion/auth-variants.ts`:

```ts
import type { Variants } from "framer-motion";

import { EASE_OUT_EXPO } from "@/components/main/motion/motion-primitives";

/** Parent that staggers its variant children; the children carry `rise`, `word`, ... */
export function stagger(staggerChildren: number, delayChildren = 0): Variants {
  return {
    hidden: {},
    visible: { transition: { staggerChildren, delayChildren } },
  };
}

export const rise: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE_OUT_EXPO } },
};

/** Rises from behind an `overflow-hidden` parent, one word at a time. */
export const word: Variants = {
  hidden: { y: "130%" },
  visible: { y: "0%", transition: { duration: 0.6, ease: EASE_OUT_EXPO } },
};

export const scaleIn: Variants = {
  hidden: { opacity: 0, scale: 0.7 },
  visible: { opacity: 1, scale: 1, transition: { duration: 0.5, ease: EASE_OUT_EXPO } },
};

export function fadeAfter(delay: number): Variants {
  return {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { duration: 0.5, delay } },
  };
}

/** Page transition. `custom` is 1 when moving forward through the auth flow, -1 when going back. */
export const pageSlide: Variants = {
  initial: (direction: number) => ({ opacity: 0, x: 40 * direction }),
  animate: { opacity: 1, x: 0, transition: { duration: 0.3, ease: EASE_OUT_EXPO } },
  exit: (direction: number) => ({ opacity: 0, x: -40 * direction, transition: { duration: 0.18, ease: "easeIn" } }),
};
```

- [ ] **Step 2: Create the in-form CSS**

`src/styles/auth-motion.css`:

```css
/* Entrances inside auth forms. Scoped to the form slot rendered by <AuthPage>. */

@keyframes auth-rise {
  from {
    opacity: 0;
    transform: translateY(12px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes auth-alert {
  0% {
    opacity: 0;
    transform: translateX(0);
  }
  15% {
    opacity: 1;
    transform: translateX(-4px);
  }
  30% {
    transform: translateX(4px);
  }
  45% {
    transform: translateX(-3px);
  }
  60% {
    transform: translateX(2px);
  }
  100% {
    opacity: 1;
    transform: translateX(0);
  }
}

@layer components {
  /* `backwards` keeps an element hidden until its delay, so nothing flashes on first paint. */
  [data-auth-form] [data-slot="form-item"],
  [data-auth-form] button[type="submit"] {
    animation: auth-rise 0.5s cubic-bezier(0.22, 1, 0.36, 1) backwards;
  }

  [data-auth-form] [data-slot="form-item"]:nth-child(1) {
    animation-delay: 360ms;
  }
  [data-auth-form] [data-slot="form-item"]:nth-child(2) {
    animation-delay: 420ms;
  }
  [data-auth-form] [data-slot="form-item"]:nth-child(3) {
    animation-delay: 480ms;
  }
  [data-auth-form] [data-slot="form-item"]:nth-child(4) {
    animation-delay: 540ms;
  }
  [data-auth-form] [data-slot="form-item"]:nth-child(5) {
    animation-delay: 600ms;
  }
  [data-auth-form] [data-slot="form-item"]:nth-child(6) {
    animation-delay: 660ms;
  }
  [data-auth-form] [data-slot="form-item"]:nth-child(7) {
    animation-delay: 720ms;
  }
  [data-auth-form] [data-slot="form-item"]:nth-child(8) {
    animation-delay: 780ms;
  }

  [data-auth-form] button[type="submit"] {
    animation-delay: 560ms;
  }

  [data-auth-form] button[type="submit"]:active {
    transform: scale(0.98);
  }

  [data-auth-form] [data-slot="form-message"] {
    animation: auth-alert 0.45s cubic-bezier(0.22, 1, 0.36, 1) backwards;
  }

  @media (prefers-reduced-motion: reduce) {
    [data-auth-form] [data-slot="form-item"],
    [data-auth-form] button[type="submit"],
    [data-auth-form] [data-slot="form-message"] {
      animation: none;
    }
  }
}
```

- [ ] **Step 3: Import it**

In `src/app/globals.css`, after the preset imports:

```css
@import "../styles/auth-motion.css";
```

- [ ] **Step 4: Create the page frame**

`src/components/auth/auth-page.tsx`:

```tsx
"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Fragment, type ReactNode } from "react";

import { fadeAfter, rise, stagger, word } from "@/components/auth/motion/auth-variants";
import { GoogleButton } from "@/components/auth/social-auth/google-button";
import { LocaleSwitcher } from "@/components/common/locale-switcher";

export interface AuthTopLink {
  /** Muted text placed before the link. */
  text?: string;
  label: string;
  href: string;
}

interface AuthPageProps {
  title: string;
  description: string;
  withSocial?: boolean;
  topLinks?: AuthTopLink[];
  copyright: string;
  children: ReactNode;
}

/**
 * Form column of an auth page: title, description, optional social button, the
 * form, the top links and the bottom bar, entering in that order.
 */
export function AuthPage({
  title,
  description,
  withSocial = false,
  topLinks = [],
  copyright,
  children,
}: AuthPageProps) {
  const t = useTranslations("auth");
  const words = title.split(" ");

  return (
    <motion.div
      variants={stagger(0.08, 0.05)}
      initial="hidden"
      animate="visible"
      className="relative flex h-full w-full"
    >
      <div className="mx-auto flex w-full flex-col justify-center space-y-8 sm:w-[350px]">
        <motion.div variants={stagger(0.06)} className="space-y-2 text-center">
          <h1 className="text-3xl font-medium">
            {words.map((part, index) => (
              <Fragment key={`${part}-${index}`}>
                <span className="inline-block overflow-hidden pb-1 align-bottom">
                  <motion.span variants={word} className="inline-block">
                    {part}
                  </motion.span>
                </span>
                {index < words.length - 1 ? " " : null}
              </Fragment>
            ))}
          </h1>
          <motion.p variants={rise} className="text-muted-foreground text-sm">
            {description}
          </motion.p>
        </motion.div>

        <div className="space-y-4">
          {withSocial ? (
            <>
              <motion.div variants={rise}>
                <GoogleButton className="w-full" />
              </motion.div>
              <motion.div
                variants={rise}
                className="after:border-border relative text-center text-sm after:absolute after:inset-0 after:top-1/2 after:z-0 after:flex after:items-center after:border-t"
              >
                <span className="bg-background text-muted-foreground relative z-10 px-2">{t("or-continue-with")}</span>
              </motion.div>
            </>
          ) : null}

          <motion.div variants={rise} data-auth-form="" className="relative">
            {children}
          </motion.div>
        </div>
      </div>

      <motion.div
        variants={fadeAfter(0.4)}
        className="absolute top-5 flex w-full flex-col items-end space-y-2 text-right lg:px-10"
      >
        {topLinks.map((link) => (
          <div key={link.href} className="text-muted-foreground text-sm">
            {link.text ? `${link.text} ` : null}
            <Link className="text-foreground" href={link.href}>
              {link.label}
            </Link>
          </div>
        ))}
      </motion.div>

      <motion.div variants={fadeAfter(0.4)} className="absolute bottom-5 flex w-full justify-between lg:px-10">
        <div className="text-sm">
          {t("build-with-love")} |{" "}
          <Link href="/" className="font-bold">
            {copyright}
          </Link>{" "}
        </div>
        <div className="flex items-center gap-1 text-sm">
          <LocaleSwitcher className="text-sm" />
        </div>
      </motion.div>
    </motion.div>
  );
}
```

- [ ] **Step 5: Create the brand panel**

`src/components/auth/layout/brand-panel.tsx`:

```tsx
"use client";

import { motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import { Command } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";

import { rise, scaleIn, stagger } from "@/components/auth/motion/auth-variants";
import { EASE_OUT_EXPO } from "@/components/main/motion/motion-primitives";
import { Separator } from "@/components/ui/separator";

export interface BrandPanelProps {
  name: string;
  slogan: string;
  launchTitle: string;
  launchText: string;
  helpTitle: string;
  helpText: string;
}

// Slow drifting lights. Each has its own loop length so they never fall into sync.
const ORBS = [
  {
    className: "bg-primary-foreground/15",
    size: 420,
    left: "55%",
    top: "8%",
    duration: 14,
    x: ["0%", "14%", "-6%", "0%"],
    y: ["0%", "-10%", "10%", "0%"],
    scale: [1, 1.18, 0.94, 1],
  },
  {
    className: "bg-primary-foreground/10",
    size: 520,
    left: "-10%",
    top: "48%",
    duration: 17,
    x: ["0%", "-10%", "8%", "0%"],
    y: ["0%", "12%", "-8%", "0%"],
    scale: [1, 0.9, 1.15, 1],
  },
  {
    className: "bg-primary-foreground/8",
    size: 360,
    left: "45%",
    top: "62%",
    duration: 20,
    x: ["0%", "10%", "-12%", "0%"],
    y: ["0%", "-14%", "6%", "0%"],
    scale: [1.08, 1, 1.2, 1.08],
  },
];

export function BrandPanel({ name, slogan, launchTitle, launchText, helpTitle, helpText }: BrandPanelProps) {
  const reduceMotion = useReducedMotion();
  const pointerX = useMotionValue(-400);
  const pointerY = useMotionValue(-400);
  // The light trails the pointer instead of jumping to it.
  const lightX = useSpring(pointerX, { stiffness: 120, damping: 20 });
  const lightY = useSpring(pointerY, { stiffness: 120, damping: 20 });
  const panel = useRef<HTMLDivElement>(null);

  function trackPointer(event: React.MouseEvent<HTMLDivElement>) {
    const rect = panel.current?.getBoundingClientRect();
    if (!rect) return;
    pointerX.set(event.clientX - rect.left - 192);
    pointerY.set(event.clientY - rect.top - 192);
  }

  function forgetPointer() {
    pointerX.set(-400);
    pointerY.set(-400);
  }

  return (
    <motion.div
      ref={panel}
      onMouseMove={trackPointer}
      onMouseLeave={forgetPointer}
      initial={{ opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.7, ease: EASE_OUT_EXPO }}
      className="bg-primary relative order-2 hidden h-full overflow-hidden rounded-3xl lg:flex"
    >
      <div aria-hidden className="pointer-events-none absolute inset-0">
        {reduceMotion
          ? null
          : ORBS.map((orb) => (
              <motion.div
                key={orb.duration}
                className={`absolute rounded-full blur-3xl ${orb.className}`}
                style={{ width: orb.size, height: orb.size, left: orb.left, top: orb.top }}
                animate={{ x: orb.x, y: orb.y, scale: orb.scale }}
                transition={{ duration: orb.duration, repeat: Infinity, ease: "easeInOut" }}
              />
            ))}
        <motion.div
          className="bg-primary-foreground/10 pointer-events-none absolute top-0 left-0 size-96 rounded-full blur-3xl"
          style={{ x: lightX, y: lightY }}
        />
      </div>

      <div className="relative z-10 flex h-full flex-col justify-between p-10">
        <motion.div
          variants={stagger(0.1, 0.1)}
          initial="hidden"
          animate="visible"
          className="text-primary-foreground space-y-1"
        >
          <motion.div variants={scaleIn}>
            {reduceMotion ? (
              <Command className="size-10" />
            ) : (
              <motion.div animate={{ y: [0, -4, 0] }} transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}>
                <Command className="size-10" />
              </motion.div>
            )}
          </motion.div>
          <motion.div variants={rise}>
            <Link href="/" className="inline-block">
              <h1 className="text-2xl font-medium">{name}</h1>
            </Link>
            <p className="text-sm">{slogan}</p>
          </motion.div>
        </motion.div>

        <motion.div
          variants={stagger(0.1, 0.2)}
          initial="hidden"
          animate="visible"
          className="flex w-full justify-between"
        >
          <motion.div variants={rise} className="text-primary-foreground flex-1 space-y-1">
            <h2 className="font-medium">{launchTitle}</h2>
            <p className="text-sm">{launchText}</p>
          </motion.div>
          <Separator orientation="vertical" className="mx-3 h-auto!" />
          <motion.div variants={rise} className="text-primary-foreground flex-1 space-y-1">
            <h2 className="font-medium">{helpTitle}</h2>
            <p className="text-sm">{helpText}</p>
          </motion.div>
        </motion.div>
      </div>
    </motion.div>
  );
}
```

- [ ] **Step 6: Create the shell**

`src/components/auth/layout/auth-shell.tsx`:

```tsx
"use client";

import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";

import { BrandPanel, type BrandPanelProps } from "@/components/auth/layout/brand-panel";
import { pageSlide } from "@/components/auth/motion/auth-variants";

/** Order of the sign-in flow; travel along it slides forward, against it slides back. */
const FLOW = ["/auth/login", "/auth/register", "/auth/forgot-password", "/auth/new-password", "/auth/two-factor"];

function useFlowDirection(pathname: string) {
  const [flow, setFlow] = useState({ pathname, direction: 1 });

  // Adjusting state during render is the documented React pattern for deriving
  // a value from the previous props; it keeps the direction stable while the
  // outgoing page is still animating.
  if (flow.pathname !== pathname) {
    const from = FLOW.indexOf(flow.pathname);
    const to = FLOW.indexOf(pathname);
    setFlow({ pathname, direction: from > to && to !== -1 ? -1 : 1 });
  }

  return flow.direction;
}

export function AuthShell({ brand, children }: { brand: BrandPanelProps; children: ReactNode }) {
  const pathname = usePathname();
  const direction = useFlowDirection(pathname);

  return (
    <MotionConfig reducedMotion="user">
      <main className="mx-auto max-w-screen-xl px-4">
        <div className="grid h-dvh justify-center p-2 lg:grid-cols-2">
          <div className="relative order-1 flex h-full">
            <AnimatePresence mode="wait" initial={false} custom={direction}>
              <motion.div
                key={pathname}
                custom={direction}
                variants={pageSlide}
                initial="initial"
                animate="animate"
                exit="exit"
                className="relative h-full w-full"
              >
                {children}
              </motion.div>
            </AnimatePresence>
          </div>
          <BrandPanel {...brand} />
        </div>
      </main>
    </MotionConfig>
  );
}
```

- [ ] **Step 7: Use the shell in the layout**

Replace the body of `src/app/(auth)/auth/layout.tsx`:

```tsx
import { getTranslations } from "next-intl/server";
import { ReactNode } from "react";

import { AuthShell } from "@/components/auth/layout/auth-shell";
import { APP_CONFIG } from "@/config/app-config";

export default async function Layout({ children }: Readonly<{ children: ReactNode }>) {
  const t = await getTranslations("auth");

  return (
    <AuthShell
      brand={{
        name: APP_CONFIG.name,
        slogan: t("slogan"),
        launchTitle: t("ready-to-launch"),
        launchText: t("ready-to-launch-description"),
        helpTitle: t("need-help"),
        helpText: t("need-help-description"),
      }}
    >
      {children}
    </AuthShell>
  );
}
```

- [ ] **Step 8: Migrate the login page**

Replace the returned JSX in `src/app/(auth)/auth/login/page.tsx` (keep
`generateMetadata`, the session check and the imports they need):

```tsx
return (
  <AuthPage
    title={t("login-to-your-account")}
    description={t("login-description")}
    withSocial
    topLinks={[
      { text: t("dont-have-an-account"), label: t("register"), href: "register" },
      { text: t("forgot-your-password"), label: t("forgot-password"), href: "forgot-password" },
    ]}
    copyright={APP_CONFIG.copyright}
  >
    <LoginForm />
  </AuthPage>
);
```

Imports become `next`, `next/headers`, `next/navigation`, `next-intl/server`,
then `@/components/auth/auth-page`, `@/components/auth/login-form`,
`@/config/app-config`, `@/lib/auth`. `Link`, `GoogleButton` and
`LocaleSwitcher` are no longer imported there.

- [ ] **Step 9: Migrate the register page**

Replace the returned JSX in `src/app/(auth)/auth/register/page.tsx`:

```tsx
return (
  <AuthPage
    title={t("create-your-account")}
    description={t("register-description")}
    withSocial
    topLinks={[{ text: t("already-have-an-account"), label: t("login"), href: "login" }]}
    copyright={APP_CONFIG.copyright}
  >
    <RegisterForm />
  </AuthPage>
);
```

Imports: `next`, `next-intl/server`, `@/components/auth/auth-page`,
`@/components/auth/register-form`, `@/config/app-config`.

- [ ] **Step 10: Typecheck and lint**

```bash
npx tsc --noEmit
npx eslint src/components/auth "src/app/(auth)"
```

Expected: no output from either (exit 0).

- [ ] **Step 11: Look at it in the browser (dev server on port 3000)**

1. `/auth/login` and `/auth/register` in a logged-out context: panel on the
   right with drifting lights, title rising word by word, then social button,
   divider, fields, submit, links. Take desktop (1280×800) and mobile (390×844)
   screenshots and look at them.
2. Click "Register" on the login page: the old column leaves to the left, the
   new one enters from the right. Click "Login" on the register page: the
   opposite direction.
3. Confirm no error overlay and no hydration or console errors.

- [ ] **Step 12: Commit**

```bash
git add src/components/auth/motion/auth-variants.ts src/styles/auth-motion.css src/app/globals.css src/components/auth/auth-page.tsx src/components/auth/layout/brand-panel.tsx src/components/auth/layout/auth-shell.tsx "src/app/(auth)/auth/layout.tsx" "src/app/(auth)/auth/login/page.tsx" "src/app/(auth)/auth/register/page.tsx"
git commit -m "feat: Add motion shell, brand panel and page frame to auth"
```

---

### Task 2: Migrate the remaining pages; two-factor interactions

**Files:**

- Modify: `src/app/(auth)/auth/forgot-password/page.tsx`
- Modify: `src/app/(auth)/auth/new-password/page.tsx`
- Modify: `src/app/(auth)/auth/two-factor/page.tsx`
- Modify: `src/components/auth/two-factor-form.tsx`

**Interfaces:**

- Consumes: `AuthPage` and `AuthTopLink` from Task 1
- Produces: `MotionSlot` (module-level `motion.create(InputOTPSlot)`) used only inside `two-factor-form.tsx`

- [ ] **Step 1: Migrate forgot-password**

Replace the returned JSX in `src/app/(auth)/auth/forgot-password/page.tsx`:

```tsx
return (
  <AuthPage
    title={t("request-password-reset")}
    description={`${t("password-reset-description")}.`}
    withSocial
    topLinks={[
      { text: t("dont-have-an-account"), label: t("register"), href: "register" },
      { text: t("already-have-an-account"), label: t("login"), href: "login" },
    ]}
    copyright={APP_CONFIG.copyright}
  >
    <ResetForm traceId={traceId} />
  </AuthPage>
);
```

Imports: `next`, `next/headers`, `next/navigation`, `next-intl/server`, `uuid`,
`@/components/auth/auth-page`, `@/components/auth/reset-form`,
`@/config/app-config`, `@/lib/auth`.

- [ ] **Step 2: Migrate new-password**

Replace the returned JSX in `src/app/(auth)/auth/new-password/page.tsx`:

```tsx
return (
  <AuthPage
    title={t("new-password-title")}
    description={`${t("new-password-description")}.`}
    withSocial
    topLinks={[{ text: t("dont-have-an-account"), label: t("register"), href: "register" }]}
    copyright={APP_CONFIG.copyright}
  >
    <NewPasswordForm traceId={traceId} />
  </AuthPage>
);
```

Imports: `next`, `next/headers`, `next/navigation`, `next-intl/server`, `uuid`,
`@/components/auth/auth-page`, `@/components/auth/new-password-form`,
`@/config/app-config`, `@/lib/auth`.

- [ ] **Step 3: Migrate two-factor**

Replace the returned JSX in `src/app/(auth)/auth/two-factor/page.tsx`:

```tsx
return (
  <AuthPage
    title={t("title")}
    description={t("description")}
    topLinks={[{ label: t("back-to-login"), href: AUTH_CONFIG.loginPage }]}
    copyright={APP_CONFIG.copyright}
  >
    <TwoFactorForm />
  </AuthPage>
);
```

Imports: `next`, `next/headers`, `next/navigation`, `next-intl/server`,
`@/components/auth/auth-page`, `@/components/auth/two-factor-form`,
`@/config/app-config`, `@/config/auth-config`, `@/lib/auth`. The
`getTranslations("auth")` call goes away; `build-with-love` is read inside
`AuthPage`.

- [ ] **Step 4: Add the two-factor interactions**

In `src/components/auth/two-factor-form.tsx`:

Add to the imports:

```tsx
import { AnimatePresence, motion, useAnimationControls } from "framer-motion";
```

Add after the `type Mode` line:

```tsx
/** The slot itself is the motion element, so the group's first/last styling is untouched. */
const MotionSlot = motion.create(InputOTPSlot);
```

Inside the component, after the `isBusy` state:

```tsx
const shake = useAnimationControls();
```

Wrap the two mode blocks with `AnimatePresence` and turn each into a keyed
`motion.div`:

```tsx
<AnimatePresence mode="wait" initial={false}>
  {mode === "totp" ? (
    <motion.div
      key="totp"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.18 }}
      className="space-y-2"
    >
      {/* existing label + InputOTP, with each slot replaced as shown below */}
    </motion.div>
  ) : (
    <motion.div
      key="backup"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.18 }}
      className="space-y-2"
    >
      {/* existing label + Input, unchanged */}
    </motion.div>
  )}
</AnimatePresence>
```

Replace the six `<InputOTPSlot>` calls with:

```tsx
{
  Array.from({ length: 6 }).map((_, index) => (
    <MotionSlot
      key={code[index] ? `${index}-${code[index]}` : `${index}-empty`}
      index={index}
      initial={code[index] ? { scale: 0.7, opacity: 0.4 } : false}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 520, damping: 24 }}
    />
  ));
}
```

Attach the controls to the form and shake on a wrong code:

```tsx
<motion.form animate={shake} onSubmit={onSubmit} className="space-y-4">
```

```tsx
setError(t("invalid-code"));
void shake.start({ x: [0, -8, 8, -6, 6, 0], transition: { duration: 0.45 } });
```

- [ ] **Step 5: Typecheck and lint**

```bash
npx tsc --noEmit
npx eslint src/components/auth "src/app/(auth)"
```

Expected: exit 0, no output.

- [ ] **Step 6: Look at it in the browser**

1. `/auth/forgot-password`, `/auth/new-password`, `/auth/two-factor` render
   with the same choreography; forgot-password has two top lines.
2. On `/auth/two-factor`: type digits (slots pop), switch to backup code and
   back (content slides), enter a wrong code and submit (form shakes, message
   appears).
3. Submit an empty login form: field messages slide in with the shake.
4. Mobile screenshot of one page.

- [ ] **Step 7: Commit**

```bash
git add "src/app/(auth)/auth/forgot-password/page.tsx" "src/app/(auth)/auth/new-password/page.tsx" "src/app/(auth)/auth/two-factor/page.tsx" src/components/auth/two-factor-form.tsx
git commit -m "feat: Bring the remaining auth pages into the motion frame"
```

---

### Task 3: Error page, reduced motion, final checks

**Files:**

- Modify: `src/app/(auth)/auth/error/page.tsx`

**Interfaces:**

- Consumes: `AuthPage` (Task 1), `EASE_OUT_EXPO` from `@/components/main/motion/motion-primitives`

- [ ] **Step 1: Restyle the error page into the frame**

Replace `src/app/(auth)/auth/error/page.tsx`:

```tsx
"use client";

import { motion, useAnimationControls } from "framer-motion";
import { AlertCircle } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect } from "react";

import { AuthPage } from "@/components/auth/auth-page";
import { EASE_OUT_EXPO } from "@/components/main/motion/motion-primitives";
import { Button } from "@/components/ui/button";
import { APP_CONFIG } from "@/config/app-config";

export default function AuthError() {
  const searchParams = useSearchParams();
  const error = searchParams.get("error");
  const code = useAnimationControls();

  useEffect(() => {
    void code.start({ x: [0, -6, 6, -4, 4, 0], transition: { duration: 0.5, delay: 0.6 } });
  }, [code]);

  return (
    <AuthPage
      title="Auth Error"
      description="We encountered an issue while processing your request."
      topLinks={[{ label: "Return to Application", href: "/" }]}
      copyright={APP_CONFIG.copyright}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.5, ease: EASE_OUT_EXPO }}
        className="bg-card text-card-foreground rounded-xl border p-6 text-center shadow-sm"
      >
        <div className="bg-destructive/10 text-destructive mx-auto flex size-12 items-center justify-center rounded-full">
          <AlertCircle className="size-6" />
        </div>
        <p className="mt-4 text-sm">Please try again or contact the application owner if the problem persists.</p>
        {error ? (
          <motion.p animate={code} className="bg-muted text-muted-foreground mt-4 rounded-md p-3 text-sm">
            Error Code: <span className="text-destructive font-mono">{error}</span>
          </motion.p>
        ) : null}
        <Button asChild className="mt-6">
          <Link href="/">Return to Application</Link>
        </Button>
      </motion.div>
    </AuthPage>
  );
}
```

- [ ] **Step 2: Typecheck, lint, build**

```bash
npx tsc --noEmit
npx eslint src/components/auth "src/app/(auth)"
npm run build
```

Expected: exit 0 for all three; eslint prints nothing.

- [ ] **Step 3: Final browser pass (dev server on port 3000)**

1. `/auth/error?error=test`: card centered in the column, error code shakes once.
2. Emulate `prefers-reduced-motion: reduce`, reload `/auth/login`: title,
   description, form and links are visible immediately, no orbs, no float.
3. Dark mode: panel lights stay visible and the text stays readable.
4. Glass preset (`data-theme-preset="glass"`) in light mode: same check.
5. A real sign-in still succeeds and lands on the profile page.
6. No console errors other than the known Vercel insights script warnings, and
   no hydration warnings.

- [ ] **Step 4: Commit**

```bash
git add "src/app/(auth)/auth/error/page.tsx"
git commit -m "feat: Bring the auth error page into the motion frame"
```

---

## Deviations during execution

Recorded after the tasks ran, so the code above and the code in the tree differ
in these places:

1. **Page transitions are entrance-only.** `AnimatePresence` with an exit
   animation showed the next page's content inside the outgoing page, because
   the App Router replaces the layout's children in place. `pageSlide` became
   `pageEnter`; the wrapper is keyed by pathname, skips the slide on first
   paint, and the panel's entrance is clipped with `overflow-x-clip` so it
   cannot flash a horizontal scrollbar.
2. **The OTP pop is imperative.** `motion.create(InputOTPSlot)` gave the spring
   no starting style, so the animation ran from rest to rest and was invisible.
   `PopSlot` calls `animate(ref.current, { scale: [0.7, 1], opacity: [0.4, 1] })`
   when a digit lands, and skips it under reduced motion.
3. **The OTP slots span the form width** (`w-full` group, `w-auto flex-1`
   slots), matching the Verify button, per the owner's request during the task.
4. **BrandPanel does not branch its markup on `useReducedMotion`.** The hook is
   false on the server and true on a reduced-motion client, so the different
   tree failed hydration. The orbs always render and their loops are simply not
   started when motion is reduced.
5. `AuthShell` derives direction and "has navigated" from one render-phase
   state object, avoiding a `set-state-in-effect` warning.
