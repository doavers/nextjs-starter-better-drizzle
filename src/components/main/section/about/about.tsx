import { getTranslations } from "next-intl/server";

import { AboutClient } from "./about-client";

const About = async () => {
  const t = await getTranslations("about-us");

  return (
    <AboutClient
      copy={{
        badge: t("title"),
        jobTitle: t("job-title"),
        description: t("description"),
        knowMore: t("know-more"),
        weHave: t("we-have"),
        yearsOfExperience: t("years-of-experience"),
      }}
    />
  );
};

export default About;
