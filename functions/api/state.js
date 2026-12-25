export async function onRequestGet({ env }) {
  const row = await env.DB.prepare("SELECT state_json FROM site_state WHERE id=1").first();
  if (!row) return Response.json({ state: null });
  return Response.json({ state: JSON.parse(row.state_json) }, { headers: { "Cache-Control": "no-store" } });
}
