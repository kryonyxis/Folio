"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Eye,
  Heading2,
  Image as ImageIcon,
  Minus,
  PenLine,
  Quote,
  Send,
  Trash2,
  Type,
  Upload,
} from "lucide-react";
import {
  FRAME_ALIGNS,
  FRAME_BORDERS,
  FRAME_SHAPES,
  FRAME_SIZES,
} from "@/lib/frames";
import type { FrameShape, Post, PostBlock } from "@/lib/types";
import { FramedImage } from "./FramedImage";

interface PostEditorProps {
  initialPost?: Post;
  defaultAuthor?: string;
}

const SAMPLE_IMAGES = [
  { label: "Terracotta Arch", url: "/samples/terracotta-arch.svg" },
  { label: "Golden Hills", url: "/samples/golden-hills.svg" },
  { label: "Nordic Sea", url: "/samples/nordic-sea.svg" },
  { label: "Botanical Study", url: "/samples/botanical-study.svg" },
];

function makeId() {
  return Math.random().toString(36).slice(2, 10);
}

function ShapeIcon({ shape }: { shape: FrameShape }) {
  switch (shape) {
    case "rectangle":
      return <span className="w-6 h-4 border-2 border-current rounded-xs inline-block" />;
    case "rounded":
      return <span className="w-6 h-4 border-2 border-current rounded-lg inline-block" />;
    case "circle":
      return <span className="w-5 h-5 border-2 border-current rounded-full inline-block" />;
    case "oval":
      return <span className="w-4 h-5 border-2 border-current rounded-[50%] inline-block" />;
    case "arch":
      return (
        <span className="w-4 h-5 border-2 border-current rounded-t-full rounded-b-xs inline-block" />
      );
    case "hexagon":
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2">
          <polygon points="12,2 21,7 21,17 12,22 3,17 3,7" />
        </svg>
      );
    case "diamond":
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2">
          <polygon points="12,2 22,12 12,22 2,12" />
        </svg>
      );
    case "polaroid":
      return (
        <span className="w-5 h-5 border-2 border-b-[6px] border-current rounded-xs inline-block" />
      );
  }
}

export function PostEditor({ initialPost, defaultAuthor }: PostEditorProps) {
  const router = useRouter();
  const isEditing = Boolean(initialPost);

  const [title, setTitle] = useState(initialPost?.title ?? "");
  const [subtitle, setSubtitle] = useState(initialPost?.subtitle ?? "");
  const [author, setAuthor] = useState(
    initialPost?.author ?? defaultAuthor ?? ""
  );
  const [tagsInput, setTagsInput] = useState(
    initialPost?.tags.join(", ") ?? ""
  );
  const [excerpt, setExcerpt] = useState(initialPost?.excerpt ?? "");
  const [blocks, setBlocks] = useState<PostBlock[]>(
    initialPost?.blocks ?? [
      { id: makeId(), type: "paragraph", text: "" },
    ]
  );

  const [previewMode, setPreviewMode] = useState(false);
  const [uploadingBlockId, setUploadingBlockId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function addBlock(type: PostBlock["type"]) {
    const id = makeId();
    let newBlock: PostBlock;
    switch (type) {
      case "paragraph":
        newBlock = { id, type: "paragraph", text: "" };
        break;
      case "heading":
        newBlock = { id, type: "heading", level: 2, text: "" };
        break;
      case "quote":
        newBlock = { id, type: "quote", text: "", attribution: "" };
        break;
      case "divider":
        newBlock = { id, type: "divider" };
        break;
      case "image":
        newBlock = {
          id,
          type: "image",
          src: "/samples/terracotta-arch.svg",
          alt: "",
          caption: "",
          frame: {
            shape: "arch",
            size: "medium",
            align: "center",
            border: "mat",
          },
        };
        break;
    }
    setBlocks((prev) => [...prev, newBlock]);
  }

  function updateBlock(id: string, updater: (block: PostBlock) => PostBlock) {
    setBlocks((prev) => prev.map((b) => (b.id === id ? updater(b) : b)));
  }

  function moveBlock(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= blocks.length) return;
    setBlocks((prev) => {
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  }

  function removeBlock(id: string) {
    setBlocks((prev) => (prev.length > 1 ? prev.filter((b) => b.id !== id) : prev));
  }

  async function handleImageUpload(blockId: string, file: File) {
    setUploadingBlockId(blockId);
    setError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setError(data.error ?? "Image upload failed");
        return;
      }
      updateBlock(blockId, (b) =>
        b.type === "image" ? { ...b, src: data.url! } : b
      );
    } catch {
      setError("Failed to upload image. Please try again.");
    } finally {
      setUploadingBlockId(null);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError("Please add a title for your post.");
      return;
    }

    const cleanedBlocks = blocks.filter((b) => {
      if (b.type === "paragraph" || b.type === "heading" || b.type === "quote") {
        return b.text.trim().length > 0;
      }
      if (b.type === "image") {
        return b.src.trim().length > 0;
      }
      return true;
    });

    if (cleanedBlocks.length === 0) {
      setError("Add at least one paragraph or framed image to your post.");
      return;
    }

    setSubmitting(true);
    try {
      const tags = tagsInput
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      const endpoint = isEditing ? `/api/posts/${initialPost!.id}` : "/api/posts";
      const method = isEditing ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          subtitle,
          author: author || "Anonymous",
          tags,
          excerpt: excerpt || undefined,
          blocks: cleanedBlocks,
        }),
      });

      const data = (await res.json()) as { post?: Post; error?: string };
      if (!res.ok || !data.post) {
        setError(data.error ?? "Failed to save post");
        setSubmitting(false);
        return;
      }

      router.push(`/posts/${data.post.id}`);
      router.refresh();
    } catch {
      setError("Network error while saving post.");
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8 pb-5 border-b border-[#e7e2d8]">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#9a3412] font-semibold">
            {isEditing ? "Edit Story" : "New Story"}
          </p>
          <h1 className="font-editorial text-3xl font-medium text-[#18181b]">
            {isEditing ? "Refine your post" : "Compose & frame your story"}
          </h1>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setPreviewMode((p) => !p)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium bg-white border border-[#e7e2d8] text-[#18181b] hover:border-[#18181b]/40 transition-colors cursor-pointer"
          >
            {previewMode ? (
              <>
                <PenLine className="w-4 h-4" />
                <span>Back to Editor</span>
              </>
            ) : (
              <>
                <Eye className="w-4 h-4" />
                <span>Preview Post</span>
              </>
            )}
          </button>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-sm font-medium bg-[#18181b] text-[#faf8f4] hover:bg-[#9a3412] transition-colors disabled:opacity-50 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>
              {submitting
                ? "Publishing..."
                : isEditing
                  ? "Save Changes"
                  : "Publish Post"}
            </span>
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
          {error}
        </div>
      )}

      {previewMode ? (
        <div className="bg-white border border-[#e7e2d8] rounded-3xl p-6 sm:p-10 max-w-3xl mx-auto">
          <h2 className="font-editorial text-4xl font-medium text-[#18181b]">
            {title || "Untitled Story"}
          </h2>
          {subtitle && (
            <p className="mt-2 font-editorial italic text-xl text-[#52525b]">
              {subtitle}
            </p>
          )}
          <p className="mt-3 text-sm text-[#64625c]">
            By {author || "Anonymous"}
          </p>
          <hr className="my-6 border-[#e7e2d8]" />
          <div className="space-y-5 text-[17px] leading-[1.8] text-[#27272a]">
            {blocks.map((block) => {
              if (block.type === "paragraph") {
                return (
                  <p key={block.id} className="whitespace-pre-wrap">
                    {block.text}
                  </p>
                );
              }
              if (block.type === "heading") {
                return (
                  <h3
                    key={block.id}
                    className="font-editorial text-2xl sm:text-3xl font-medium text-[#18181b] pt-4"
                  >
                    {block.text}
                  </h3>
                );
              }
              if (block.type === "quote") {
                return (
                  <blockquote
                    key={block.id}
                    className="pl-5 border-l-2 border-[#9a3412] font-editorial italic text-xl text-[#18181b]"
                  >
                    &ldquo;{block.text}&rdquo;
                    {block.attribution && (
                      <footer className="mt-1 text-sm not-italic text-[#64625c]">
                        — {block.attribution}
                      </footer>
                    )}
                  </blockquote>
                );
              }
              if (block.type === "divider") {
                return <hr key={block.id} className="border-[#e7e2d8] my-6" />;
              }
              return (
                <FramedImage
                  key={block.id}
                  src={block.src}
                  alt={block.alt}
                  caption={block.caption}
                  frame={block.frame}
                />
              );
            })}
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Metadata Card */}
          <div className="bg-white border border-[#e7e2d8] rounded-2xl p-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#64625c] mb-1.5">
                Title *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Give your story a memorable title..."
                className="w-full font-editorial text-2xl sm:text-3xl text-[#18181b] placeholder:text-[#a19d94] bg-transparent border-b border-[#e7e2d8] pb-2 focus:outline-none focus:border-[#9a3412]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#64625c] mb-1.5">
                Subtitle
              </label>
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="A brief subtitle or deck (optional)"
                className="w-full font-editorial italic text-lg text-[#52525b] placeholder:text-[#a19d94] bg-transparent border-b border-[#e7e2d8] pb-2 focus:outline-none focus:border-[#9a3412]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#64625c] mb-1.5">
                  Author
                </label>
                <input
                  type="text"
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  placeholder="Your name"
                  className="w-full px-3.5 py-2 rounded-xl bg-[#faf8f4] border border-[#e7e2d8] text-sm focus:outline-none focus:border-[#9a3412]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#64625c] mb-1.5">
                  Tags (comma-separated)
                </label>
                <input
                  type="text"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  placeholder="Design, Photography, Travel"
                  className="w-full px-3.5 py-2 rounded-xl bg-[#faf8f4] border border-[#e7e2d8] text-sm focus:outline-none focus:border-[#9a3412]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#64625c] mb-1.5">
                Home Feed Glimpse / Excerpt (optional)
              </label>
              <textarea
                rows={2}
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                placeholder="Short summary shown on the home feed (auto-generated from your first paragraph if left blank)"
                className="w-full px-3.5 py-2 rounded-xl bg-[#faf8f4] border border-[#e7e2d8] text-sm focus:outline-none focus:border-[#9a3412]"
              />
            </div>
          </div>

          {/* Story Blocks */}
          <div className="space-y-4">
            {blocks.map((block, index) => (
              <div
                key={block.id}
                className="bg-white border border-[#e7e2d8] rounded-2xl p-5 transition-colors hover:border-[#d4cec2]"
              >
                <div className="flex items-center justify-between gap-2 mb-3 pb-2.5 border-b border-[#f0ece3]">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#9a3412]">
                    {block.type === "image"
                      ? "Framed Image"
                      : block.type === "heading"
                        ? "Section Heading"
                        : block.type}
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => moveBlock(index, -1)}
                      disabled={index === 0}
                      title="Move up"
                      className="p-1.5 rounded-lg text-[#64625c] hover:bg-[#faf8f4] disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveBlock(index, 1)}
                      disabled={index === blocks.length - 1}
                      title="Move down"
                      className="p-1.5 rounded-lg text-[#64625c] hover:bg-[#faf8f4] disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeBlock(block.id)}
                      disabled={blocks.length === 1}
                      title="Remove block"
                      className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 disabled:opacity-30 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {block.type === "paragraph" && (
                  <textarea
                    rows={4}
                    value={block.text}
                    onChange={(e) =>
                      updateBlock(block.id, (b) =>
                        b.type === "paragraph" ? { ...b, text: e.target.value } : b
                      )
                    }
                    placeholder="Write your paragraph..."
                    className="w-full text-base leading-relaxed text-[#18181b] placeholder:text-[#a19d94] bg-transparent focus:outline-none resize-y"
                  />
                )}

                {block.type === "heading" && (
                  <div className="flex flex-col sm:flex-row gap-3">
                    <select
                      value={block.level}
                      onChange={(e) =>
                        updateBlock(block.id, (b) =>
                          b.type === "heading"
                            ? { ...b, level: Number(e.target.value) as 2 | 3 }
                            : b
                        )
                      }
                      className="px-3 py-2 rounded-xl bg-[#faf8f4] border border-[#e7e2d8] text-xs font-semibold text-[#52525b]"
                    >
                      <option value={2}>H2 Large</option>
                      <option value={3}>H3 Medium</option>
                    </select>
                    <input
                      type="text"
                      value={block.text}
                      onChange={(e) =>
                        updateBlock(block.id, (b) =>
                          b.type === "heading" ? { ...b, text: e.target.value } : b
                        )
                      }
                      placeholder="Section heading..."
                      className="flex-1 font-editorial text-2xl text-[#18181b] placeholder:text-[#a19d94] bg-transparent focus:outline-none"
                    />
                  </div>
                )}

                {block.type === "quote" && (
                  <div className="space-y-3 pl-4 border-l-2 border-[#9a3412]">
                    <textarea
                      rows={2}
                      value={block.text}
                      onChange={(e) =>
                        updateBlock(block.id, (b) =>
                          b.type === "quote" ? { ...b, text: e.target.value } : b
                        )
                      }
                      placeholder="Enter a pull quote..."
                      className="w-full font-editorial italic text-xl text-[#18181b] placeholder:text-[#a19d94] bg-transparent focus:outline-none"
                    />
                    <input
                      type="text"
                      value={block.attribution ?? ""}
                      onChange={(e) =>
                        updateBlock(block.id, (b) =>
                          b.type === "quote"
                            ? { ...b, attribution: e.target.value }
                            : b
                        )
                      }
                      placeholder="Attribution (optional)"
                      className="w-full text-sm text-[#64625c] placeholder:text-[#a19d94] bg-transparent focus:outline-none"
                    />
                  </div>
                )}

                {block.type === "divider" && (
                  <div className="py-3 flex items-center justify-center gap-3 text-[#9a3412]/50">
                    <span className="w-1.5 h-1.5 rounded-full bg-current" />
                    <span className="w-1.5 h-1.5 rounded-full bg-current" />
                    <span className="w-1.5 h-1.5 rounded-full bg-current" />
                  </div>
                )}

                {block.type === "image" && (
                  <div className="space-y-5">
                    {/* Image Source Controls */}
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                      <div className="md:col-span-7 space-y-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#18181b] text-white text-xs font-medium hover:bg-[#9a3412] transition-colors cursor-pointer">
                            <Upload className="w-3.5 h-3.5" />
                            <span>
                              {uploadingBlockId === block.id
                                ? "Uploading..."
                                : "Upload Image"}
                            </span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) handleImageUpload(block.id, file);
                              }}
                            />
                          </label>

                          <span className="text-xs text-[#64625c]">or sample:</span>
                          {SAMPLE_IMAGES.map((sample) => (
                            <button
                              key={sample.url}
                              type="button"
                              onClick={() =>
                                updateBlock(block.id, (b) =>
                                  b.type === "image"
                                    ? { ...b, src: sample.url, alt: sample.label }
                                    : b
                                )
                              }
                              className={`px-2.5 py-1 rounded-lg text-xs border transition-colors cursor-pointer ${
                                block.src === sample.url
                                  ? "bg-[#ffedd5] border-[#9a3412]/40 text-[#9a3412] font-medium"
                                  : "bg-[#faf8f4] border-[#e7e2d8] text-[#52525b] hover:border-[#18181b]/30"
                              }`}
                            >
                              {sample.label}
                            </button>
                          ))}
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-[#64625c] mb-1">
                            Image URL
                          </label>
                          <input
                            type="text"
                            value={block.src}
                            onChange={(e) =>
                              updateBlock(block.id, (b) =>
                                b.type === "image" ? { ...b, src: e.target.value } : b
                              )
                            }
                            placeholder="https://... or /uploads/..."
                            className="w-full px-3 py-2 rounded-xl bg-[#faf8f4] border border-[#e7e2d8] text-xs text-[#18181b] focus:outline-none focus:border-[#9a3412]"
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-medium text-[#64625c] mb-1">
                              Caption
                            </label>
                            <input
                              type="text"
                              value={block.caption ?? ""}
                              onChange={(e) =>
                                updateBlock(block.id, (b) =>
                                  b.type === "image"
                                    ? { ...b, caption: e.target.value }
                                    : b
                                )
                              }
                              placeholder="Optional caption"
                              className="w-full px-3 py-2 rounded-xl bg-[#faf8f4] border border-[#e7e2d8] text-xs focus:outline-none focus:border-[#9a3412]"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-[#64625c] mb-1">
                              Alt Text
                            </label>
                            <input
                              type="text"
                              value={block.alt}
                              onChange={(e) =>
                                updateBlock(block.id, (b) =>
                                  b.type === "image" ? { ...b, alt: e.target.value } : b
                                )
                              }
                              placeholder="Describe the image"
                              className="w-full px-3 py-2 rounded-xl bg-[#faf8f4] border border-[#e7e2d8] text-xs focus:outline-none focus:border-[#9a3412]"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Live Framed Preview */}
                      <div className="md:col-span-5 bg-[#faf8f4] border border-[#e7e2d8] rounded-xl p-4 flex flex-col items-center justify-center min-h-[190px]">
                        {block.src ? (
                          <div className="w-full max-w-[200px]">
                            <FramedImage
                              src={block.src}
                              alt={block.alt}
                              frame={block.frame}
                              previewMode
                            />
                          </div>
                        ) : (
                          <span className="text-xs text-[#8c887e]">
                            Upload or paste an image URL to preview
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Frame Shape Picker */}
                    <div className="pt-3 border-t border-[#f0ece3]">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#64625c] mb-2.5">
                        Frame Shape
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {FRAME_SHAPES.map((shapeMeta) => {
                          const active = block.frame.shape === shapeMeta.id;
                          return (
                            <button
                              key={shapeMeta.id}
                              type="button"
                              onClick={() =>
                                updateBlock(block.id, (b) =>
                                  b.type === "image"
                                    ? {
                                        ...b,
                                        frame: { ...b.frame, shape: shapeMeta.id },
                                      }
                                    : b
                                )
                              }
                              className={`flex items-center gap-2.5 px-3 py-2 rounded-xl border text-left transition-all cursor-pointer ${
                                active
                                  ? "bg-[#ffedd5]/70 border-[#9a3412] text-[#9a3412]"
                                  : "bg-[#faf8f4] border-[#e7e2d8] text-[#52525b] hover:border-[#18181b]/30"
                              }`}
                            >
                              <ShapeIcon shape={shapeMeta.id} />
                              <div>
                                <div className="text-xs font-semibold">
                                  {shapeMeta.label}
                                </div>
                                <div className="text-[10px] opacity-75 leading-tight">
                                  {shapeMeta.description}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Frame Size, Alignment & Border */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                      <div>
                        <span className="block text-xs font-medium text-[#64625c] mb-1.5">
                          Size
                        </span>
                        <div className="flex rounded-xl bg-[#faf8f4] p-1 border border-[#e7e2d8]">
                          {FRAME_SIZES.map((s) => (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() =>
                                updateBlock(block.id, (b) =>
                                  b.type === "image"
                                    ? { ...b, frame: { ...b.frame, size: s.id } }
                                    : b
                                )
                              }
                              className={`flex-1 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                                block.frame.size === s.id
                                  ? "bg-white text-[#18181b] shadow-xs"
                                  : "text-[#64625c]"
                              }`}
                            >
                              {s.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <span className="block text-xs font-medium text-[#64625c] mb-1.5">
                          Alignment
                        </span>
                        <div className="flex rounded-xl bg-[#faf8f4] p-1 border border-[#e7e2d8]">
                          {FRAME_ALIGNS.map((a) => (
                            <button
                              key={a.id}
                              type="button"
                              onClick={() =>
                                updateBlock(block.id, (b) =>
                                  b.type === "image"
                                    ? { ...b, frame: { ...b.frame, align: a.id } }
                                    : b
                                )
                              }
                              className={`flex-1 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                                block.frame.align === a.id
                                  ? "bg-white text-[#18181b] shadow-xs"
                                  : "text-[#64625c]"
                              }`}
                            >
                              {a.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <span className="block text-xs font-medium text-[#64625c] mb-1.5">
                          Frame Border
                        </span>
                        <div className="flex rounded-xl bg-[#faf8f4] p-1 border border-[#e7e2d8]">
                          {FRAME_BORDERS.map((bd) => (
                            <button
                              key={bd.id}
                              type="button"
                              onClick={() =>
                                updateBlock(block.id, (b) =>
                                  b.type === "image"
                                    ? {
                                        ...b,
                                        frame: { ...b.frame, border: bd.id },
                                      }
                                    : b
                                )
                              }
                              className={`flex-1 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                                block.frame.border === bd.id
                                  ? "bg-white text-[#18181b] shadow-xs"
                                  : "text-[#64625c]"
                              }`}
                            >
                              {bd.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Add Block Bar */}
          <div className="bg-white border border-dashed border-[#d4cec2] rounded-2xl p-4 flex flex-wrap items-center justify-center gap-2.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#64625c] mr-2">
              Add Block:
            </span>
            <button
              type="button"
              onClick={() => addBlock("paragraph")}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium bg-[#faf8f4] border border-[#e7e2d8] text-[#18181b] hover:border-[#9a3412] hover:text-[#9a3412] transition-colors cursor-pointer"
            >
              <Type className="w-3.5 h-3.5" />
              Paragraph
            </button>
            <button
              type="button"
              onClick={() => addBlock("image")}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium bg-[#ffedd5] border border-[#9a3412]/30 text-[#9a3412] hover:bg-[#fed7aa] transition-colors cursor-pointer"
            >
              <ImageIcon className="w-3.5 h-3.5" />
              Framed Image
            </button>
            <button
              type="button"
              onClick={() => addBlock("heading")}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium bg-[#faf8f4] border border-[#e7e2d8] text-[#18181b] hover:border-[#9a3412] hover:text-[#9a3412] transition-colors cursor-pointer"
            >
              <Heading2 className="w-3.5 h-3.5" />
              Heading
            </button>
            <button
              type="button"
              onClick={() => addBlock("quote")}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium bg-[#faf8f4] border border-[#e7e2d8] text-[#18181b] hover:border-[#9a3412] hover:text-[#9a3412] transition-colors cursor-pointer"
            >
              <Quote className="w-3.5 h-3.5" />
              Quote
            </button>
            <button
              type="button"
              onClick={() => addBlock("divider")}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium bg-[#faf8f4] border border-[#e7e2d8] text-[#18181b] hover:border-[#9a3412] hover:text-[#9a3412] transition-colors cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
              Divider
            </button>
          </div>
        </div>
      )}
    </form>
  );
}
