import crypto from "node:crypto";
import bcrypt from "bcryptjs";

const JWT_SECRET = process.env.JWT_SECRET || "SmartDevLabSuperSecretKeyForJwtSigningAtLeast32BytesLong2026!";

export interface JwtClaims {
  sub: string;
  role: "STUDENT" | "TECHNICIAN";
  exp: number;
}

function b64url(input: Buffer | string): string {
  const buf = typeof input === "string" ? Buffer.from(input, "utf8") : input;
  return buf
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function unb64url(input: string): Buffer {
  const pad = 4 - (input.length % 4 || 4);
  const b64 = input.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat(pad === 4 ? 0 : pad);
  return Buffer.from(b64, "base64");
}

export function signJwt(userId: string, role: "STUDENT" | "TECHNICIAN"): string {
  const exp = Math.floor(Date.now() / 1000) + 86400;
  const header = b64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = b64url(JSON.stringify({ sub: userId, role, exp }));
  const unsigned = `${header}.${payload}`;
  const sig = b64url(crypto.createHmac("sha256", JWT_SECRET).update(unsigned).digest());
  return `${unsigned}.${sig}`;
}

export function verifyJwt(authHeader?: string): JwtClaims | null {
  if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
  const token = authHeader.slice(7).trim();
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const unsigned = `${parts[0]}.${parts[1]}`;
  const expected = crypto.createHmac("sha256", JWT_SECRET).update(unsigned).digest();
  const actual = unb64url(parts[2]);
  if (expected.length !== actual.length || !crypto.timingSafeEqual(new Uint8Array(expected), new Uint8Array(actual))) {
    return null;
  }
  try {
    const claims = JSON.parse(unb64url(parts[1]).toString("utf8")) as JwtClaims;
    if (!claims.sub || !claims.role || claims.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return claims;
  } catch {
    return null;
  }
}

export function hashPassword(plain: string): string {
  return bcrypt.hashSync(plain, 10);
}

export function checkPassword(plain: string, hash: string): boolean {
  return bcrypt.compareSync(plain, hash);
}
