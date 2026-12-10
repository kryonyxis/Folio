import { NextResponse } from "next/server";
import {
  authenticateUser,
  createSessionToken,
  getSessionCookieOptions,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      username?: string;
      password?: string;
    };

    if (!body.username || !body.password) {
      return NextResponse.json(
        { error: "Username and password are required." },
        { status: 400 }
      );
    }

    const result = authenticateUser({
      username: body.username,
      password: body.password,
    });

    if (result.error || !result.user) {
      return NextResponse.json(
        { error: result.error ?? "Invalid username or password." },
        { status: 401 }
      );
    }

    const token = await createSessionToken(result.user);
    const response = NextResponse.json({ user: result.user }, { status: 200 });
    response.cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions());
    return response;
  } catch (error) {
    console.error("Login failed:", error);
    return NextResponse.json({ error: "Login failed." }, { status: 500 });
  }
}
