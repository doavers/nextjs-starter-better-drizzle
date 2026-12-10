"use client";

import { motion } from "framer-motion";
import { Quote, Star } from "lucide-react";
import Image from "next/image";

import { SpotlightCard, StaggerCard } from "@/components/main/motion/motion-primitives";
import { Testimonial } from "@/types/frontend/testimonial";

const SingleTestimonial = ({ testimonial }: { testimonial: Testimonial }) => {
  const { star, name, image, content, designation } = testimonial;

  return (
    <StaggerCard className="h-full">
      <SpotlightCard className="flex h-full flex-col justify-between p-7 sm:p-8">
        <div>
          <div className="mb-5 flex items-center justify-between">
            <div className="flex items-center gap-1">
              {Array.from({ length: star }).map((_, index) => (
                <motion.span
                  key={index}
                  initial={{ opacity: 0, scale: 0.6 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.1 + index * 0.05, duration: 0.3 }}
                >
                  <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                </motion.span>
              ))}
            </div>
            <Quote className="text-primary/25 h-7 w-7" />
          </div>

          <p className="text-foreground/90 mb-8 text-base leading-relaxed">“{content}”</p>
        </div>

        <div className="border-border/60 flex items-center gap-4 border-t pt-5">
          <div className="ring-primary/20 relative h-12 w-12 shrink-0 overflow-hidden rounded-full ring-2">
            <Image src={image} alt={name} width={48} height={48} className="h-full w-full object-cover" />
          </div>

          <div>
            <h3 className="text-foreground text-sm font-bold">{name}</h3>
            <p className="text-muted-foreground text-xs">{designation}</p>
          </div>
        </div>
      </SpotlightCard>
    </StaggerCard>
  );
};

export default SingleTestimonial;
