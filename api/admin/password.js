import { requireAdmin, hashPassword } from "../../lib/auth.js";
import { dbRequest, sendError } from "../../lib/db.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  if (!requireAdmin(req)) return res.status(401).json({ error: "غير مصرح" });
  try {
    const password = String(req.body?.password || "");
    if (password.length < 6 || password.length > 200)
      return res.status(400).json({ error: "كلمة المرور يجب ألا تقل عن 6 أحرف" });
    const credentials = await hashPassword(password);
    await dbRequest("admin_auth?id=eq.1", {
      method: "PATCH",
      body: JSON.stringify({ password_hash: credentials.hash, password_salt: credentials.salt })
    });
    return res.status(200).json({ ok: true });
  } catch (error) {
    return sendError(res, error);
  }
}
