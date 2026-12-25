import { hashPassword, verifyPassword, signSession } from "./_auth.js";
export async function onRequestPost({ request, env }) {
  const body = await request.json().catch(() => ({}));
  const password = String(body.password || "");
  if (!password || password.length > 200) return Response.json({error:"بيانات الدخول غير صحيحة"}, {status:400});
  let row = await env.DB.prepare("SELECT password_hash,password_salt FROM admin_auth WHERE id=1").first();
  if (!row) {
    const {hash,salt} = await hashPassword("242001");
    await env.DB.prepare("INSERT OR IGNORE INTO admin_auth (id,password_hash,password_salt) VALUES (1,?,?)").bind(hash,salt).run();
    row = await env.DB.prepare("SELECT password_hash,password_salt FROM admin_auth WHERE id=1").first();
  }
  if (!row.password_hash) {
    if (password !== "242001") return Response.json({error:"الرقم السري غير صحيح"}, {status:401});
    const {hash,salt} = await hashPassword(password);
    await env.DB.prepare("UPDATE admin_auth SET password_hash=?,password_salt=? WHERE id=1").bind(hash,salt).run();
    row = {password_hash:hash,password_salt:salt};
  }
  if (!await verifyPassword(password,row.password_salt,row.password_hash)) return Response.json({error:"الرقم السري غير صحيح"}, {status:401});
  const token = await signSession(env.SESSION_SECRET);
  return new Response(JSON.stringify({ok:true}), {headers:{
    "Content-Type":"application/json","Set-Cookie":`store_admin=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=28800`
  }});
}
