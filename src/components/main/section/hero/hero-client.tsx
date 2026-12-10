"use client";

import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowRight, CheckCircle2, Layers, Sparkles, Zap } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";

import { AnimatedCounter, EASE_OUT_EXPO } from "@/components/main/motion/motion-primitives";

export interface HeroCopy {
  badge: string;
  title: string;
  description: string;
  learnMore: string;
  contactUs: string;
  stats: {
    uptime: string;
    projects: string;
    speed: string;
  };
  floating: {
    statusLabel: string;
    statusValue: string;
    stackLabel: string;
    stackValue: string;
  };
}

export function HeroClient({ copy }: { copy: HeroCopy }) {
  const containerRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end start"],
  });

  const mockupY = useTransform(scrollYProgress, [0, 1], [0, 60]);
  const mockupScale = useTransform(scrollYProgress, [0, 1], [1, 0.96]);
  const glowY = useTransform(scrollYProgress, [0, 1], [0, 100]);

  const titleWords = copy.title.split(" ");

  return (
    <section
      ref={containerRef}
      id="home"
      className="relative overflow-hidden pt-[116px] pb-16 md:pt-[132px] md:pb-20 lg:pt-[156px] lg:pb-24"
    >
      {/* Ambient Animated Background */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        {/* Subtle technical dot/grid pattern */}
        <div
          className="absolute inset-0 opacity-[0.35] dark:opacity-[0.18]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, color-mix(in oklab, var(--foreground) 18%, transparent) 1px, transparent 0)",
            backgroundSize: "32px 32px",
            maskImage: "radial-gradient(ellipse 80% 70% at 50% 20%, #000 40%, transparent 100%)",
            WebkitMaskImage: "radial-gradient(ellipse 80% 70% at 50% 20%, #000 40%, transparent 100%)",
          }}
        />

        {/* Floating ambient orbs */}
        <motion.div
          style={{ y: glowY }}
          animate={{
            scale: [1, 1.08, 1],
            opacity: [0.35, 0.55, 0.35],
          }}
          transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
          className="bg-primary/20 dark:bg-primary/25 absolute -top-24 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full blur-[120px]"
        />
        <motion.div
          animate={{
            x: [0, 24, 0],
            y: [0, -18, 0],
          }}
          transition={{ duration: 11, repeat: Infinity, ease: "easeInOut" }}
          className="bg-chart-2/20 absolute top-1/3 -left-24 h-[320px] w-[320px] rounded-full blur-[100px]"
        />
        <motion.div
          animate={{
            x: [0, -24, 0],
            y: [0, 20, 0],
          }}
          transition={{ duration: 13, repeat: Infinity, ease: "easeInOut" }}
          className="bg-chart-1/20 absolute top-1/4 -right-24 h-[340px] w-[340px] rounded-full blur-[100px]"
        />
      </div>

      <div className="mx-auto max-w-screen-xl px-4">
        {/* Hero Copy */}
        <div className="mx-auto max-w-[840px] text-center">
          {/* Animated Pill Badge */}
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.5, ease: EASE_OUT_EXPO }}
            className="mb-6 inline-flex justify-center"
          >
            <span className="border-primary/20 bg-background/80 text-foreground inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-medium shadow-xs backdrop-blur-md sm:text-sm">
              <span className="relative flex h-2 w-2">
                <span className="bg-primary absolute inline-flex h-full w-full animate-ping rounded-full opacity-75" />
                <span className="bg-primary relative inline-flex h-2 w-2 rounded-full" />
              </span>
              <span>{copy.badge}</span>
              <Sparkles className="text-primary h-3.5 w-3.5" />
            </span>
          </motion.div>

          {/* Kinetic Word-by-Word Title */}
          <h1 className="text-foreground mb-6 text-4xl leading-[1.12] font-extrabold tracking-tight sm:text-5xl md:text-6xl">
            {titleWords.map((word, index) => (
              <span key={`${word}-${index}`} className="inline-block overflow-hidden align-bottom">
                <motion.span
                  initial={{ y: "100%", opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{
                    duration: 0.55,
                    delay: 0.08 + index * 0.045,
                    ease: EASE_OUT_EXPO,
                  }}
                  className="inline-block pr-[0.26em]"
                >
                  {word}
                </motion.span>
              </span>
            ))}
          </h1>

          {/* Subtitle */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.35, ease: EASE_OUT_EXPO }}
            className="text-muted-foreground mx-auto mb-9 max-w-[680px] text-base leading-relaxed sm:text-lg"
          >
            {copy.description}
          </motion.p>

          {/* Interactive CTA Group */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.45, ease: EASE_OUT_EXPO }}
            className="mb-10 flex flex-wrap items-center justify-center gap-4"
          >
            <motion.div whileHover={{ scale: 1.03, y: -2 }} whileTap={{ scale: 0.98 }}>
              <Link
                href="/services"
                className="group bg-primary text-primary-foreground hover:bg-primary/90 inline-flex items-center justify-center gap-2 rounded-xl px-7 py-3.5 text-base font-semibold shadow-lg transition-all duration-200"
              >
                <span>{copy.learnMore}</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
            </motion.div>

            <motion.div whileHover={{ scale: 1.03, y: -2 }} whileTap={{ scale: 0.98 }}>
              <Link
                href="/contact"
                className="border-border bg-background/80 text-foreground hover:bg-accent inline-flex items-center justify-center gap-2 rounded-xl border px-7 py-3.5 text-base font-semibold shadow-xs backdrop-blur-sm transition-all duration-200"
              >
                <span>{copy.contactUs}</span>
              </Link>
            </motion.div>
          </motion.div>

          {/* Compact Animated Metrics Row */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.55, ease: EASE_OUT_EXPO }}
            className="border-border/60 bg-card/60 mx-auto mb-14 grid max-w-xl grid-cols-3 divide-x rounded-2xl border px-4 py-3.5 backdrop-blur-md"
          >
            <div className="px-2 text-center">
              <div className="text-foreground text-xl font-bold sm:text-2xl">
                <AnimatedCounter target={99} suffix=".9%" />
              </div>
              <div className="text-muted-foreground text-[11px] font-medium sm:text-xs">{copy.stats.uptime}</div>
            </div>
            <div className="px-2 text-center">
              <div className="text-foreground text-xl font-bold sm:text-2xl">
                <AnimatedCounter target={150} suffix="+" />
              </div>
              <div className="text-muted-foreground text-[11px] font-medium sm:text-xs">{copy.stats.projects}</div>
            </div>
            <div className="px-2 text-center">
              <div className="text-foreground text-xl font-bold sm:text-2xl">
                <AnimatedCounter target={10} suffix="x" />
              </div>
              <div className="text-muted-foreground text-[11px] font-medium sm:text-xs">{copy.stats.speed}</div>
            </div>
          </motion.div>
        </div>

        {/* Interactive Showcase Frame with Scroll Parallax & Floating Chips */}
        <motion.div
          style={{ y: mockupY, scale: mockupScale }}
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.85, delay: 0.5, ease: EASE_OUT_EXPO }}
          className="relative mx-auto max-w-[940px]"
        >
          {/* Floating Left Badge */}
          <motion.div
            initial={{ opacity: 0, x: -24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7, delay: 0.85, ease: EASE_OUT_EXPO }}
            className="border-border/80 bg-background/90 absolute -top-5 -left-2 z-20 hidden items-center gap-3 rounded-2xl border px-4 py-3 shadow-xl backdrop-blur-md md:flex lg:-left-8"
          >
            <motion.div
              animate={{ y: [0, -4, 0] }}
              transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
              className="flex items-center gap-3"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-500">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div>
                <p className="text-muted-foreground text-[11px] font-medium">{copy.floating.statusLabel}</p>
                <p className="text-foreground text-sm font-bold">{copy.floating.statusValue}</p>
              </div>
            </motion.div>
          </motion.div>

          {/* Floating Right Badge */}
          <motion.div
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7, delay: 0.95, ease: EASE_OUT_EXPO }}
            className="border-border/80 bg-background/90 absolute -right-2 -bottom-5 z-20 hidden items-center gap-3 rounded-2xl border px-4 py-3 shadow-xl backdrop-blur-md md:flex lg:-right-8"
          >
            <motion.div
              animate={{ y: [0, 4, 0] }}
              transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut", delay: 0.6 }}
              className="flex items-center gap-3"
            >
              <div className="bg-primary/15 text-primary flex h-10 w-10 items-center justify-center rounded-xl">
                <Layers className="h-5 w-5" />
              </div>
              <div>
                <p className="text-muted-foreground text-[11px] font-medium">{copy.floating.stackLabel}</p>
                <p className="text-foreground text-sm font-bold">{copy.floating.stackValue}</p>
              </div>
            </motion.div>
          </motion.div>

          {/* Window Frame */}
          <div className="border-border/80 bg-card/70 relative overflow-hidden rounded-2xl border p-2 shadow-2xl backdrop-blur-xl sm:rounded-3xl sm:p-3">
            {/* Browser Top Chrome */}
            <div className="border-border/60 bg-muted/50 mb-2 flex items-center justify-between rounded-xl border px-4 py-2.5 sm:mb-3">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-400/80" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
              </div>
              <div className="bg-background/80 text-muted-foreground flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium">
                <Zap className="text-primary h-3 w-3" />
                <span>doavers.com</span>
              </div>
              <div className="w-10" />
            </div>

            {/* Hero Showcase Image */}
            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl sm:rounded-2xl">
              <Image
                src="/images/hero/hero-image-sdlc.jpg"
                alt="Doavers Digital Product Showcase"
                priority
                fill
                sizes="(max-width: 940px) 100vw, 940px"
                className="object-cover transition-transform duration-700 hover:scale-[1.02]"
              />
              <div className="from-background/30 pointer-events-none absolute inset-0 bg-gradient-to-t via-transparent to-transparent" />
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
