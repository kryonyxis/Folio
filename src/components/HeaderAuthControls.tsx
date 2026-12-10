"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LogIn, LogOut } from "lucide-react";
import type { SessionUser } from "@/lib/types";

interface HeaderAuthControlsProps {
  user: SessionUser | null;
}

export function HeaderAuthControls({ user }: HeaderAuthControlsProps) {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  async function handleLogout() {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  if (!user) {
    return (
      <Link
        href="/login"
        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-sm font-medium border border-[#e7e2d8] bg-white text-[#18181b] hover:border-[#9a3412] hover:text-[#9a3412] transition-colors"
      >
        <LogIn className="w-4 h-4" />
        <span>Sign In</span>
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full bg-[#efebe2]/70 text-xs font-medium text-[#18181b]">
        <span className="w-5 h-5 rounded-full bg-[#18181b] text-[#faf8f4] inline-flex items-center justify-center font-editorial text-[11px]">
          {user.displayName.charAt(0).toUpperCase()}
        </span>
        <span>{user.displayName}</span>
      </div>
      <button
        type="button"
        onClick={handleLogout}
        disabled={signingOut}
        title="Sign out"
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border border-[#e7e2d8] bg-white text-[#52525b] hover:text-[#18181b] hover:border-[#18181b]/40 transition-colors cursor-pointer disabled:opacity-50"
      >
        <LogOut className="w-3.5 h-3.5" />
        <span className="hidden md:inline">Sign Out</span>
      </button>
    </div>
  );
}
