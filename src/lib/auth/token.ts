import type { SessionUser, UserRole } from "@/lib/db/types";

export const COOKIE_NAME = "gg_session";
const MAX_AGE_MS = 60 * 60 * 12 * 1000;

function getSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    return "glow-and-grins-dev-session-secret-min-32";
  }
  return secret;
}

function toBase64Url(bytes: ArrayBuffer | Uint8Array): string {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let binary = "";
  for (let i = 0; i < arr.length; i++) binary += String.fromCharCode(arr[i]!);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(str: string): Uint8Array {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((str.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function getKey(): Promise<CryptoKey> {
  const enc = new TextEncoder();
  return crypto.subtle.importKey(
    "raw",
    enc.encode(getSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

async function sign(body: string): Promise<string> {
  const key = await getKey();
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(body));
  return toBase64Url(sig);
}

async function verify(body: string, sig: string): Promise<boolean> {
  const key = await getKey();
  const sigBytes = fromBase64Url(sig);
  return crypto.subtle.verify(
    "HMAC",
    key,
    sigBytes as BufferSource,
    new TextEncoder().encode(body)
  );
}

export async function encodeSession(user: SessionUser): Promise<string> {
  const body = toBase64Url(
    new TextEncoder().encode(
      JSON.stringify({ ...user, exp: Date.now() + MAX_AGE_MS })
    )
  );
  const sig = await sign(body);
  return `${body}.${sig}`;
}

export async function decodeSession(token: string): Promise<SessionUser | null> {
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const ok = await verify(body, sig);
  if (!ok) return null;

  try {
    const json = new TextDecoder().decode(fromBase64Url(body));
    const parsed = JSON.parse(json) as SessionUser & { exp: number };
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    if (!parsed.id || !parsed.role || !parsed.username) return null;
    return {
      id: parsed.id,
      username: parsed.username,
      role: parsed.role as UserRole,
      doctorId: parsed.doctorId ?? null,
      displayName: parsed.displayName ?? parsed.username,
    };
  } catch {
    return null;
  }
}

export async function readRoleFromToken(token: string | undefined): Promise<string | null> {
  if (!token) return null;
  const session = await decodeSession(token);
  return session?.role ?? null;
}
