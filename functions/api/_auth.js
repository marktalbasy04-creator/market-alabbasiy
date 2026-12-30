const enc = new TextEncoder();
const b64url = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replaceAll("+","-").replaceAll("/","_").replaceAll("=","");
const fromB64url = value => {
  const base=value.replaceAll("-","+").replaceAll("_","/");
  return atob(base+"=".repeat((4-base.length%4)%4));
};
async function hmac(secret,data){
  const key=await crypto.subtle.importKey("raw",enc.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
  return b64url(await crypto.subtle.sign("HMAC",key,enc.encode(data)));
}
export async function hashPassword(password,saltHex){
  const salt=saltHex||Array.from(crypto.getRandomValues(new Uint8Array(16))).map(x=>x.toString(16).padStart(2,"0")).join("");
  const key=await crypto.subtle.importKey("raw",enc.encode(password),"PBKDF2",false,["deriveBits"]);
  const bits=await crypto.subtle.deriveBits({name:"PBKDF2",salt:Uint8Array.from(salt.match(/.{2}/g).map(x=>parseInt(x,16))),iterations:210000,hash:"SHA-256"},key,256);
  return {hash:b64url(bits),salt};
}
export async function verifyPassword(password,salt,expected){
  const result=await hashPassword(password,salt);
  if(result.hash.length!==String(expected||"").length)return false;
  let diff=0;for(let i=0;i<result.hash.length;i++)diff|=result.hash.charCodeAt(i)^String(expected).charCodeAt(i);
  return diff===0;
}
const base=env=>(env.SUPABASE_URL||"").replace(/\\/+$/,"");
export async function dbRequest(env,path,options={}){
  const url=base(env),key=env.SUPABASE_SERVICE_ROLE_KEY||"";
  if(!url||!key)throw new Error("إعدادات Supabase غير مكتملة في استضافة لوحة التحكم");
  const response=await fetch(url+"/rest/v1/"+path,{...options,headers:{apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json",...(options.headers||{})}});
  if(!response.ok){console.error("Supabase request failed",response.status,await response.text());throw new Error("تعذر تنفيذ عملية قاعدة البيانات");}
  const body=await response.text();return body?JSON.parse(body):null;
}
export async function getAdminRow(env){
  let rows=await dbRequest(env,"admin_auth?id=eq.1&select=id,password_hash,password_salt");
  if(rows?.length)return rows[0];
  await dbRequest(env,"admin_auth",{method:"POST",headers:{Prefer:"resolution=ignore-duplicates,return=minimal"},body:JSON.stringify({id:1,password_hash:null,password_salt:null})});
  rows=await dbRequest(env,"admin_auth?id=eq.1&select=id,password_hash,password_salt");
  return rows?.[0]||null;
}
export async function signSession(secret){
  if(!secret||secret.length<32)throw new Error("SESSION_SECRET يجب أن يكون 32 حرفاً على الأقل في استضافة لوحة التحكم");
  const payload=b64url(enc.encode(JSON.stringify({exp:Date.now()+8*60*60*1000,role:"admin"})));
  return payload+"."+await hmac(secret,payload);
}
export async function requireAdmin(request,env){
  try{
    const token=(request.headers.get("Cookie")||"").split(";").map(x=>x.trim()).find(x=>x.startsWith("store_admin="))?.slice("store_admin=".length);
    if(!token||!env.SESSION_SECRET)return false;
    const [payload,supplied]=token.split(".");
    if(!payload||!supplied)return false;
    const expected=await hmac(env.SESSION_SECRET,payload);
    if(supplied.length!==expected.length)return false;
    let diff=0;for(let i=0;i<supplied.length;i++)diff|=supplied.charCodeAt(i)^expected.charCodeAt(i);
    if(diff!==0)return false;
    const data=JSON.parse(fromB64url(payload));
    return data.role==="admin"&&data.exp>Date.now();
  }catch{return false;}
}
