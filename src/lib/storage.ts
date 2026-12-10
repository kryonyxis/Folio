import fs from "fs/promises";
import os from "os";
import path from "path";

/**
 * Resolves the OS-standard user application data directory for Folio.
 * Can be overridden with the FOLIO_DATA_DIR environment variable.
 */
export function getAppDataDir(): string {
  if (process.env.FOLIO_DATA_DIR) {
    return path.resolve(process.env.FOLIO_DATA_DIR);
  }

  const home = os.homedir();
  switch (process.platform) {
    case "darwin":
      return path.join(home, "Library", "Application Support", "folio-blog");
    case "win32":
      return path.join(
        process.env.APPDATA || path.join(home, "AppData", "Roaming"),
        "folio-blog"
      );
    default:
      return path.join(
        process.env.XDG_DATA_HOME || path.join(home, ".local", "share"),
        "folio-blog"
      );
  }
}

export function getPostsDir(): string {
  return path.join(getAppDataDir(), "posts");
}

export function getMediaDir(): string {
  return path.join(getAppDataDir(), "media");
}

export async function ensureAppDirectories(): Promise<void> {
  await fs.mkdir(getPostsDir(), { recursive: true });
  await fs.mkdir(getMediaDir(), { recursive: true });
}
