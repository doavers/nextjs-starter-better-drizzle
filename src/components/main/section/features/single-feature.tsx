"use client";

import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";

import { SpotlightCard, StaggerCard } from "@/components/main/motion/motion-primitives";
import { Feature } from "@/types/frontend/feature";

const SingleFeature = ({ feature }: { feature: Feature }) => {
  const { id, icon, title, paragraph, btn, btnLink } = feature;

  return (
    <StaggerCard className="h-full">
      <SpotlightCard className="flex h-full flex-col justify-between p-6 sm:p-7">
        <div>
          <div className="mb-6 flex items-center justify-between">
            <motion.div
              whileHover={{ rotate: 8, scale: 1.08 }}
              transition={{ type: "spring", stiffness: 350, damping: 18 }}
              className="bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground flex h-12 w-12 items-center justify-center rounded-xl transition-colors duration-300"
            >
              {icon}
            </motion.div>
            <span className="text-muted-foreground/40 font-mono text-xs font-semibold">
              {String(id).padStart(2, "0")}
            </span>
          </div>

          <h3 className="text-foreground mb-2.5 text-lg font-bold tracking-tight sm:text-xl">{title}</h3>
          <p className="text-muted-foreground mb-6 text-sm leading-relaxed">{paragraph}</p>
        </div>

        <Link
          href={btnLink}
          className="text-foreground hover:text-primary inline-flex items-center gap-1.5 text-sm font-semibold transition-colors"
        >
          <span>
            {btn}: {title}
          </span>
          <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </Link>
      </SpotlightCard>
    </StaggerCard>
  );
};

export default SingleFeature;
