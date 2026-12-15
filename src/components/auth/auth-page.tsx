"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Fragment, type ReactNode } from "react";

import { fadeAfter, rise, stagger, word } from "@/components/auth/motion/auth-variants";
import { GoogleButton } from "@/components/auth/social-auth/google-button";
import { LocaleSwitcher } from "@/components/common/locale-switcher";

export interface AuthTopLink {
  /** Muted text placed before the link. */
  text?: string;
  label: string;
  href: string;
}

interface AuthPageProps {
  title: string;
  description: string;
  withSocial?: boolean;
  topLinks?: AuthTopLink[];
  copyright: string;
  children: ReactNode;
}

/**
 * Form column of an auth page: title, description, optional social button, the
 * form, the top links and the bottom bar, entering in that order.
 */
export function AuthPage({
  title,
  description,
  withSocial = false,
  topLinks = [],
  copyright,
  children,
}: AuthPageProps) {
  const t = useTranslations("auth");
  const words = title.split(" ");

  return (
    <motion.div
      variants={stagger(0.08, 0.05)}
      initial="hidden"
      animate="visible"
      className="relative flex h-full w-full"
    >
      <div className="mx-auto flex w-full flex-col justify-center space-y-8 sm:w-[350px]">
        <motion.div variants={stagger(0.06)} className="space-y-2 text-center">
          <h1 className="text-3xl font-medium">
            {words.map((part, index) => (
              <Fragment key={`${part}-${index}`}>
                <span className="inline-block overflow-hidden pb-1 align-bottom">
                  <motion.span variants={word} className="inline-block">
                    {part}
                  </motion.span>
                </span>
                {index < words.length - 1 ? " " : null}
              </Fragment>
            ))}
          </h1>
          <motion.p variants={rise} className="text-muted-foreground text-sm">
            {description}
          </motion.p>
        </motion.div>

        <div className="space-y-4">
          {withSocial ? (
            <>
              <motion.div variants={rise}>
                <GoogleButton className="w-full" />
              </motion.div>
              <motion.div
                variants={rise}
                className="after:border-border relative text-center text-sm after:absolute after:inset-0 after:top-1/2 after:z-0 after:flex after:items-center after:border-t"
              >
                <span className="bg-background text-muted-foreground relative z-10 px-2">{t("or-continue-with")}</span>
              </motion.div>
            </>
          ) : null}

          <motion.div variants={rise} data-auth-form="" className="relative">
            {children}
          </motion.div>
        </div>
      </div>

      <motion.div
        variants={fadeAfter(0.4)}
        className="absolute top-5 flex w-full flex-col items-end space-y-2 text-right lg:px-10"
      >
        {topLinks.map((link) => (
          <div key={link.href} className="text-muted-foreground text-sm">
            {link.text ? `${link.text} ` : null}
            <Link className="text-foreground" href={link.href}>
              {link.label}
            </Link>
          </div>
        ))}
      </motion.div>

      <motion.div variants={fadeAfter(0.4)} className="absolute bottom-5 flex w-full justify-between lg:px-10">
        <div className="text-sm">
          {t("build-with-love")} |{" "}
          <Link href="/" className="font-bold">
            {copyright}
          </Link>{" "}
        </div>
        <div className="flex items-center gap-1 text-sm">
          <LocaleSwitcher className="text-sm" />
        </div>
      </motion.div>
    </motion.div>
  );
}
