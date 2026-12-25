const $ = (id) => document.getElementById(id);
let siteState = null, isAdmin = false, toastTimer = null, refreshTimer = null;
const defaultState = {
  name:"اسم المحل", subtitle:"أهلاً وسهلاً بكم", logo:"م", color:"#174c91",
  sections:[
    {title:"القسم الأول",icon:"🛍️",text:"أضف وصف القسم من لوحة التحكم.",items:[]},
    {title:"القسم الثاني",icon:"⭐",text:"أضف محتوى هذا القسم من لوحة التحكم.",items:[]},
    {title:"القسم الثالث",icon:"🖼️",text:"أضف صوراً أو عروضاً من لوحة التحكم.",items:[]},
    {title:"القسم الرابع",icon:"📍",text:"أضف موقع المحل أو رابط الخرائط.",items:[]},
    {title:"فودافون كاش",icon:"📱",type:"vodafone",text:"اختر المحفظة واكتب المبلغ.",items:[]},
    {title:"إنستا باي",icon:"💳",type:"instapay",text:"اختر الحساب واكتب المبلغ.",items:[]}
  ],
  wallets:[{name:"المحفظة الأولى",number:"01000000000"},{name:"المحفظة الثانية",number:""}],
  instapay:[{name:"الحساب الأول",ipa:"name@instapay",url:""}]
};
function showToast(message){const el=$("toast");el.textContent=message;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),5000)}
async function api(url,options={}){const res=await fetch(url,{...options,headers:{"Content-Type":"application/json",...(options.headers||{})}});let data={};try{data=await res.json()}catch{}if(!res.ok)throw new Error(data.error||"حدث خطأ في الاتصال");return data}
function safeText(value){return String(value??"")}
function render(){
  if(!siteState)return;
  document.title=siteState.name||"المحل";$("storeName").textContent=siteState.name||"المحل";$("storeSubtitle").textContent=siteState.subtitle||"";$("footerName").textContent=siteState.name||"";
  const logo=$("logoMark");logo.innerHTML="";
  if((siteState.logo||"").startsWith("https://")||(siteState.logo||"").startsWith("http://")){const img=document.createElement("img");img.src=siteState.logo;img.alt="شعار المحل";logo.append(img)}else logo.textContent=siteState.logo||"م";
  $("sections").innerHTML="";
  (siteState.sections||[]).forEach((section,index)=>{
    const wrap=document.createElement("div");
    const btn=document.createElement("button");btn.className="section-button";btn.style.setProperty("--button-color",siteState.color||"#174c91");btn.setAttribute("aria-expanded",String(window.openSection===index));
    btn.innerHTML=`<span class="symbol"></span><span class="section-title"></span><span class="arrow">⌄</span>`;btn.querySelector(".symbol").textContent=section.icon||"●";btn.querySelector(".section-title").textContent=section.title||"قسم";
    btn.addEventListener("click",()=>{window.openSection=window.openSection===index?-1:index;render()});wrap.append(btn);
    if(window.openSection===index){const content=document.createElement("div");content.className="section-content";if(section.text){const p=document.createElement("p");p.textContent=section.text;content.append(p)}
      if(section.type==="vodafone")renderVodafone(content);else if(section.type==="instapay")renderInstapay(content);
      const items=document.createElement("div");items.className="subitems";(section.items||[]).forEach(item=>items.append(renderItem(item)));content.append(items);wrap.append(content)}
    $("sections").append(wrap);
  });
}
function renderItem(item){const box=document.createElement("div");box.className="subitem";if(item.text){const p=document.createElement("p");p.textContent=item.text;box.append(p)}if(item.image){const img=document.createElement("img");img.src=item.image;img.alt=item.alt||"صورة";img.loading="lazy";box.append(img)}if(item.url){const a=document.createElement("a");a.className="action-link";a.href=item.url;a.target="_blank";a.rel="noopener noreferrer";a.textContent=item.label||"فتح الرابط";box.append(a)}return box}
function renderVodafone(host){
  const select=document.createElement("select");select.setAttribute("aria-label","اختيار المحفظة");(siteState.wallets||[]).filter(w=>w.number).forEach((w,i)=>{const o=document.createElement("option");o.value=String(i);o.textContent=`${w.name} — ${w.number}`;select.append(o)});
  const amount=document.createElement("input");amount.type="number";amount.min="1";amount.placeholder="المبلغ بالجنيه";amount.setAttribute("aria-label","المبلغ");
  const row=document.createElement("div");row.className="pay-row";row.append(select,amount);host.append(row);
  const selected=()=>siteState.wallets.filter(w=>w.number)[Number(select.value)];
  const copy=document.createElement("button");copy.className="small-action";copy.textContent="نسخ الرقم";copy.onclick=()=>navigator.clipboard.writeText(selected()?.number||"").then(()=>showToast("تم نسخ رقم المحفظة")).catch(()=>showToast("تعذر النسخ"));
  const share=document.createElement("button");share.className="small-action";share.textContent="نسخ بيانات طلب الدفع";share.onclick=()=>{const w=selected();navigator.clipboard.writeText(`فودافون كاش\\nالمستفيد: ${w?.name||""}\\nالرقم: ${w?.number||""}\\nالمبلغ: ${amount.value||"غير محدد"} جنيه`).then(()=>showToast("تم نسخ بيانات طلب الدفع"))};
  const dial=document.createElement("a");dial.className="action-link";dial.href="tel:*9*7%23";dial.textContent="فتح شاشة الاتصال";host.append(copy,share,dial);
}
function renderInstapay(host){
  const select=document.createElement("select");select.setAttribute("aria-label","اختيار حساب إنستا باي");(siteState.instapay||[]).filter(a=>a.ipa||a.url).forEach((a,i)=>{const o=document.createElement("option");o.value=String(i);o.textContent=`${a.name} — ${a.ipa}`;select.append(o)});
  const amount=document.createElement("input");amount.type="number";amount.min="1";amount.placeholder="المبلغ بالجنيه";amount.setAttribute("aria-label","المبلغ");
  const row=document.createElement("div");row.className="pay-row";row.append(select,amount);host.append(row);
  const selected=()=>siteState.instapay.filter(a=>a.ipa||a.url)[Number(select.value)];
  const copy=document.createElement("button");copy.className="small-action";copy.textContent="نسخ بيانات إنستا باي";copy.onclick=()=>{const a=selected();navigator.clipboard.writeText(`إنستا باي\\n${a?.name||""}\\n${a?.ipa||""}\\nالمبلغ: ${amount.value||"غير محدد"} جنيه`).then(()=>showToast("تم نسخ بيانات إنستا باي"))};
  host.append(copy);
  const open=document.createElement("a");open.className="action-link";open.textContent="فتح رابط الدفع";open.href=selected()?.url||"#";open.target="_blank";open.rel="noopener noreferrer";select.addEventListener("change",()=>open.href=selected()?.url||"#");if(!selected()?.url){open.textContent="أضف رابط الدفع من لوحة التحكم";open.setAttribute("aria-disabled","true")}host.append(open);
}
function renderEditors(){
  $("editName").value=siteState.name||"";$("editLogo").value=siteState.logo||"";$("editSubtitle").value=siteState.subtitle||"";$("editColor").value=siteState.color||"#174c91";
  $("editWallets").value=(siteState.wallets||[]).map(w=>`${w.name} | ${w.number}`).join("\n");
  $("editInstapay").value=(siteState.instapay||[]).map(a=>`${a.name} | ${a.ipa} | ${a.url||""}`).join("\n");
  $("buttonEditors").innerHTML="";
  siteState.sections.forEach((s,i)=>{const box=document.createElement("div");box.className="edit-section";const h=document.createElement("h4");h.textContent=`الزر ${i+1}`;box.append(h);
    const title=document.createElement("input");title.placeholder="اسم الزر";title.value=s.title||"";title.dataset.field="title";
    const icon=document.createElement("input");icon.placeholder="رمز أو إيموجي";icon.value=s.icon||"";icon.dataset.field="icon";
    const type=document.createElement("select");type.innerHTML='<option value="">قسم عادي</option><option value="vodafone">فودافون كاش</option><option value="instapay">إنستا باي</option>';type.value=s.type||"";type.dataset.field="type";
    const textArea=document.createElement("textarea");textArea.placeholder="وصف القسم";textArea.value=s.text||"";textArea.dataset.field="text";
    const items=document.createElement("textarea");items.rows=5;items.placeholder='محتوى فرعي بصيغة JSON: [{"text":"نص","url":"https://example.com","label":"افتح الرابط"},{"text":"وصف صورة","image":"https://..."}]';items.value=JSON.stringify(s.items||[],null,2);items.dataset.field="items";
    [title,icon,type,textArea,items].forEach(el=>box.append(el));$("buttonEditors").append(box);
  });
}
function parseLines(text,kind){return text.split("\n").map(x=>x.trim()).filter(Boolean).map(line=>{const p=line.split("|").map(x=>x.trim());return kind==="wallet"?{name:p[0]||"محفظة",number:p[1]||""}:{name:p[0]||"حساب",ipa:p[1]||"",url:p[2]||""}})}
function collectState(){
  const next=structuredClone(siteState);next.name=$("editName").value.trim()||"المحل";next.logo=$("editLogo").value.trim()||"م";next.subtitle=$("editSubtitle").value.trim();next.color=$("editColor").value;
  next.wallets=parseLines($("editWallets").value,"wallet");next.instapay=parseLines($("editInstapay").value,"instapay");
  const editors=[...$("buttonEditors").children];editors.forEach((box,i)=>{const get=f=>box.querySelector(`[data-field="${f}"]`).value;next.sections[i].title=get("title");next.sections[i].icon=get("icon");next.sections[i].type=get("type");next.sections[i].text=get("text");try{next.sections[i].items=JSON.parse(get("items")||"[]");if(!Array.isArray(next.sections[i].items))throw Error()}catch{throw new Error(`صيغة JSON غير صحيحة في محتوى الزر ${i+1}`)}});
  return next;
}
async function loadState(silent=false){try{const data=await api("/api/state");if(data.state){const changed=JSON.stringify(data.state)!==JSON.stringify(siteState);siteState=data.state;if(changed){render();if(!silent)showToast("تم تحديث بيانات المحل")}}}catch(e){if(!siteState){siteState=structuredClone(defaultState);render();showToast("تعذر الاتصال بالخادم؛ المعروض نسخة أولية")}}}
$("brandButton").addEventListener("click",()=>{if(isAdmin){renderEditors();$("adminDialog").showModal()}else{$("loginError").textContent="";$("loginDialog").showModal()}});
document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>$(b.dataset.close).close()));
$("loginForm").addEventListener("submit",async e=>{e.preventDefault();try{await api("/api/login",{method:"POST",body:JSON.stringify({password:$("loginPassword").value})});isAdmin=true;$("loginDialog").close();$("loginPassword").value="";renderEditors();$("adminDialog").showModal();showToast("تم فتح لوحة التحكم")}catch(err){$("loginError").textContent=err.message}});
$("adminForm").addEventListener("submit",async e=>{e.preventDefault();try{const next=collectState();await api("/api/admin/state",{method:"PUT",body:JSON.stringify({state:next})});siteState=next;render();$("adminMessage").textContent="تم الحفظ بنجاح. سيظهر التحديث للعملاء تلقائياً خلال ثوانٍ.";showToast("تم حفظ التعديلات")}catch(err){$("adminMessage").textContent=err.message}});
$("changePasswordButton").addEventListener("click",async()=>{const password=$("newPassword").value;if(password.length<6){$("adminMessage").textContent="اكتب كلمة مرور جديدة لا تقل عن 6 أحرف.";return}try{await api("/api/admin/password",{method:"POST",body:JSON.stringify({password})});$("newPassword").value="";$("adminMessage").textContent="تم تغيير الرقم السري.";showToast("تم تغيير الرقم السري")}catch(e){$("adminMessage").textContent=e.message}});
$("logoutButton").addEventListener("click",async()=>{try{await api("/api/logout",{method:"POST",body:"{}"})}catch{}isAdmin=false;$("adminDialog").close();showToast("تم تسجيل الخروج")});
loadState();refreshTimer=setInterval(()=>loadState(true),5000);document.addEventListener("visibilitychange",()=>{if(!document.hidden)loadState(true)});
