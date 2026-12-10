import { getAllPosts } from "@/lib/posts";
import { FeedClient } from "@/components/FeedClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const posts = await getAllPosts();
  return <FeedClient posts={posts} />;
}
