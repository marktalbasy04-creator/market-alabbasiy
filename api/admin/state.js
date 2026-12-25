import { requireAdmin } from "../../lib/auth.js";
import { dbRequest, sendError } from "../../lib/db.js";

export default async function handler(req, res) {
  if (req.method !== "PUT") return res.status(405).json({ error: "Method not allowed" });
  if (!requireAdmin(req)) return res.status(401).json({ error: "انتهت الجلسة؛ سجل الدخول مرة أخرى" });
  try {
    const state = req.body?.state;
    if (!state || typeof state !== "object" || !Array.isArray(state.sections) || state.sections.length !== 6)
      return res.status(400).json({ error: "يجب أن تحتوي الصفحة على ستة أزرار رئيسية" });
    const serialized = JSON.stringify(state);
    if (serialized.length > 500000) return res.status(413).json({ error: "حجم البيانات أكبر من المسموح" });
    const result = await dbRequest("site_state?on_conflict=id", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify({ id: 1, state_json: state, updated_at: new Date().toISOString() })
    });
    return res.status(200).json({ ok: true });
  } catch (error) {
    return sendError(res, error);
  }
}
