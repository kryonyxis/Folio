import type { Metadata } from "next";
import { Newsreader, Plus_Jakarta_Sans } from "next/font/google";
import { SiteHeader } from "@/components/SiteHeader";
import { getCurrentUser } from "@/lib/auth";
import { getAppDataDir } from "@/lib/storage";
import { isSupabaseConfigured } from "@/lib/supabase";
import "./globals.css";

const newsreader = Newsreader({
  variable: "--font-serif-display",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-sans-body",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Folio — Visual Essays & Framed Stories",
  description:
    "An editorial blog and post sharing space with custom image frames and distraction-free reading.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getCurrentUser();
  const usingSupabase = isSupabaseConfigured();
  return (
    <html
      lang="en"
      className={`${newsreader.variable} ${plusJakarta.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#faf8f4] text-[#18181b]">
        <SiteHeader user={user} />
        <main className="flex-1">{children}</main>
        <footer className="border-t border-[#e7e2d8] py-8 mt-16 text-center text-sm text-[#64625c]">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2">
            <span className="font-editorial italic text-base text-[#18181b]">
              Folio
            </span>
            <span className="text-xs">
              {usingSupabase ? (
                <>Stories, essays, and framed photography.</>
              ) : (
                <>
                  Data directory:{" "}
                  <code className="px-1.5 py-0.5 rounded bg-[#efebe2] text-[#18181b]">
                    {getAppDataDir()}
                  </code>
                </>
              )}
            </span>
          </div>
        </footer>
      </body>
    </html>
  );
}
