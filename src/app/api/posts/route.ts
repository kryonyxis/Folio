import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createPost, getAllPosts } from "@/lib/posts";
import type { CreatePostInput } from "@/lib/types";

export async function GET() {
  try {
    const posts = await getAllPosts();
    return NextResponse.json({ posts });
  } catch (error) {
    console.error("Failed to list posts:", error);
    return NextResponse.json({ error: "Failed to load posts" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Please sign in to publish a post." },
        { status: 401 }
      );
    }

    const body = (await request.json()) as Partial<CreatePostInput>;
    if (!body.title || !body.title.trim()) {
      return NextResponse.json({ error: "Title is required" }, { status: 400 });
    }
    if (!Array.isArray(body.blocks) || body.blocks.length === 0) {
      return NextResponse.json(
        { error: "Post must contain at least one content block" },
        { status: 400 }
      );
    }

    const post = await createPost({
      title: body.title,
      subtitle: body.subtitle ?? "",
      excerpt: body.excerpt,
      author: user.displayName,
      authorId: user.id,
      tags: Array.isArray(body.tags) ? body.tags : [],
      blocks: body.blocks,
    });

    return NextResponse.json({ post }, { status: 201 });
  } catch (error) {
    console.error("Failed to create post:", error);
    return NextResponse.json({ error: "Failed to create post" }, { status: 500 });
  }
}
