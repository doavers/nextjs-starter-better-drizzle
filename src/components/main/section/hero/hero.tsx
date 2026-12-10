import { getTranslations } from "next-intl/server";

import { HeroClient } from "./hero-client";

const Hero = async () => {
  const t = await getTranslations("hero");

  return (
    <HeroClient
      copy={{
        badge: t("badge"),
        title: t("title"),
        description: t("description"),
        learnMore: t("learn-more") || "Learn More",
        contactUs: t("contact-us") || "Contact Us",
        stats: {
          uptime: t("stats.uptime"),
          projects: t("stats.projects"),
          speed: t("stats.speed"),
        },
        floating: {
          statusLabel: t("floating.status-label"),
          statusValue: t("floating.status-value"),
          stackLabel: t("floating.stack-label"),
          stackValue: t("floating.stack-value"),
        },
      }}
    />
  );
};

export default Hero;
