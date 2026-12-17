import { createHash, timingSafeEqual } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

export const ADMIN_COOKIE_NAME = "safarnama_admin_session";
export const ADMIN_SESSION_SECONDS = 180; // 3 minutes strict session lifetime

function getJwtSecret(): Uint8Array {
  const secret =
    process.env.JWT_SECRET ||
    "dev-only-safarnama-secret-replace-before-deploying-2026";
  return new TextEncoder().encode(secret);
}

function sha256(value: string): Buffer {
  return createHash("sha256").update(value, "utf8").digest();
}

export function verifyAdminCredentials(username: string, password: string): boolean {
  const expectedUser = process.env.ADMIN_USERNAME || "admin";
  const expectedPass = process.env.ADMIN_PASSWORD || "Safarnama@2026";

  const userMatch = timingSafeEqual(sha256(username.trim()), sha256(expectedUser.trim()));
  const passMatch = timingSafeEqual(sha256(password), sha256(expectedPass));
  return userMatch && passMatch;
}

export async function createAdminToken(username: string): Promise<string> {
  return new SignJWT({ sub: username, role: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${ADMIN_SESSION_SECONDS}s`)
    .sign(getJwtSecret());
}

export async function verifyAdminToken(
  token: string
): Promise<{ username: string; expiresAt: number } | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (payload.role !== "admin" || typeof payload.sub !== "string") {
      return null;
    }
    const expiresAt =
      typeof payload.exp === "number"
        ? payload.exp * 1000
        : Date.now() + ADMIN_SESSION_SECONDS * 1000;
    return { username: payload.sub, expiresAt };
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<{
  username: string;
  expiresAt: number;
} | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyAdminToken(token);
}
