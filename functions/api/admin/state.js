import { requireAdmin } from "../_auth.js";
export async function onRequestPut({ request, env }) {
  if (!await requireAdmin(request,env)) return Response.json({error:"انتهت الجلسة؛ سجل الدخول مرة أخرى"}, {status:401});
  const body = await request.json().catch(()=>({}));
  const state = body.state;
  if (!state || typeof state !== "object" || !Array.isArray(state.sections) || state.sections.length < 1 || state.sections.length > 500)
    return Response.json({error:"يجب أن تحتوي الصفحة على قسم واحد على الأقل وبحد أقصى 500 قسم"}, {status:400});
  if (JSON.stringify(state).length > 500000) return Response.json({error:"حجم البيانات أكبر من المسموح"}, {status:413});
  await env.DB.prepare("INSERT INTO site_state (id,state_json,updated_at) VALUES (1,?,CURRENT_TIMESTAMP) ON CONFLICT(id) DO UPDATE SET state_json=excluded.state_json,updated_at=CURRENT_TIMESTAMP").bind(JSON.stringify(state)).run();
  return Response.json({ok:true});
}
