"use client";

import { AnimatePresence, motion } from "framer-motion";
import { HelpCircle, Plus } from "lucide-react";
import { useState } from "react";

import { EASE_OUT_EXPO, StaggerCard, StaggerGrid } from "@/components/main/motion/motion-primitives";

export type FaqItem = {
  id: number;
  question: string;
  answer: string;
};

export function FaqClient({ items }: { items: FaqItem[] }) {
  const [openId, setOpenId] = useState<number | null>(items[0]?.id ?? null);

  const toggle = (id: number) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  return (
    <StaggerGrid staggerDelay={0.07} className="mt-14 grid grid-cols-1 gap-4 lg:mt-16 lg:grid-cols-2 lg:gap-6">
      {items.map((item) => {
        const isOpen = openId === item.id;
        return (
          <StaggerCard key={item.id}>
            <div
              className={`border-border/70 bg-card overflow-hidden rounded-2xl border transition-all duration-300 ${
                isOpen ? "border-primary/40 shadow-lg" : "hover:border-primary/25 shadow-xs"
              }`}
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => toggle(item.id)}
                className="flex w-full items-center justify-between gap-4 p-6 text-left"
              >
                <div className="flex items-center gap-3.5">
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors duration-300 ${
                      isOpen ? "bg-primary text-primary-foreground" : "bg-primary/10 text-primary"
                    }`}
                  >
                    <HelpCircle className="h-5 w-5" />
                  </span>
                  <span className="text-foreground text-base font-semibold sm:text-lg">{item.question}</span>
                </div>

                <motion.span
                  animate={{ rotate: isOpen ? 45 : 0 }}
                  transition={{ duration: 0.25, ease: EASE_OUT_EXPO }}
                  className="text-muted-foreground flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-transparent"
                >
                  <Plus className="h-5 w-5" />
                </motion.span>
              </button>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.3, ease: EASE_OUT_EXPO }}
                    className="overflow-hidden"
                  >
                    <div className="border-border/50 text-muted-foreground border-t px-6 pt-4 pb-6 pl-[4.75rem] text-sm leading-relaxed sm:text-base">
                      {item.answer}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </StaggerCard>
        );
      })}
    </StaggerGrid>
  );
}
