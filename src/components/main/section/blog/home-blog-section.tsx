import { getTranslations } from "next-intl/server";

import SectionTitle from "@/components/main/common/section-title";
import { BlogType } from "@/types/common/blog-type";
import { Blog } from "@/types/frontend/blog";

import SingleBlog from "./single-blog";

type HomeBlogPost = (Blog | BlogType) & { _id?: number };

const HomeBlogSection = async ({ posts }: { posts: HomeBlogPost[] }) => {
  const t = await getTranslations("blog");

  return (
    <section className="bg-muted/30 py-20 lg:py-28 dark:bg-zinc-950/60">
      <div className="mx-auto max-w-screen-xl px-4">
        <div className="mb-14 lg:mb-16">
          <SectionTitle subtitle={t("subtitle")} title={t("title")} paragraph={t("description")} width="640px" center />
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {posts.slice(0, 3).map((post, i) => {
            const normalizedPost: Blog = {
              id: "id" in post ? post.id : post._id,
              title: post.title,
              slug: post.slug,
              excerpt: post.excerpt,
              coverImage: post.coverImage,
              date: post.date instanceof Date ? post.date.toISOString() : post.date,
            };
            return <SingleBlog key={post._id ?? ("id" in post ? post.id : undefined) ?? i} blog={normalizedPost} />;
          })}
        </div>
      </div>
    </section>
  );
};

export default HomeBlogSection;
