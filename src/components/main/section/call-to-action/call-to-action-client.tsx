"use client";

import { motion } from "framer-motion";
import { ArrowRight, Sparkles } from "lucide-react";
import Link from "next/link";

import { EASE_OUT_EXPO } from "@/components/main/motion/motion-primitives";

export function CallToActionClient({
  title,
  highlight,
  description,
  ctaLabel,
}: {
  title: string;
  highlight: string;
  description: string;
  ctaLabel: string;
}) {
  return (
    <section className="relative overflow-hidden py-16 lg:py-24 dark:bg-black">
      <div className="mx-auto max-w-screen-xl px-4">
        <motion.div
          initial={{ opacity: 0, y: 28, scale: 0.98 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.7, ease: EASE_OUT_EXPO }}
          className="bg-primary text-primary-foreground relative overflow-hidden rounded-3xl px-6 py-16 shadow-2xl sm:px-12 lg:py-20"
        >
          {/* Animated ambient orbs inside CTA banner */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            <motion.div
              animate={{ scale: [1, 1.15, 1], opacity: [0.18, 0.32, 0.18] }}
              transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
              className="absolute -top-24 -left-24 h-80 w-80 rounded-full bg-white/20 blur-3xl"
            />
            <motion.div
              animate={{ scale: [1, 1.2, 1], opacity: [0.15, 0.28, 0.15] }}
              transition={{ duration: 10, repeat: Infinity, ease: "easeInOut", delay: 1 }}
              className="absolute -right-24 -bottom-24 h-96 w-96 rounded-full bg-white/15 blur-3xl"
            />
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 36, repeat: Infinity, ease: "linear" }}
              className="absolute -top-16 right-12 h-48 w-48 rounded-full border border-white/15"
            />
            <motion.div
              animate={{ rotate: -360 }}
              transition={{ duration: 42, repeat: Infinity, ease: "linear" }}
              className="absolute -bottom-20 left-12 h-64 w-64 rounded-full border border-white/10"
            />
          </div>

          <div className="relative z-10 mx-auto max-w-2xl text-center">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-semibold tracking-wider uppercase backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5" />
              <span>{highlight}</span>
            </div>

            <h2 className="mb-4 text-3xl font-bold tracking-tight sm:text-4xl md:text-[42px] md:leading-[1.2]">
              {title}
            </h2>

            <p className="mx-auto mb-8 max-w-xl text-base leading-relaxed opacity-90 sm:text-lg">{description}</p>

            <motion.div whileHover={{ scale: 1.04, y: -2 }} whileTap={{ scale: 0.98 }} className="inline-block">
              <Link
                href="/contact"
                className="group bg-background text-foreground hover:bg-background/90 inline-flex items-center justify-center gap-2 rounded-xl px-8 py-4 text-base font-semibold shadow-lg transition-all duration-200"
              >
                <span>{ctaLabel}</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
            </motion.div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
