const supabaseUrl = () => (process.env.SUPABASE_URL || "").replace(/\/+$/, "");
const serviceKey = () => process.env.SUPABASE_SERVICE_ROLE_KEY || "";

export async function dbRequest(path, options = {}) {
  const base = supabaseUrl();
  const key = serviceKey();
  if (!base || !key) throw new Error("إعدادات قاعدة البيانات غير مكتملة في Vercel");
  const response = await fetch(`${base}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      ...(options.headers || {})
    }
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    console.error("Supabase request failed", response.status, detail);
    throw new Error("تعذر تنفيذ عملية قاعدة البيانات");
  }
  if (response.status === 204) return null;
  return response.json();
}

export function sendError(res, error) {
  console.error(error);
  const message = error?.message || "حدث خطأ في الخادم";
  const status = message.includes("إعدادات قاعدة البيانات") ? 503 : 500;
  return res.status(status).json({ error: message });
}
