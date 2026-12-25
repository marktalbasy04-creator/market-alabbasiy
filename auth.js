import { createHmac, randomBytes, pbkdf2 as pbkdf2Callback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { dbRequest } from "./db.js";

const pbkdf2 = promisify(pbkdf2Callback);
const ITERATIONS = 210000;

export async function hashPassword(password, saltHex = randomBytes(16).toString("hex")) {
  const derived = await pbkdf2(password, Buffer.from(saltHex, "hex"), ITERATIONS, 32, "sha256");
  return { hash: derived.toString("base64url"), salt: saltHex };
}

export async function verifyPassword(password, salt, expected) {
  if (!salt || !expected) return false;
  const result = await hashPassword(password, salt);
  const a = Buffer.from(result.hash);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

function sessionSecret() {
  const secret = process.env.SESSION_SECRET || "";
  if (secret.length < 32) throw new Error("SESSION_SECRET غير مضبوط؛ أضف قيمة عشوائية بطول 32 حرفاً أو أكثر في Vercel");
  return secret;
}

function signature(payload) {
  return createHmac("sha256", sessionSecret()).update(payload).digest("base64url");
}

export function signSession() {
  const payload = Buffer.from(JSON.stringify({ exp: Date.now() + 8 * 60 * 60 * 1000, role: "admin" })).toString("base64url");
  return `${payload}.${signature(payload)}`;
}

export function requireAdmin(req) {
  try {
    const cookieHeader = req.headers.cookie || "";
    const token = cookieHeader.split(";").map(x => x.trim()).find(x => x.startsWith("store_admin="))?.slice("store_admin=".length);
    if (!token) return false;
    const [payload, supplied] = token.split(".");
    if (!payload || !supplied) return false;
    const expected = signature(payload);
    const a = Buffer.from(supplied);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return false;
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return data.role === "admin" && data.exp > Date.now();
  } catch {
    return false;
  }
}

export async function getAdminRow() {
  const rows = await dbRequest("admin_auth?id=eq.1&select=id,password_hash,password_salt");
  if (rows.length) return rows[0];
  const created = await dbRequest("admin_auth", {
    method: "POST",
    headers: { Prefer: "resolution=ignore-duplicates,return=representation" },
    body: JSON.stringify({ id: 1, password_hash: null, password_salt: null })
  });
  if (created?.length) return created[0];
  const retry = await dbRequest("admin_auth?id=eq.1&select=id,password_hash,password_salt");
  return retry[0] || null;
}
