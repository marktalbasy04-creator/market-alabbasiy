import { requireAdmin, hashPassword } from "../_auth.js";
export async function onRequestPost({ request, env }) {
  if (!await requireAdmin(request,env)) return Response.json({error:"غير مصرح"}, {status:401});
  const body = await request.json().catch(()=>({}));
  const password = String(body.password || "");
  if (password.length < 6 || password.length > 200) return Response.json({error:"كلمة المرور يجب ألا تقل عن 6 أحرف"}, {status:400});
  const {hash,salt} = await hashPassword(password);
  await env.DB.prepare("UPDATE admin_auth SET password_hash=?,password_salt=? WHERE id=1").bind(hash,salt).run();
  return Response.json({ok:true});
}
