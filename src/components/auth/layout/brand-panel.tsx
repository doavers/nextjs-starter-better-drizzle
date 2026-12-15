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
        {/* The markup is the same with and without reduced motion: `useReducedMotion` is
            false on the server, so a different tree here would fail hydration. */}
        {ORBS.map((orb) => (
          <motion.div
            key={orb.duration}
            className={`absolute rounded-full blur-3xl ${orb.className}`}
            style={{ width: orb.size, height: orb.size, left: orb.left, top: orb.top }}
            animate={reduceMotion ? undefined : { x: orb.x, y: orb.y, scale: orb.scale }}
            transition={reduceMotion ? undefined : { duration: orb.duration, repeat: Infinity, ease: "easeInOut" }}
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
            <motion.div
              animate={reduceMotion ? undefined : { y: [0, -4, 0] }}
              transition={reduceMotion ? undefined : { duration: 6, repeat: Infinity, ease: "easeInOut" }}
            >
              <Command className="size-10" />
            </motion.div>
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
