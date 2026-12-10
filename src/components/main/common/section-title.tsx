"use client";

import { motion } from "framer-motion";

import { EASE_OUT_EXPO } from "@/components/main/motion/motion-primitives";

const SectionTitle = ({
  subtitle,
  title,
  paragraph,
  width = "635px",
  center,
}: {
  subtitle?: string;
  title: string;
  paragraph: string;
  width?: string;
  center?: boolean;
}) => {
  return (
    <div className="-mx-4 flex flex-wrap">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.65, ease: EASE_OUT_EXPO }}
        className={`w-full px-4 ${center ? "mx-auto text-center" : ""}`}
        style={{ maxWidth: width }}
      >
        {subtitle && (
          <span className="border-primary/20 bg-primary/10 text-primary dark:border-primary/30 dark:bg-primary/15 mb-3 inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-xs font-semibold tracking-wider uppercase">
            <span className="bg-primary h-1.5 w-1.5 rounded-full" />
            {subtitle}
          </span>
        )}
        <h2 className="text-foreground mb-4 text-3xl font-bold tracking-tight sm:text-4xl md:text-[42px] md:leading-[1.15]">
          {title}
        </h2>
        <p className="text-muted-foreground text-base leading-relaxed sm:text-lg sm:leading-relaxed">{paragraph}</p>
      </motion.div>
    </div>
  );
};

export default SectionTitle;
