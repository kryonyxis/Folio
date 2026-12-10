import Link from "next/link";
import { Feather, Home } from "lucide-react";
import type { SessionUser } from "@/lib/types";
import { HeaderAuthControls } from "./HeaderAuthControls";

interface SiteHeaderProps {
  user: SessionUser | null;
}

export function SiteHeader({ user }: SiteHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#e7e2d8] bg-[#faf8f4]/90 backdrop-blur-md">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-baseline gap-2.5 group">
          <span className="font-editorial text-2xl font-semibold tracking-tight text-[#18181b] group-hover:text-[#9a3412] transition-colors">
            Folio
          </span>
          <span className="hidden sm:inline text-xs uppercase tracking-[0.18em] text-[#64625c]">
            Visual Journal
          </span>
        </Link>

        <nav className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium text-[#52525b] hover:text-[#18181b] hover:bg-[#efebe2] transition-colors"
          >
            <Home className="w-4 h-4" />
            <span className="hidden sm:inline">Feed</span>
          </Link>
          <Link
            href={user ? "/write" : "/login?next=/write"}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium bg-[#18181b] text-[#faf8f4] hover:bg-[#9a3412] transition-colors shadow-xs"
          >
            <Feather className="w-4 h-4" />
            <span>Write a Post</span>
          </Link>
          <HeaderAuthControls user={user} />
        </nav>
      </div>
    </header>
  );
}
