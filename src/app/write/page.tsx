import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { PostEditor } from "@/components/PostEditor";

export const dynamic = "force-dynamic";

export default async function WritePostPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/write");
  }
  return <PostEditor defaultAuthor={user.displayName} />;
}
