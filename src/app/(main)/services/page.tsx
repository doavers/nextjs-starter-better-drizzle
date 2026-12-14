import { ArrowRight } from "lucide-react";
import { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import Breadcrumb from "@/components/main/common/breadcrumb";
import SectionHeader from "@/components/main/common/section-header";
import { Reveal } from "@/components/main/motion/motion-primitives";
import Services from "@/components/main/section/services/services";
import { APP_CONFIG } from "@/config/app-config";

export const metadata: Metadata = {
  title: `Our Services | ${APP_CONFIG.meta.title}`,
  description: "This is our sevices page",
};

const ServicesPage = async () => {
  const t = await getTranslations("services");

  return (
    <main>
      <Reveal>
        <div className="relative overflow-hidden">
          <div aria-hidden className="pointer-events-none absolute inset-0">
            <div className="bg-primary/10 absolute -top-32 right-1/4 size-80 rounded-full blur-[110px]" />
            <div className="bg-chart-3/15 absolute top-10 left-1/5 size-72 rounded-full blur-[100px]" />
          </div>
          <Breadcrumb pageName={t("title")} pageDescription={t("description")} />
        </div>
      </Reveal>

      <Services />

      <div className="mx-auto px-4 pt-24 md:px-8 xl:px-0">
        <SectionHeader
          headerInfo={{
            title: t("explore-our"),
            subtitle: t("latest-projects"),
            description: t("portfolio-description"),
          }}
        />
        <Reveal delay={0.2} y={20} className="mx-auto mt-12 mb-32 text-center">
          <Link
            href="/portfolio"
            className="group bg-foreground text-background hover:bg-primary hover:text-primary-foreground inline-flex items-center justify-center gap-2 rounded-xl px-7 py-3.5 text-base font-semibold shadow-md transition-all duration-300 hover:-translate-y-0.5"
          >
            <span>{t("explore-our-portfolio")}</span>
            <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
          </Link>
        </Reveal>
      </div>
    </main>
  );
};

export default ServicesPage;
