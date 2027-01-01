import { dbRequest, sendError } from "../lib/db.js";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const rows = await dbRequest("site_state?id=eq.1&select=state_json");
    return res.status(200).json({ state: rows?.[0]?.state_json || null });
  } catch (error) {
    return sendError(res, error);
  }
}
