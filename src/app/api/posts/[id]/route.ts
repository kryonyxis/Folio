import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  deletePost,
  getPostById,
  incrementPostLikes,
  updatePost,
} from "@/lib/posts";
import type { CreatePostInput } from "@/lib/types";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  const post = await getPostById(id);
  if (!post) {
    return NextResponse.json({ error: "Post not found" }, { status: 404 });
  }
  return NextResponse.json({ post });
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const body = (await request.json()) as Partial<CreatePostInput> & {
      action?: "like";
    };

    if (body.action === "like") {
      const liked = await incrementPostLikes(id);
      if (!liked) {
        return NextResponse.json({ error: "Post not found" }, { status: 404 });
      }
      return NextResponse.json({ post: liked });
    }

    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Please sign in to edit this post." },
        { status: 401 }
      );
    }

    const existing = await getPostById(id);
    if (!existing) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }
    if (existing.authorId && existing.authorId !== user.id) {
      return NextResponse.json(
        { error: "You can only edit your own posts." },
        { status: 403 }
      );
    }

    const updated = await updatePost(id, {
      ...body,
      author: user.displayName,
    });
    return NextResponse.json({ post: updated });
  } catch (error) {
    console.error("Failed to update post:", error);
    return NextResponse.json({ error: "Failed to update post" }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to delete this post." },
      { status: 401 }
    );
  }

  const { id } = await context.params;
  const existing = await getPostById(id);
  if (!existing) {
    return NextResponse.json({ error: "Post not found" }, { status: 404 });
  }
  if (existing.authorId && existing.authorId !== user.id) {
    return NextResponse.json(
      { error: "You can only delete your own posts." },
      { status: 403 }
    );
  }

  await deletePost(id);
  return NextResponse.json({ deleted: true });
}
