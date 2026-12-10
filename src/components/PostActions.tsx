"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, Edit3, Heart, Share2, Trash2 } from "lucide-react";

interface PostActionsProps {
  postId: string;
  initialLikes: number;
  canEdit?: boolean;
}

export function PostActions({
  postId,
  initialLikes,
  canEdit = false,
}: PostActionsProps) {
  const router = useRouter();
  const [likes, setLikes] = useState(initialLikes);
  const [hasLiked, setHasLiked] = useState(false);
  const [copied, setCopied] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function handleLike() {
    if (hasLiked) return;
    setHasLiked(true);
    setLikes((prev) => prev + 1);
    try {
      await fetch(`/api/posts/${postId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "like" }),
      });
    } catch {
      // ignore transient error
    }
  }

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard unavailable
    }
  }

  async function handleDelete() {
    const confirmed = window.confirm(
      "Delete this post permanently? This cannot be undone."
    );
    if (!confirmed) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/posts/${postId}`, { method: "DELETE" });
      if (res.ok) {
        router.push("/");
        router.refresh();
      } else {
        setDeleting(false);
      }
    } catch {
      setDeleting(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 py-4 border-y border-[#e7e2d8] my-8">
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={handleLike}
          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-sm font-medium border transition-colors cursor-pointer ${
            hasLiked
              ? "bg-[#ffedd5] border-[#9a3412]/30 text-[#9a3412]"
              : "bg-white border-[#e7e2d8] text-[#52525b] hover:border-[#9a3412]/40 hover:text-[#9a3412]"
          }`}
        >
          <Heart className={`w-4 h-4 ${hasLiked ? "fill-current" : ""}`} />
          <span>{likes}</span>
        </button>

        <button
          type="button"
          onClick={handleCopyLink}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-sm font-medium bg-white border border-[#e7e2d8] text-[#52525b] hover:border-[#18181b]/40 hover:text-[#18181b] transition-colors cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="w-4 h-4 text-emerald-700" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Share2 className="w-4 h-4" />
              <span>Share</span>
            </>
          )}
        </button>
      </div>

      {canEdit && (
        <div className="flex items-center gap-2">
          <Link
            href={`/posts/${postId}/edit`}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-sm font-medium bg-white border border-[#e7e2d8] text-[#52525b] hover:border-[#18181b]/40 hover:text-[#18181b] transition-colors"
          >
            <Edit3 className="w-4 h-4" />
            <span>Edit</span>
          </Link>

          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-sm font-medium bg-white border border-[#e7e2d8] text-red-700 hover:bg-red-50 hover:border-red-300 transition-colors disabled:opacity-50 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>{deleting ? "Deleting..." : "Delete"}</span>
          </button>
        </div>
      )}
    </div>
  );
}
