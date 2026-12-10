import fs from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ensureAppDirectories, getMediaDir } from "@/lib/storage";
import {
  getSupabaseAdmin,
  isSupabaseConfigured,
  MEDIA_BUCKET,
} from "@/lib/supabase";

const MAX_FILE_SIZE = 8 * 1024 * 1024; // 8 MB

const ALLOWED_EXTENSIONS: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/svg+xml": ".svg",
};

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Please sign in to upload images." },
        { status: 401 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No image file provided" }, { status: 400 });
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "Image must be 8 MB or smaller" },
        { status: 400 }
      );
    }

    const ext = ALLOWED_EXTENSIONS[file.type];
    if (!ext) {
      return NextResponse.json(
        { error: "Unsupported image format. Use PNG, JPG, WebP, GIF, or SVG." },
        { status: 400 }
      );
    }

    const filename = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    if (isSupabaseConfigured()) {
      const supabase = getSupabaseAdmin();
      const { error: uploadError } = await supabase.storage
        .from(MEDIA_BUCKET)
        .upload(filename, buffer, {
          contentType: file.type,
          upsert: false,
        });

      if (uploadError) {
        console.error("Supabase upload error:", uploadError);
        return NextResponse.json(
          { error: `Supabase upload failed: ${uploadError.message}` },
          { status: 500 }
        );
      }

      const {
        data: { publicUrl },
      } = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(filename);

      return NextResponse.json({ url: publicUrl }, { status: 201 });
    }

    await ensureAppDirectories();
    await fs.writeFile(path.join(getMediaDir(), filename), buffer);

    return NextResponse.json({ url: `/api/media/${filename}` }, { status: 201 });
  } catch (error) {
    console.error("Failed to upload image:", error);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}
