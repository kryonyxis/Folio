import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getPostById } from "@/lib/posts";
import { PostEditor } from "@/components/PostEditor";

export const dynamic = "force-dynamic";

interface EditPostPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditPostPage({ params }: EditPostPageProps) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) {
    redirect(`/login?next=/posts/${id}/edit`);
  }

  const post = await getPostById(id);
  if (!post) {
    notFound();
  }

  if (post.authorId && post.authorId !== user.id) {
    redirect(`/posts/${id}`);
  }

  return <PostEditor initialPost={post} defaultAuthor={user.displayName} />;
}
