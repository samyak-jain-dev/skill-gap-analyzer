import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { NextRequest } from "next/server";

export const SESSION_COOKIE_NAME = "skillbridge_session";
export const KNOWN_ACCOUNTS_COOKIE_NAME = "skillbridge_accounts";

function getJwtSecret(): Uint8Array {
  const raw =
    process.env.JWT_SECRET || "skillbridge-ai-dev-jwt-signing-key-9f8e7d6c5b4a3210-secure";
  return new TextEncoder().encode(raw);
}

export interface SessionPayload {
  userId: string;
  email: string;
  fullName: string;
  role: string;
  careerStage?: string;
  targetRoleSlug?: string;
}

export interface KnownAccountRecord {
  id: string;
  email: string;
  passwordHash: string;
  fullName: string;
  role: string;
  careerStage?: string;
  targetRoleSlug?: string;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getJwtSecret());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (!payload.userId || !payload.email) return null;
    return {
      userId: String(payload.userId),
      email: String(payload.email),
      fullName: String(payload.fullName || ""),
      role: String(payload.role || "USER"),
      careerStage: payload.careerStage ? String(payload.careerStage) : undefined,
      targetRoleSlug: payload.targetRoleSlug ? String(payload.targetRoleSlug) : undefined,
    };
  } catch {
    return null;
  }
}

export async function getSessionFromCookies(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function getSessionFromRequest(req: NextRequest): Promise<SessionPayload | null> {
  const cookieToken = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const bearerHeader = req.headers.get("authorization");
  const bearerToken = bearerHeader?.startsWith("Bearer ")
    ? bearerHeader.slice(7).trim()
    : undefined;
  const token = cookieToken || bearerToken;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function setSessionCookie(token: string) {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

async function readKnownAccountsToken(rawToken?: string): Promise<KnownAccountRecord[]> {
  if (!rawToken) return [];
  try {
    const { payload } = await jwtVerify(rawToken, getJwtSecret());
    if (!Array.isArray(payload.accounts)) return [];
    return payload.accounts
      .filter(
        (item): item is KnownAccountRecord =>
          Boolean(item) &&
          typeof item === "object" &&
          typeof (item as KnownAccountRecord).id === "string" &&
          typeof (item as KnownAccountRecord).email === "string" &&
          typeof (item as KnownAccountRecord).passwordHash === "string"
      )
      .slice(0, 5);
  } catch {
    return [];
  }
}

export async function findKnownAccountFromRequest(
  req: NextRequest,
  email: string
): Promise<KnownAccountRecord | null> {
  const rawToken = req.cookies.get(KNOWN_ACCOUNTS_COOKIE_NAME)?.value;
  const accounts = await readKnownAccountsToken(rawToken);
  const normalized = email.trim().toLowerCase();
  return accounts.find((a) => a.email.toLowerCase() === normalized) || null;
}

export async function upsertKnownAccountCookie(
  record: KnownAccountRecord,
  req?: NextRequest
): Promise<void> {
  const cookieStore = await cookies();
  const rawExisting =
    req?.cookies.get(KNOWN_ACCOUNTS_COOKIE_NAME)?.value ??
    cookieStore.get(KNOWN_ACCOUNTS_COOKIE_NAME)?.value;
  const existing = await readKnownAccountsToken(rawExisting);
  const normalizedEmail = record.email.trim().toLowerCase();

  const merged: KnownAccountRecord[] = [
    { ...record, email: normalizedEmail },
    ...existing.filter((a) => a.email.toLowerCase() !== normalizedEmail),
  ].slice(0, 4);

  const signed = await new SignJWT({ accounts: merged })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(getJwtSecret());

  cookieStore.set(KNOWN_ACCOUNTS_COOKIE_NAME, signed, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30, // 30 days
  });
}
