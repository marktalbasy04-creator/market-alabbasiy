import { requireAdmin } from "../lib/auth.js";
import { dbRequest, sendError } from "../lib/db.js";

export default async function handler(req, res) {
  if (req.method === "GET") {
    try {
      const rows = await dbRequest("site_state?id=eq.1&select=state_json");
      return res.status(200).json({
        state: rows?.[0]?.state_json || null
      });
    } catch (error) {
      return sendError(res, error);
    }
  }

  if (req.method !== "PUT") {
    res.setHeader("Allow", "GET, PUT");
    return res.status(405).json({ error: "Method not allowed" });
  }

  if (!requireAdmin(req)) {
    return res.status(401).json({
      error: "انتهت الجلسة؛ سجل الدخول مرة أخرى"
    });
  }

  try {
    const state = req.body?.state;

    if (
      !state ||
      typeof state !== "object" ||
      Array.isArray(state) ||
      !Array.isArray(state.sections) ||
      state.sections.length < 1 ||
      state.sections.length > 30
    ) {
      return res.status(400).json({
        error: "يجب أن تحتوي الصفحة على قسم واحد على الأقل وبحد أقصى 30 قسمًا"
      });
    }

    const serialized = JSON.stringify(state);

    if (serialized.length > 500000) {
      return res.status(413).json({
        error: "حجم البيانات أكبر من المسموح"
      });
    }

    await dbRequest("site_state?on_conflict=id", {
      method: "POST",
      headers: {
        Prefer: "resolution=merge-duplicates,return=minimal"
      },
      body: JSON.stringify({
        id: 1,
        state_json: state,
        updated_at: new Date().toISOString()
      })
    });

    return res.status(200).json({ ok: true });
  } catch (error) {
    return sendError(res, error);
  }
}
