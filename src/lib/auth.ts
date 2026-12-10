import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { cookies } from "next/headers";
import { ensureAppDirectories, getAppDataDir } from "./storage";
import type { SessionUser } from "./types";

export const SESSION_COOKIE_NAME = "folio_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

function getSecretFile(): string {
  return path.join(getAppDataDir(), "secret.key");
}

async function getSessionSecret(): Promise<string> {
  if (process.env.FOLIO_SESSION_SECRET) {
    return process.env.FOLIO_SESSION_SECRET;
  }
  await ensureAppDirectories();
  const secretPath = getSecretFile();
  try {
    return (await fs.readFile(secretPath, "utf-8")).trim();
  } catch {
    const generated = crypto.randomBytes(32).toString("hex");
    await fs.writeFile(secretPath, generated, { encoding: "utf-8", mode: 0o600 });
    return generated;
  }
}

function safeEqualString(a: string, b: string): boolean {
  const hashA = crypto.createHash("sha256").update(a).digest();
  const hashB = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export function authenticateUser(input: {
  username: string;
  password: string;
}): { user?: SessionUser; error?: string } {
  const expectedPassword = process.env.ADMIN_PASSWORD;
  if (!expectedPassword) {
    return {
      error:
        "ADMIN_PASSWORD is not configured. Add it to .env.local or your host environment variables.",
    };
  }

  const expectedUsername = (process.env.ADMIN_USERNAME || "admin")
    .trim()
    .toLowerCase();
  const displayName = (process.env.ADMIN_DISPLAY_NAME || "Author").trim();
  const providedUsername = input.username.trim().toLowerCase();

  if (
    !safeEqualString(providedUsername, expectedUsername) ||
    !safeEqualString(input.password, expectedPassword)
  ) {
    return { error: "Invalid username or password." };
  }

  return {
    user: {
      id: "admin",
      username: expectedUsername,
      displayName,
    },
  };
}

interface TokenPayload extends SessionUser {
  exp: number;
}

export async function createSessionToken(user: SessionUser): Promise<string> {
  const secret = await getSessionSecret();
  const payload: TokenPayload = {
    ...user,
    exp: Date.now() + SESSION_MAX_AGE_SECONDS * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf-8").toString(
    "base64url"
  );
  const sig = crypto
    .createHmac("sha256", secret)
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export async function verifySessionToken(
  token: string
): Promise<SessionUser | null> {
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return null;

  const secret = await getSessionSecret();
  const expectedSig = crypto
    .createHmac("sha256", secret)
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (
    sigBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expectedBuf)
  ) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf-8")
    ) as TokenPayload;
    if (!payload.id || !payload.exp || payload.exp < Date.now()) {
      return null;
    }
    return {
      id: payload.id,
      username: payload.username,
      displayName: payload.displayName,
    };
  } catch {
    return null;
  }
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export function getSessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
    secure: process.env.NODE_ENV === "production",
  };
}
