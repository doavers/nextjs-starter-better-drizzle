"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";

import { Reveal } from "@/components/main/motion/motion-primitives";
import { Client } from "@/types/frontend/client";

export function ClientsClient({ clients, title }: { clients: Client[]; title: string }) {
  // Duplicate array for seamless infinite marquee loop
  const track = [...clients, ...clients, ...clients];

  return (
    <section className="border-border/50 bg-muted/20 relative overflow-hidden border-y py-12 dark:bg-black/40">
      <div className="mx-auto max-w-screen-xl px-4">
        <Reveal y={16}>
          <p className="text-muted-foreground mb-8 text-center text-xs font-semibold tracking-widest uppercase">
            {title}
          </p>
        </Reveal>

        <div className="relative flex overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]">
          <motion.div
            animate={{ x: ["0%", "-33.333%"] }}
            transition={{ duration: 24, repeat: Infinity, ease: "linear" }}
            className="flex shrink-0 items-center gap-12 pr-12 md:gap-16 md:pr-16"
          >
            {track.map((client, i) => (
              <Link
                key={`${client.id}-${i}`}
                href={client.link}
                target="_blank"
                rel="nofollow noopener noreferrer"
                className="group flex shrink-0 items-center justify-center opacity-60 grayscale transition-all duration-300 hover:scale-105 hover:opacity-100 hover:grayscale-0"
              >
                <Image
                  src={client.logo}
                  alt={client.title}
                  width={132}
                  height={36}
                  className="h-8 w-auto object-contain dark:hidden"
                />
                <Image
                  src={client.logoWhite}
                  alt={client.title}
                  width={132}
                  height={36}
                  className="hidden h-8 w-auto object-contain dark:block"
                />
              </Link>
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
