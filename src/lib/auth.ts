import { cookies } from "next/headers";
import { SESSION_COOKIE, signSession, verifySession, type SessionPayload } from "./jwt";

export { SESSION_COOKIE };
export type { SessionPayload };

/** Reads and verifies the session cookie in server components / route handlers. */
export async function getSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifySession(token);
}

export async function getSessionUser(): Promise<SessionPayload | null> {
  return getSession();
}

/** Returns the session or null when the user is not an admin. */
export async function getAdminSession(): Promise<SessionPayload | null> {
  const session = await getSession();
  return session && session.role === "admin" ? session : null;
}

export async function createSession(payload: SessionPayload): Promise<string> {
  return signSession(payload);
}

export const sessionCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 60 * 60 * 24 * 7,
};
