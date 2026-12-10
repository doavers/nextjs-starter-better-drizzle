import { getTranslations } from "next-intl/server";

import SectionTitle from "@/components/main/common/section-title";
import { StaggerGrid } from "@/components/main/motion/motion-primitives";

import FeaturesData from "./features-data";
import SingleFeature from "./single-feature";

const Features = async () => {
  const t = await getTranslations("features");
  const featuresData = await FeaturesData();

  return (
    <section className="relative overflow-hidden py-20 lg:py-28 dark:bg-black">
      <div className="mx-auto max-w-screen-xl px-4">
        <SectionTitle subtitle={t("subtitle")} title={t("title")} paragraph={t("paragraph")} center width="700px" />

        <StaggerGrid
          staggerDelay={0.07}
          className="mt-14 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:mt-16 lg:grid-cols-4"
        >
          {featuresData.map((feature) => (
            <SingleFeature key={feature.id} feature={feature} />
          ))}
        </StaggerGrid>
      </div>
    </section>
  );
};

export default Features;
