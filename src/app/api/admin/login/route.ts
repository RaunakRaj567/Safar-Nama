import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  ADMIN_SESSION_SECONDS,
  createAdminToken,
  verifyAdminCredentials,
} from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const username = String(body?.username ?? "");
    const password = String(body?.password ?? "");

    if (!username || !password) {
      return NextResponse.json(
        { error: "Username and password are required" },
        { status: 400 }
      );
    }

    if (!verifyAdminCredentials(username, password)) {
      return NextResponse.json(
        { error: "Invalid admin credentials" },
        { status: 401 }
      );
    }

    const isHttps =
      req.headers.get("x-forwarded-proto") === "https" ||
      req.nextUrl.protocol === "https:";

    const token = await createAdminToken(username.trim());
    const expiresAt = Date.now() + ADMIN_SESSION_SECONDS * 1000;
    const res = NextResponse.json(
      { ok: true, username: username.trim(), expiresAt },
      { headers: { "Cache-Control": "no-store" } }
    );
    res.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      path: "/",
      maxAge: ADMIN_SESSION_SECONDS,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Invalid login request" }, { status: 400 });
  }
}
