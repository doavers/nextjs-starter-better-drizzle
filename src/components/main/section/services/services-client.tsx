"use client";

import { motion } from "framer-motion";
import { ArrowRight, CheckCircle2, Cloud, CodeXml, ShoppingBasket, Smartphone } from "lucide-react";
import Link from "next/link";

import { StaggerCard, StaggerGrid } from "@/components/main/motion/motion-primitives";
import { Button } from "@/components/ui/button";

export type ServiceItem = {
  id: string;
  iconKey: "web" | "mobile" | "cloud" | "ecommerce";
  title: string;
  description: string;
  features: string[];
  link: string;
};

const ICON_MAP = {
  web: CodeXml,
  mobile: Smartphone,
  cloud: Cloud,
  ecommerce: ShoppingBasket,
};

export function ServicesClient({ services, requestLabel }: { services: ServiceItem[]; requestLabel: string }) {
  return (
    <section id="services" className="relative overflow-hidden py-16 lg:py-24">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="bg-primary/5 absolute top-10 right-1/4 h-72 w-72 rounded-full blur-[110px]" />
      </div>

      <div className="mx-auto max-w-screen-xl px-4">
        <StaggerGrid staggerDelay={0.09} className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
          {services.map((service) => {
            const Icon = ICON_MAP[service.iconKey];
            return (
              <StaggerCard key={service.id} className="h-full">
                <motion.div
                  whileHover={{ y: -8 }}
                  transition={{ type: "spring", stiffness: 300, damping: 22 }}
                  className="group border-border/70 bg-card hover:border-primary/40 relative flex h-full flex-col overflow-hidden rounded-2xl border p-7 shadow-xs transition-all duration-300 hover:shadow-xl"
                >
                  {/* Accent line that grows across the top on hover */}
                  <span className="bg-primary absolute top-0 left-1/2 h-1 w-0 -translate-x-1/2 rounded-b-full transition-all duration-300 group-hover:w-2/3" />

                  <motion.div
                    whileHover={{ scale: 1.1, rotate: -4 }}
                    transition={{ type: "spring", stiffness: 350, damping: 16 }}
                    className="bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground mb-6 flex h-14 w-14 items-center justify-center rounded-2xl transition-colors duration-300"
                  >
                    <Icon className="h-7 w-7" />
                  </motion.div>

                  <h3 className="text-foreground mb-2 text-xl font-bold tracking-tight">{service.title}</h3>
                  <p className="text-muted-foreground mb-5 text-sm leading-relaxed">{service.description}</p>

                  <ul className="mb-6 space-y-2">
                    {service.features.map((feature) => (
                      <li key={feature} className="flex items-start gap-2 text-sm">
                        <CheckCircle2 className="text-primary mt-0.5 size-4 shrink-0" />
                        <span className="text-muted-foreground">{feature}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-auto">
                    <Button asChild variant="outline" className="group/btn w-full">
                      <Link href={service.link}>
                        {requestLabel}
                        <ArrowRight className="size-4 transition-transform group-hover/btn:translate-x-1" />
                      </Link>
                    </Button>
                  </div>
                </motion.div>
              </StaggerCard>
            );
          })}
        </StaggerGrid>
      </div>
    </section>
  );
}
