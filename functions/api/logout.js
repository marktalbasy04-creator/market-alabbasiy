export async function onRequestPost() {
  return new Response(JSON.stringify({ok:true}), {headers:{
    "Content-Type":"application/json","Set-Cookie":"store_admin=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0"
  }});
}
