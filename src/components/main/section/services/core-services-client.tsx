"use client";

import { motion } from "framer-motion";
import { ArrowRight, Cloud, CodeXml, ShoppingBasket, Smartphone } from "lucide-react";
import Link from "next/link";

import SectionTitle from "@/components/main/common/section-title";
import { Reveal, StaggerCard, StaggerGrid } from "@/components/main/motion/motion-primitives";

export type CoreServiceItem = {
  id: string;
  iconKey: "web" | "mobile" | "cloud" | "ecommerce";
  title: string;
  description: string;
};

const ICON_MAP = {
  web: CodeXml,
  mobile: Smartphone,
  cloud: Cloud,
  ecommerce: ShoppingBasket,
};

export function CoreServicesClient({
  title,
  description,
  exploreLabel,
  services,
}: {
  title: string;
  description: string;
  exploreLabel: string;
  services: CoreServiceItem[];
}) {
  return (
    <section id="services" className="bg-muted/30 relative overflow-hidden py-20 lg:py-28 dark:bg-zinc-950/60">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="bg-primary/5 absolute top-0 right-1/4 h-72 w-72 rounded-full blur-[110px]" />
      </div>

      <div className="mx-auto max-w-screen-xl px-4">
        <SectionTitle subtitle={title} title={title} paragraph={description} center width="680px" />

        <StaggerGrid
          staggerDelay={0.09}
          className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-2 lg:mt-16 lg:grid-cols-4"
        >
          {services.map((service) => {
            const Icon = ICON_MAP[service.iconKey];
            return (
              <StaggerCard key={service.id} className="h-full">
                <motion.div
                  whileHover={{ y: -8 }}
                  transition={{ type: "spring", stiffness: 300, damping: 22 }}
                  className="group border-border/70 bg-card hover:border-primary/40 relative flex h-full flex-col overflow-hidden rounded-2xl border p-7 text-center shadow-xs transition-all duration-300 hover:shadow-xl"
                >
                  {/* Animated top accent line */}
                  <span className="bg-primary absolute top-0 left-1/2 h-1 w-0 -translate-x-1/2 rounded-b-full transition-all duration-300 group-hover:w-2/3" />

                  <motion.div
                    whileHover={{ scale: 1.1, rotate: -4 }}
                    transition={{ type: "spring", stiffness: 350, damping: 16 }}
                    className="bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl transition-colors duration-300"
                  >
                    <Icon className="h-8 w-8" />
                  </motion.div>

                  <h3 className="text-foreground mb-3 text-xl font-bold tracking-tight">{service.title}</h3>
                  <p className="text-muted-foreground flex-grow text-sm leading-relaxed">{service.description}</p>
                </motion.div>
              </StaggerCard>
            );
          })}
        </StaggerGrid>

        <Reveal delay={0.2} y={20} className="mt-12 text-center">
          <motion.div whileHover={{ scale: 1.03, y: -2 }} whileTap={{ scale: 0.98 }} className="inline-block">
            <Link
              href="/services"
              className="group bg-foreground text-background hover:bg-primary hover:text-primary-foreground inline-flex items-center justify-center gap-2 rounded-xl px-7 py-3.5 text-base font-semibold shadow-md transition-all duration-300"
            >
              <span>{exploreLabel}</span>
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
            </Link>
          </motion.div>
        </Reveal>
      </div>
    </section>
  );
}
