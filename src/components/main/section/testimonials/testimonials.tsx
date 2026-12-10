import { getTranslations } from "next-intl/server";

import SectionTitle from "@/components/main/common/section-title";
import { StaggerGrid } from "@/components/main/motion/motion-primitives";
import { Testimonial } from "@/types/frontend/testimonial";

import SingleTestimonial from "./single-testimonial";

const Testimonials = async () => {
  const t = await getTranslations("testimonials");

  const testimonialData: Testimonial[] = [
    {
      id: 1,
      name: t("testimonial-list.1.name"),
      designation: t("testimonial-list.1.position"),
      content: t("testimonial-list.1.feedback"),
      image: "/images/testimonials/author-01.png",
      star: 5,
    },
    {
      id: 2,
      name: t("testimonial-list.2.name"),
      designation: t("testimonial-list.2.position"),
      content: t("testimonial-list.2.feedback"),
      image: "/images/testimonials/author-02.png",
      star: 5,
    },
    {
      id: 3,
      name: t("testimonial-list.3.name"),
      designation: t("testimonial-list.3.position"),
      content: t("testimonial-list.3.feedback"),
      image: "/images/testimonials/author-03.png",
      star: 5,
    },
  ];

  return (
    <section id="testimonials" className="bg-muted/30 relative overflow-hidden py-20 lg:py-28 dark:bg-zinc-950/60">
      <div className="mx-auto max-w-screen-xl px-4">
        <SectionTitle subtitle={t("subtitle")} title={t("title")} paragraph={t("description")} width="640px" center />

        <StaggerGrid staggerDelay={0.1} className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-2 lg:mt-16 lg:grid-cols-3">
          {testimonialData.map((testimonial) => (
            <SingleTestimonial key={testimonial.id} testimonial={testimonial} />
          ))}
        </StaggerGrid>
      </div>
    </section>
  );
};

export default Testimonials;
