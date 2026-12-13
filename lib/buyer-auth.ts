import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import jwt from "jsonwebtoken";
import prisma from "@/lib/prisma";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";

// ==========================================
// 1. Secrets & Constants
// ==========================================

const BUYER_JWT_EXPIRES_IN = "30d";
export const BUYER_COOKIE_NAME = "buyer_token";

/**
 * Lazily read the buyer JWT secret.
 * Read inside a function (not at module load) so that Next.js's
 * "Collecting page data" step during `next build` doesn't throw when
 * BUYER_JWT_SECRET isn't present in the BUILD environment.
 */
function getBuyerJwtSecret(): string {
  const secret = process.env.BUYER_JWT_SECRET;
  if (!secret) {
    throw new Error(
      "BUYER_JWT_SECRET is not set. Add it to your environment variables.",
    );
  }
  return secret;
}

// Helper for jose (requires Uint8Array)
const getJoseSecret = () => new TextEncoder().encode(getBuyerJwtSecret());

// ==========================================
// 2. Types
// ==========================================

export interface BuyerTokenPayload {
  buyerId?: string; // Optional because JOSE uses 'sub'
  email?: string | null;
  phone?: string | null;
  full_name?: string;
  typ?: string; // Used to ensure token type
  sub?: string; // Used by jose (Standard JWT Subject)
}

// ==========================================
// 3. Password Hashing
// ==========================================

export const hashPassword = (plain: string) => bcrypt.hash(plain, 12);
export const hashBuyerPassword = hashPassword; // Alias

export const verifyPassword = (plain: string, hash: string) =>
  bcrypt.compare(plain, hash);
export const compareBuyerPassword = verifyPassword; // Alias

// ==========================================
// 4. Token Signing
// ==========================================

/**
 * Sign token using jsonwebtoken (Standard Node.js)
 */
export function signBuyerToken(payload: BuyerTokenPayload): string {
  return jwt.sign({ ...payload, typ: "buyer" }, getBuyerJwtSecret(), {
    expiresIn: BUYER_JWT_EXPIRES_IN,
  });
}

/**
 * Sign token using jose (Edge-compatible).
 * Returns a Promise.
 */
export function signBuyerTokenJose(buyerId: string): Promise<string> {
  return new SignJWT({ typ: "buyer" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(buyerId)
    .setIssuedAt()
    .setExpirationTime(BUYER_JWT_EXPIRES_IN)
    .sign(getJoseSecret());
}

// ==========================================
// 5. Token Verification
// ==========================================

/** Verify token using jsonwebtoken */
export function verifyBuyerToken(token: string): BuyerTokenPayload {
  return jwt.verify(token, getBuyerJwtSecret()) as BuyerTokenPayload;
}

// ==========================================
// 6. Cookie Helpers
// ==========================================

/** Sets the buyer cookie on a NextResponse (used in route handlers). */
export function setBuyerCookieOnResponse(
  response: NextResponse,
  token: string,
): NextResponse {
  response.cookies.set(BUYER_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30, // 30 days
  });
  return response;
}

export function clearBuyerCookieOnResponse(
  response: NextResponse,
): NextResponse {
  response.cookies.set(BUYER_COOKIE_NAME, "", { path: "/", maxAge: 0 });
  return response;
}

// ==========================================
// 7. Session / Request Getters
// ==========================================

/**
 * Read + verify the buyer cookie from next/headers.
 * Use in server components, server actions, or route handlers.
 */
export async function getBuyerSession(): Promise<BuyerTokenPayload | null> {
  const jar = await cookies();
  const token = jar.get(BUYER_COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    return verifyBuyerToken(token);
  } catch {
    return null;
  }
}

/**
 * Read + verify the buyer cookie from an explicit Request object.
 */
export async function getBuyerFromRequest(
  request: Request,
): Promise<BuyerTokenPayload | null> {
  const cookieHeader = request.headers.get("cookie") || "";
  const match = cookieHeader
    .split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${BUYER_COOKIE_NAME}=`));
  const token = match ? decodeURIComponent(match.split("=")[1]) : null;
  if (!token) return null;
  try {
    return verifyBuyerToken(token);
  } catch {
    return null;
  }
}

/**
 * Read + verify token from Authorization Bearer header using standard jsonwebtoken.
 * Returns the full buyer from DB.
 */
export async function getAuthBuyer(request: Request) {
  const header = request.headers.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return null;

  try {
    const payload = verifyBuyerToken(token);
    if (payload.typ !== "buyer") return null;

    // Support both 'buyerId' (from login route) and 'sub' (from jose)
    const buyerId = payload.buyerId || payload.sub;
    if (!buyerId) return null;

    const buyer = await prisma.buyers.findUnique({ where: { id: buyerId } });
    if (!buyer || buyer.is_active === false) return null;
    return buyer;
  } catch (err) {
    return null;
  }
}

// ==========================================
// 8. Database & Serialization Helpers
// ==========================================

/** Load the full buyer row from the DB (for /me routes). */
export async function getFullBuyer(session: BuyerTokenPayload) {
  const id = session.buyerId || session.sub;
  if (!id) return null;

  return prisma.buyers.findUnique({
    where: { id },
    select: {
      id: true,
      full_name: true,
      email: true,
      phone: true,
      is_active: true,
      created_at: true,
    },
  });
}

/** Serialize buyer object for API responses. */
export const serializeBuyer = (b: any) => ({
  id: b.id,
  full_name: b.full_name,
  email: b.email,
  phone: b.phone,
});

// ==========================================
// 9. Error Handling Utilities
// ==========================================

/** Standardized error response. */
export const fail = (status: number, code: string) =>
  Response.json({ error: code, code }, { status });
