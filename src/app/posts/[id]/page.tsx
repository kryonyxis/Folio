import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Clock } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getAllPosts, getPostById } from "@/lib/posts";
import { FramedImage } from "@/components/FramedImage";
import { PostActions } from "@/components/PostActions";

export const dynamic = "force-dynamic";

interface PostPageProps {
  params: Promise<{ id: string }>;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export default async function PostPage({ params }: PostPageProps) {
  const { id } = await params;
  const [post, user] = await Promise.all([getPostById(id), getCurrentUser()]);

  if (!post) {
    notFound();
  }

  const canEdit = Boolean(user && (!post.authorId || post.authorId === user.id));

  const allPosts = await getAllPosts();
  const morePosts = allPosts.filter((p) => p.id !== post.id).slice(0, 2);

  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64625c] hover:text-[#9a3412] transition-colors mb-8"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Feed</span>
      </Link>

      {/* Post Header */}
      <header className="space-y-4">
        {post.tags.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {post.tags.map((tag) => (
              <span
                key={tag}
                className="px-3 py-1 rounded-full bg-[#ffedd5] text-[#9a3412] text-xs font-semibold tracking-wide"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        <h1 className="font-editorial text-4xl sm:text-5xl font-medium leading-[1.12] tracking-tight text-[#18181b]">
          {post.title}
        </h1>

        {post.subtitle && (
          <p className="font-editorial italic text-xl sm:text-2xl text-[#52525b] leading-snug">
            {post.subtitle}
          </p>
        )}

        <div className="pt-2 flex flex-wrap items-center gap-3 text-sm text-[#64625c]">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-full bg-[#18181b] text-[#faf8f4] inline-flex items-center justify-center font-editorial text-sm">
              {post.author.charAt(0).toUpperCase()}
            </span>
            <span className="font-medium text-[#18181b]">{post.author}</span>
          </div>
          <span>•</span>
          <time dateTime={post.createdAt}>{formatDate(post.createdAt)}</time>
          <span>•</span>
          <span className="inline-flex items-center gap-1">
            <Clock className="w-4 h-4" />
            {post.readingTimeMinutes} min read
          </span>
        </div>
      </header>

      <PostActions
        postId={post.id}
        initialLikes={post.likes}
        canEdit={canEdit}
      />

      {/* Full Post Body */}
      <div className="space-y-6 text-[17px] sm:text-[18px] leading-[1.8] text-[#27272a]">
        {post.blocks.map((block) => {
          switch (block.type) {
            case "paragraph":
              return (
                <p key={block.id} className="whitespace-pre-wrap">
                  {block.text}
                </p>
              );

            case "heading":
              if (block.level === 3) {
                return (
                  <h3
                    key={block.id}
                    className="font-editorial text-2xl font-medium text-[#18181b] pt-4"
                  >
                    {block.text}
                  </h3>
                );
              }
              return (
                <h2
                  key={block.id}
                  className="font-editorial text-3xl font-medium text-[#18181b] pt-6"
                >
                  {block.text}
                </h2>
              );

            case "quote":
              return (
                <blockquote
                  key={block.id}
                  className="my-8 pl-6 border-l-2 border-[#9a3412] py-1"
                >
                  <p className="font-editorial italic text-xl sm:text-2xl text-[#18181b] leading-relaxed">
                    &ldquo;{block.text}&rdquo;
                  </p>
                  {block.attribution && (
                    <footer className="mt-2 text-sm text-[#64625c]">
                      — {block.attribution}
                    </footer>
                  )}
                </blockquote>
              );

            case "divider":
              return (
                <div
                  key={block.id}
                  className="py-6 flex items-center justify-center gap-3 text-[#9a3412]/50"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-current" />
                  <span className="w-1.5 h-1.5 rounded-full bg-current" />
                  <span className="w-1.5 h-1.5 rounded-full bg-current" />
                </div>
              );

            case "image":
              return (
                <FramedImage
                  key={block.id}
                  src={block.src}
                  alt={block.alt}
                  caption={block.caption}
                  frame={block.frame}
                />
              );
          }
        })}
      </div>

      {/* Continue Reading */}
      {morePosts.length > 0 && (
        <section className="mt-16 pt-10 border-t border-[#e7e2d8]">
          <h2 className="font-editorial text-2xl font-medium text-[#18181b] mb-6">
            More from Folio
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {morePosts.map((other) => (
              <Link
                key={other.id}
                href={`/posts/${other.id}`}
                className="group bg-white border border-[#e7e2d8] rounded-2xl p-5 hover:border-[#9a3412]/50 transition-all"
              >
                <p className="text-xs text-[#64625c] mb-1.5">
                  {other.author} • {other.readingTimeMinutes} min read
                </p>
                <h3 className="font-editorial text-xl font-medium text-[#18181b] group-hover:text-[#9a3412] transition-colors">
                  {other.title}
                </h3>
                <p className="mt-2 text-sm text-[#52525b] line-clamp-2">
                  {other.excerpt}
                </p>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#9a3412]">
                  Read story <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
