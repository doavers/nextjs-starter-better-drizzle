"use client";

import { format } from "date-fns";
import { motion } from "framer-motion";
import { ArrowRight, Calendar } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";

import { EASE_OUT_EXPO } from "@/components/main/motion/motion-primitives";
import { Blog } from "@/types/frontend/blog";

const SingleBlog = ({ blog }: { blog: Blog }) => {
  const { title, coverImage, excerpt, date, slug } = blog;
  const t = useTranslations("blog");

  return (
    <motion.article
      initial={{ y: 24 }}
      whileInView={{ y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      whileHover={{ y: -6 }}
      transition={{ duration: 0.5, ease: EASE_OUT_EXPO }}
      className="group border-border/70 bg-card hover:border-primary/40 flex h-full flex-col overflow-hidden rounded-2xl border shadow-xs transition-all duration-300 hover:shadow-xl"
    >
      <Link
        href={`/blogs/${slug}`}
        aria-label={title ?? "blog cover"}
        className="relative block aspect-[16/10] w-full overflow-hidden"
      >
        <Image
          src={coverImage ?? "/images/image-not-available.png"}
          alt={title ?? "blog cover"}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 408px"
          className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent" />
      </Link>

      <div className="flex flex-1 flex-col justify-between p-6">
        <div>
          <span className="bg-primary/10 text-primary mb-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold">
            <Calendar className="h-3.5 w-3.5" />
            {date ? format(new Date(date), "dd MMM yyyy") : ""}
          </span>

          <h3 className="mb-3">
            <Link
              href={`/blogs/${slug}`}
              className="text-foreground hover:text-primary line-clamp-2 text-xl font-bold tracking-tight transition-colors"
            >
              {title}
            </Link>
          </h3>

          <p className="text-muted-foreground mb-5 line-clamp-2 text-sm leading-relaxed">{excerpt}</p>
        </div>

        <Link
          href={`/blogs/${slug}`}
          className="text-foreground hover:text-primary inline-flex items-center gap-1.5 text-sm font-semibold transition-colors"
        >
          <span>
            {t("read-more")}: {title}
          </span>
          <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
        </Link>
      </div>
    </motion.article>
  );
};

export default SingleBlog;
