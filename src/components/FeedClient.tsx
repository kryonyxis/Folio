"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, Clock, Heart, Search } from "lucide-react";
import type { Post, PostBlock } from "@/lib/types";
import { FramedImage } from "./FramedImage";

interface FeedClientProps {
  posts: Post[];
}

function getLeadImage(blocks: PostBlock[]) {
  return blocks.find(
    (b): b is Extract<PostBlock, { type: "image" }> => b.type === "image"
  );
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function FeedClient({ posts }: FeedClientProps) {
  const [query, setQuery] = useState("");
  const [selectedTag, setSelectedTag] = useState<string>("All");

  const allTags = useMemo(() => {
    const set = new Set<string>();
    posts.forEach((p) => p.tags.forEach((t) => set.add(t)));
    return ["All", ...Array.from(set)];
  }, [posts]);

  const filteredPosts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return posts.filter((post) => {
      const matchesTag =
        selectedTag === "All" || post.tags.includes(selectedTag);
      if (!matchesTag) return false;
      if (!q) return true;
      return (
        post.title.toLowerCase().includes(q) ||
        post.subtitle.toLowerCase().includes(q) ||
        post.excerpt.toLowerCase().includes(q) ||
        post.author.toLowerCase().includes(q) ||
        post.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [posts, query, selectedTag]);

  if (posts.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
        <section className="bg-white border border-[#e7e2d8] rounded-3xl p-8 sm:p-12 space-y-5">
          <p className="text-xs uppercase tracking-[0.2em] text-[#9a3412] font-semibold">
            Welcome to Folio
          </p>
          <h1 className="font-editorial text-4xl sm:text-5xl font-medium tracking-tight text-[#18181b]">
            A quiet place for stories &amp;{" "}
            <span className="italic text-[#9a3412]">framed</span> images.
          </h1>
          <p className="text-base sm:text-lg text-[#52525b] leading-relaxed">
            Nothing has been published here yet. Start by writing your first
            post—add your thoughts, upload or link images, and place them inside
            circular, rectangular, arched, or polaroid frames. Each post will
            appear here as a glimpse and open into its own dedicated reading
            page.
          </p>
          <div className="pt-2">
            <Link
              href="/write"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#18181b] text-[#faf8f4] text-sm font-medium hover:bg-[#9a3412] transition-colors"
            >
              Write Your First Post <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </section>
      </div>
    );
  }

  const [featuredPost, ...restPosts] = filteredPosts;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      {/* Masthead */}
      <section className="mb-10 pb-8 border-b border-[#e7e2d8]">
        <p className="text-xs uppercase tracking-[0.2em] text-[#9a3412] font-semibold mb-2">
          Latest Stories
        </p>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <h1 className="font-editorial text-4xl sm:text-5xl font-medium tracking-tight text-[#18181b]">
              Essays, field notes &amp;{" "}
              <span className="italic text-[#9a3412]">framed</span> moments.
            </h1>
            <p className="mt-3 text-[#52525b] max-w-xl text-base leading-relaxed">
              Browse glimpses from recent stories below, or click any post to
              open its dedicated reading page.
            </p>
          </div>

          <div className="relative w-full md:w-72 shrink-0">
            <Search className="w-4 h-4 text-[#64625c] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search stories or authors..."
              className="w-full pl-10 pr-4 py-2.5 rounded-full bg-white border border-[#e7e2d8] text-sm text-[#18181b] placeholder:text-[#8c887e] focus:outline-none focus:border-[#9a3412] transition-colors"
            />
          </div>
        </div>

        {/* Tag Filters */}
        {allTags.length > 1 && (
          <div className="mt-6 flex flex-wrap gap-2">
            {allTags.map((tag) => {
              const active = selectedTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setSelectedTag(tag)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? "bg-[#18181b] text-[#faf8f4]"
                      : "bg-white border border-[#e7e2d8] text-[#52525b] hover:border-[#18181b]/40 hover:text-[#18181b]"
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {filteredPosts.length === 0 ? (
        <div className="bg-white border border-[#e7e2d8] rounded-2xl p-12 text-center">
          <p className="font-editorial text-2xl text-[#18181b]">
            No matching stories found
          </p>
          <p className="mt-2 text-sm text-[#64625c]">
            Try clearing your search or write a new post to start the feed.
          </p>
          <Link
            href="/write"
            className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#18181b] text-white text-sm font-medium hover:bg-[#9a3412] transition-colors"
          >
            Write a Post
          </Link>
        </div>
      ) : (
        <div className="space-y-10">
          {/* Featured Lead Glimpse */}
          {featuredPost && (
            <Link
              href={`/posts/${featuredPost.id}`}
              className="group block bg-white border border-[#e7e2d8] rounded-3xl p-6 sm:p-8 hover:border-[#9a3412]/50 hover:shadow-md transition-all"
            >
              <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
                <div className="md:col-span-7 space-y-4">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#64625c]">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#ffedd5] text-[#9a3412] font-semibold uppercase tracking-wider">
                      Featured
                    </span>
                    <span>•</span>
                    <span className="font-medium text-[#18181b]">
                      {featuredPost.author}
                    </span>
                    <span>•</span>
                    <span>{formatDate(featuredPost.createdAt)}</span>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {featuredPost.readingTimeMinutes} min read
                    </span>
                  </div>

                  <h2 className="font-editorial text-3xl sm:text-4xl font-medium leading-tight text-[#18181b] group-hover:text-[#9a3412] transition-colors">
                    {featuredPost.title}
                  </h2>

                  {featuredPost.subtitle && (
                    <p className="text-base sm:text-lg text-[#52525b] font-editorial italic">
                      {featuredPost.subtitle}
                    </p>
                  )}

                  <p className="text-sm sm:text-base text-[#52525b] leading-relaxed line-clamp-3">
                    {featuredPost.excerpt}
                  </p>

                  <div className="pt-2 flex items-center justify-between gap-4">
                    <div className="flex flex-wrap gap-1.5">
                      {featuredPost.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2.5 py-0.5 rounded-full bg-[#faf8f4] border border-[#e7e2d8] text-xs text-[#52525b]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>

                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#9a3412] group-hover:translate-x-1 transition-transform shrink-0">
                      Read story <ArrowRight className="w-4 h-4" />
                    </span>
                  </div>
                </div>

                <div className="md:col-span-5 flex justify-center">
                  {(() => {
                    const leadImg = getLeadImage(featuredPost.blocks);
                    if (!leadImg) {
                      return (
                        <div className="w-full aspect-[4/3] rounded-2xl bg-[#faf8f4] border border-dashed border-[#e7e2d8] flex items-center justify-center text-sm text-[#8c887e] font-editorial italic">
                          Text Essay
                        </div>
                      );
                    }
                    return (
                      <div className="w-full max-w-[280px]">
                        <FramedImage
                          src={leadImg.src}
                          alt={leadImg.alt}
                          frame={leadImg.frame}
                          previewMode
                        />
                      </div>
                    );
                  })()}
                </div>
              </div>
            </Link>
          )}

          {/* Grid of Remaining Glimpses */}
          {restPosts.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {restPosts.map((post) => {
                const leadImg = getLeadImage(post.blocks);
                return (
                  <Link
                    key={post.id}
                    href={`/posts/${post.id}`}
                    className="group flex flex-col justify-between bg-white border border-[#e7e2d8] rounded-2xl p-6 hover:border-[#9a3412]/50 hover:shadow-md transition-all"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-[#64625c] mb-4">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[#18181b]">
                            {post.author}
                          </span>
                          <span>•</span>
                          <span>{formatDate(post.createdAt)}</span>
                        </div>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {post.readingTimeMinutes} min
                        </span>
                      </div>

                      {leadImg && (
                        <div className="mb-5 flex justify-center py-2 bg-[#faf8f4]/70 rounded-xl px-4">
                          <div className="w-full max-w-[210px]">
                            <FramedImage
                              src={leadImg.src}
                              alt={leadImg.alt}
                              frame={leadImg.frame}
                              previewMode
                            />
                          </div>
                        </div>
                      )}

                      <h3 className="font-editorial text-2xl font-medium leading-snug text-[#18181b] group-hover:text-[#9a3412] transition-colors">
                        {post.title}
                      </h3>

                      <p className="mt-2.5 text-sm text-[#52525b] leading-relaxed line-clamp-3">
                        {post.excerpt}
                      </p>
                    </div>

                    <div className="mt-6 pt-4 border-t border-[#f0ece3] flex items-center justify-between gap-2">
                      <div className="flex flex-wrap gap-1.5">
                        {post.tags.slice(0, 3).map((tag) => (
                          <span
                            key={tag}
                            className="px-2.5 py-0.5 rounded-full bg-[#faf8f4] border border-[#e7e2d8] text-xs text-[#52525b]"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>

                      <div className="flex items-center gap-3 text-xs text-[#64625c] shrink-0">
                        <span className="inline-flex items-center gap-1">
                          <Heart className="w-3.5 h-3.5" />
                          {post.likes}
                        </span>
                        <span className="inline-flex items-center gap-1 font-semibold text-[#9a3412] group-hover:translate-x-0.5 transition-transform">
                          Read <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
