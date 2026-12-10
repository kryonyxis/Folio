import fs from "fs/promises";
import path from "path";
import { ensureAppDirectories, getMediaDir, getPostsDir } from "./storage";
import {
  getSupabaseAdmin,
  isSupabaseConfigured,
  MEDIA_BUCKET,
} from "./supabase";
import type { CreatePostInput, Post, PostBlock } from "./types";

interface PostRow {
  id: string;
  title: string;
  subtitle: string;
  excerpt: string;
  author: string;
  author_id: string | null;
  tags: string[];
  likes: number;
  reading_time_minutes: number;
  blocks: PostBlock[];
  created_at: string;
  updated_at: string;
}

function rowToPost(row: PostRow): Post {
  return {
    id: row.id,
    title: row.title,
    subtitle: row.subtitle ?? "",
    excerpt: row.excerpt ?? "",
    author: row.author,
    authorId: row.author_id ?? undefined,
    tags: Array.isArray(row.tags) ? row.tags : [],
    likes: row.likes ?? 0,
    readingTimeMinutes: row.reading_time_minutes ?? 1,
    blocks: Array.isArray(row.blocks) ? row.blocks : [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function postToRow(post: Post): PostRow {
  return {
    id: post.id,
    title: post.title,
    subtitle: post.subtitle,
    excerpt: post.excerpt,
    author: post.author,
    author_id: post.authorId ?? null,
    tags: post.tags,
    likes: post.likes,
    reading_time_minutes: post.readingTimeMinutes,
    blocks: post.blocks,
    created_at: post.createdAt,
    updated_at: post.updatedAt,
  };
}

function computeReadingTime(blocks: PostBlock[]): number {
  const words = blocks.reduce((acc, block) => {
    if (
      block.type === "paragraph" ||
      block.type === "heading" ||
      block.type === "quote"
    ) {
      return acc + block.text.trim().split(/\s+/).filter(Boolean).length;
    }
    if (block.type === "image" && block.caption) {
      return acc + block.caption.trim().split(/\s+/).filter(Boolean).length;
    }
    return acc;
  }, 0);
  return Math.max(1, Math.ceil(words / 180));
}

function deriveExcerpt(blocks: PostBlock[], provided?: string): string {
  if (provided && provided.trim().length > 0) {
    return provided.trim();
  }
  const firstParagraph = blocks.find(
    (b): b is Extract<PostBlock, { type: "paragraph" }> =>
      b.type === "paragraph" && b.text.trim().length > 0
  );
  if (!firstParagraph) return "A visual story shared on Folio.";
  const text = firstParagraph.text.trim();
  return text.length > 180 ? `${text.slice(0, 177).trimEnd()}...` : text;
}

function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${base || "post"}-${suffix}`;
}

function getSafePostDir(id: string): string | null {
  const safeId = path.basename(id);
  if (!safeId || safeId !== id || safeId.includes("..")) {
    return null;
  }
  return path.join(getPostsDir(), safeId);
}

function getPostFilePath(id: string): string | null {
  const dir = getSafePostDir(id);
  return dir ? path.join(dir, "post.json") : null;
}

async function writeLocalPostFile(post: Post): Promise<void> {
  await ensureAppDirectories();
  const dir = getSafePostDir(post.id);
  if (!dir) throw new Error("Invalid post id");
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(
    path.join(dir, "post.json"),
    JSON.stringify(post, null, 2),
    "utf-8"
  );
}

export async function getAllPosts(): Promise<Post[]> {
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("posts")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      throw new Error(`Supabase getAllPosts failed: ${error.message}`);
    }
    return ((data ?? []) as PostRow[]).map(rowToPost);
  }

  await ensureAppDirectories();
  const postsDir = getPostsDir();
  const entries = await fs.readdir(postsDir, { withFileTypes: true });
  const posts: Post[] = [];

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const filePath = path.join(postsDir, entry.name, "post.json");
    try {
      const raw = await fs.readFile(filePath, "utf-8");
      posts.push(JSON.parse(raw) as Post);
    } catch {
      // Ignore incomplete or non-post folders
    }
  }

  return posts.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function getPostById(id: string): Promise<Post | null> {
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("posts")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      throw new Error(`Supabase getPostById failed: ${error.message}`);
    }
    return data ? rowToPost(data as PostRow) : null;
  }

  await ensureAppDirectories();
  const filePath = getPostFilePath(id);
  if (!filePath) return null;
  try {
    const raw = await fs.readFile(filePath, "utf-8");
    return JSON.parse(raw) as Post;
  } catch {
    return null;
  }
}

export async function createPost(input: CreatePostInput): Promise<Post> {
  const now = new Date().toISOString();
  const newPost: Post = {
    id: slugify(input.title),
    title: input.title.trim(),
    subtitle: input.subtitle?.trim() ?? "",
    excerpt: deriveExcerpt(input.blocks, input.excerpt),
    author: input.author.trim() || "Anonymous",
    authorId: input.authorId,
    tags: input.tags.map((t) => t.trim()).filter(Boolean),
    createdAt: now,
    updatedAt: now,
    readingTimeMinutes: computeReadingTime(input.blocks),
    likes: 0,
    blocks: input.blocks,
  };

  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("posts")
      .insert(postToRow(newPost))
      .select("*")
      .single();

    if (error) {
      throw new Error(`Supabase createPost failed: ${error.message}`);
    }
    return rowToPost(data as PostRow);
  }

  await writeLocalPostFile(newPost);
  return newPost;
}

export async function updatePost(
  id: string,
  input: Partial<CreatePostInput>
): Promise<Post | null> {
  const existing = await getPostById(id);
  if (!existing) return null;

  const nextBlocks = input.blocks ?? existing.blocks;
  const updated: Post = {
    ...existing,
    title: input.title !== undefined ? input.title.trim() : existing.title,
    subtitle:
      input.subtitle !== undefined ? input.subtitle.trim() : existing.subtitle,
    excerpt:
      input.excerpt !== undefined
        ? deriveExcerpt(nextBlocks, input.excerpt)
        : deriveExcerpt(nextBlocks),
    author:
      input.author !== undefined
        ? input.author.trim() || "Anonymous"
        : existing.author,
    tags:
      input.tags !== undefined
        ? input.tags.map((t) => t.trim()).filter(Boolean)
        : existing.tags,
    blocks: nextBlocks,
    readingTimeMinutes: computeReadingTime(nextBlocks),
    updatedAt: new Date().toISOString(),
  };

  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("posts")
      .update(postToRow(updated))
      .eq("id", id)
      .select("*")
      .single();

    if (error) {
      throw new Error(`Supabase updatePost failed: ${error.message}`);
    }
    return rowToPost(data as PostRow);
  }

  await writeLocalPostFile(updated);
  return updated;
}

function extractSupabaseMediaPath(url: string): string | null {
  const marker = `/storage/v1/object/public/${MEDIA_BUCKET}/`;
  const idx = url.indexOf(marker);
  if (idx === -1) return null;
  const filePath = url.slice(idx + marker.length).split("?")[0];
  return filePath ? decodeURIComponent(filePath) : null;
}

export async function deletePost(id: string): Promise<boolean> {
  const post = await getPostById(id);
  if (!post) return false;

  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdmin();
    const { error } = await supabase.from("posts").delete().eq("id", id);
    if (error) {
      throw new Error(`Supabase deletePost failed: ${error.message}`);
    }

    const candidatePaths = post.blocks
      .filter((b): b is Extract<PostBlock, { type: "image" }> => b.type === "image")
      .map((b) => extractSupabaseMediaPath(b.src))
      .filter((p): p is string => Boolean(p));

    if (candidatePaths.length > 0) {
      const remaining = await getAllPosts();
      const stillUsed = new Set(
        remaining.flatMap((p) =>
          p.blocks
            .filter(
              (b): b is Extract<PostBlock, { type: "image" }> => b.type === "image"
            )
            .map((b) => extractSupabaseMediaPath(b.src))
            .filter((m): m is string => Boolean(m))
        )
      );
      const toDelete = candidatePaths.filter((p) => !stillUsed.has(p));
      if (toDelete.length > 0) {
        await supabase.storage.from(MEDIA_BUCKET).remove(toDelete);
      }
    }

    return true;
  }

  const dir = getSafePostDir(id);
  if (!dir) return false;
  await fs.rm(dir, { recursive: true, force: true });

  const mediaPrefix = "/api/media/";
  const candidateFiles = post.blocks
    .filter(
      (b): b is Extract<PostBlock, { type: "image" }> =>
        b.type === "image" && b.src.startsWith(mediaPrefix)
    )
    .map((b) => path.basename(b.src.slice(mediaPrefix.length)));

  if (candidateFiles.length > 0) {
    const remaining = await getAllPosts();
    const stillUsed = new Set(
      remaining.flatMap((p) =>
        p.blocks
          .filter(
            (b): b is Extract<PostBlock, { type: "image" }> =>
              b.type === "image" && b.src.startsWith(mediaPrefix)
          )
          .map((b) => path.basename(b.src.slice(mediaPrefix.length)))
      )
    );

    const mediaDir = getMediaDir();
    for (const file of candidateFiles) {
      if (!stillUsed.has(file)) {
        await fs.rm(path.join(mediaDir, file), { force: true }).catch(() => {});
      }
    }
  }

  return true;
}

export async function incrementPostLikes(id: string): Promise<Post | null> {
  const existing = await getPostById(id);
  if (!existing) return null;

  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("posts")
      .update({ likes: existing.likes + 1 })
      .eq("id", id)
      .select("*")
      .single();

    if (error) {
      throw new Error(`Supabase incrementPostLikes failed: ${error.message}`);
    }
    return rowToPost(data as PostRow);
  }

  const updated: Post = { ...existing, likes: existing.likes + 1 };
  await writeLocalPostFile(updated);
  return updated;
}
