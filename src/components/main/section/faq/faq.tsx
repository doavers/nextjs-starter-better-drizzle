import { getTranslations } from "next-intl/server";

import SectionTitle from "@/components/main/common/section-title";

import { FaqClient, FaqItem } from "./faq-client";

const Faq = async () => {
  const t = await getTranslations("faq");

  const faqItems: FaqItem[] = [
    { id: 1, question: t("faq-list.1.question"), answer: t("faq-list.1.answer") },
    { id: 2, question: t("faq-list.2.question"), answer: t("faq-list.2.answer") },
    { id: 3, question: t("faq-list.3.question"), answer: t("faq-list.3.answer") },
    { id: 4, question: t("faq-list.4.question"), answer: t("faq-list.4.answer") },
    { id: 5, question: t("faq-list.5.question"), answer: t("faq-list.5.answer") },
    { id: 6, question: t("faq-list.6.question"), answer: t("faq-list.6.answer") },
  ];

  return (
    <section id="faq" className="relative overflow-hidden py-20 lg:py-28 dark:bg-black">
      <div className="mx-auto max-w-screen-xl px-4">
        <SectionTitle subtitle={t("subtitle")} title={t("title")} paragraph={t("description")} width="640px" center />

        <FaqClient items={faqItems} />
      </div>
    </section>
  );
};

export default Faq;
