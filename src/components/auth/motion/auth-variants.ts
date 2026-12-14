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

/**
 * Page entrance. `custom` is 1 when moving forward through the auth flow, -1 when going back.
 * There is no exit: the App Router replaces the layout's children in place, so an
 * outgoing page would already show the next page's content while it animates out.
 */
export const pageEnter: Variants = {
  initial: (direction: number) => ({ opacity: 0, x: 40 * direction }),
  animate: { opacity: 1, x: 0, transition: { duration: 0.3, ease: EASE_OUT_EXPO } },
};
