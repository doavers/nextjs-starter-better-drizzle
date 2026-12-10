"use client";

import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowRight, Award } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";

import { AnimatedCounter, EASE_OUT_EXPO, Reveal } from "@/components/main/motion/motion-primitives";

export interface AboutCopy {
  badge: string;
  jobTitle: string;
  description: string;
  knowMore: string;
  weHave: string;
  yearsOfExperience: string;
}

export function AboutClient({ copy }: { copy: AboutCopy }) {
  const sectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });

  const leftColY = useTransform(scrollYProgress, [0, 1], [24, -24]);
  const rightColY = useTransform(scrollYProgress, [0, 1], [-18, 18]);

  return (
    <section ref={sectionRef} id="about" className="relative overflow-hidden py-20 lg:py-28 dark:bg-black">
      <div className="mx-auto max-w-screen-xl px-4">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Left Narrative */}
          <div className="lg:col-span-6">
            <Reveal y={24}>
              <span className="border-primary/20 bg-primary/10 text-primary mb-4 inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-xs font-semibold tracking-wider uppercase">
                <span className="bg-primary h-1.5 w-1.5 rounded-full" />
                {copy.badge}
              </span>

              <h2 className="text-foreground mb-5 text-3xl leading-tight font-bold tracking-tight sm:text-4xl lg:text-[42px] lg:leading-[1.15]">
                {copy.jobTitle}
              </h2>

              <p className="text-muted-foreground mb-8 text-base leading-relaxed sm:text-lg">{copy.description}</p>

              <motion.div whileHover={{ scale: 1.03, y: -2 }} whileTap={{ scale: 0.98 }} className="inline-block">
                <Link
                  href="/about"
                  className="group bg-primary text-primary-foreground hover:bg-primary/90 inline-flex items-center justify-center gap-2 rounded-xl px-7 py-3.5 text-base font-semibold shadow-md transition-all duration-200"
                >
                  <span>{copy.knowMore}</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                </Link>
              </motion.div>
            </Reveal>
          </div>

          {/* Right Parallax Collage */}
          <div className="lg:col-span-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6">
              <motion.div style={{ y: leftColY }}>
                <motion.div
                  initial={{ opacity: 0, scale: 0.94 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.7, ease: EASE_OUT_EXPO }}
                  className="border-border/60 relative h-[320px] overflow-hidden rounded-2xl border shadow-lg sm:h-[440px]"
                >
                  <Image
                    src="/images/about/about-image-01.jpg"
                    alt="Doavers engineering workspace"
                    fill
                    sizes="(max-width: 640px) 100vw, 320px"
                    className="object-cover object-center transition-transform duration-700 hover:scale-105"
                  />
                </motion.div>
              </motion.div>

              <motion.div style={{ y: rightColY }} className="flex flex-col gap-4 sm:gap-6">
                <motion.div
                  initial={{ opacity: 0, scale: 0.94 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.7, delay: 0.12, ease: EASE_OUT_EXPO }}
                  className="border-border/60 relative h-[220px] overflow-hidden rounded-2xl border shadow-lg sm:h-[260px]"
                >
                  <Image
                    src="/images/about/about-image-02.jpg"
                    alt="Doavers product collaboration"
                    fill
                    sizes="(max-width: 640px) 100vw, 320px"
                    className="object-cover object-center transition-transform duration-700 hover:scale-105"
                  />
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.7, delay: 0.2, ease: EASE_OUT_EXPO }}
                  whileHover={{ y: -4 }}
                  className="bg-primary text-primary-foreground relative flex min-h-[156px] items-center justify-between overflow-hidden rounded-2xl p-6 shadow-xl"
                >
                  <div className="relative z-10">
                    <span className="block text-sm font-semibold opacity-85">{copy.weHave}</span>
                    <span className="my-1 block text-5xl font-extrabold tracking-tight">
                      <AnimatedCounter target={12} suffix="+" />
                    </span>
                    <span className="block text-sm font-medium opacity-90">{copy.yearsOfExperience}</span>
                  </div>
                  <div className="relative z-10 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-sm">
                    <Award className="h-7 w-7" />
                  </div>

                  {/* Subtle animated geometric rings */}
                  <motion.div
                    aria-hidden="true"
                    animate={{ rotate: 360 }}
                    transition={{ duration: 28, repeat: Infinity, ease: "linear" }}
                    className="pointer-events-none absolute -right-8 -bottom-8 h-36 w-36 rounded-full border border-white/15"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-10 -left-10 h-28 w-28 rounded-full bg-white/10 blur-xl"
                  />
                </motion.div>
              </motion.div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
