import { getAdminRow, hashPassword, verifyPassword, signSession } from "../lib/auth.js";
import { dbRequest, sendError } from "../lib/db.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  try {
    const password = String(req.body?.password || "");
    if (!password || password.length > 200) return res.status(400).json({ error: "بيانات الدخول غير صحيحة" });
    let row = await getAdminRow();
    if (!row) throw new Error("تعذر تجهيز حساب المدير في قاعدة البيانات");
    if (!row.password_hash) {
      if (password !== "242001") return res.status(401).json({ error: "الرقم السري غير صحيح" });
      const credentials = await hashPassword(password);
      await dbRequest("admin_auth?id=eq.1", {
        method: "PATCH",
        body: JSON.stringify({ password_hash: credentials.hash, password_salt: credentials.salt })
      });
      row = { password_hash: credentials.hash, password_salt: credentials.salt };
    }
    if (!await verifyPassword(password, row.password_salt, row.password_hash))
      return res.status(401).json({ error: "الرقم السري غير صحيح" });
    const token = signSession();
    res.setHeader("Set-Cookie", `store_admin=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=28800`);
    return res.status(200).json({ ok: true });
  } catch (error) {
    return sendError(res, error);
  }
}
