import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "ws_session";

export type SessionPayload = {
  sub: string;
  role: "customer" | "admin";
  name: string;
  email: string;
};

function getSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET ?? "dev-only-secret-change-me-before-deploy-1234567890";
  return new TextEncoder().encode(secret);
}

export async function signSession(payload: SessionPayload): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecret());
}

export async function verifySession(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    if (typeof payload.sub !== "string" || typeof payload.role !== "string") return null;
    return {
      sub: payload.sub,
      role: payload.role as SessionPayload["role"],
      name: String(payload.name ?? ""),
      email: String(payload.email ?? ""),
    };
  } catch {
    return null;
  }
}
