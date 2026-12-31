(() => {
  const $ = id => document.getElementById(id);
  const api = async (url, options={}) => {
    const response = await fetch(url,{...options,headers:{"Content-Type":"application/json",...(options.headers||{})}});
    const data = await response.json().catch(()=>({}));
    if(!response.ok) throw new Error(data.error || "تعذر تنفيذ الطلب");
    return data;
  };
  let state = null;
  let currentDelete = -1;
  const TYPES = [
    ["offers","العروض"],["contact","واتساب واتصال"],["delivery","الدليفري"],
    ["location","الموقع"],["vodafone","فودافون كاش"],["instapay","إنستا باي"],["custom","قسم مخصص"]
  ];
  const clone = value => JSON.parse(JSON.stringify(value));
  const defaults = {
    name:"العباسي ماركت", subtitle:"أهلاً وسهلاً بكم", logo:"م", color:"#174c91",
    customLine:"", deliveryPhone:"01006760999", deliveryMessage:"",
    sections:[
      {title:"عروض العباسي",icon:"🏷️",type:"offers",text:"",items:[]},
      {title:"الحاج خالد العباسي",icon:"👤",type:"contact",text:"",image:"",whatsapp:"01014969691",phone:"01014969691",items:[]},
      {title:"دليفري",icon:"🛵",type:"delivery",text:"",items:[]},
      {title:"الموقع",icon:"🌐",type:"location",url:"https://maps.app.goo.gl/iLLJZ8vXsNZyyCQWA",items:[]},
      {title:"فودافون كاش",icon:"📱",type:"vodafone",text:"",items:[]},
      {title:"إنستا باي",icon:"IP",type:"instapay",text:"",items:[]}
    ],
    wallets:[],instapay:[]
  };
  const toast = message => { $("toast").textContent=message; $("toast").classList.add("show"); setTimeout(()=>$("toast").classList.remove("show"),3500); };
  function normalize(input) {
    const s={...clone(defaults),...(input||{})};
    s.sections=(Array.isArray(s.sections)?s.sections:clone(defaults.sections)).map((section,i)=>({
      ...section,
      id:section.id||("section-"+i+"-"+Math.random().toString(36).slice(2,8)),
      title:String(section.title||"قسم جديد"),icon:String(section.icon||"⭐"),
      type:section.type||(["offers","contact","delivery","location","vodafone","instapay"][i]||"custom"),
      text:String(section.text||""),items:Array.isArray(section.items)?section.items:[]
    }));
    s.wallets=Array.isArray(s.wallets)?s.wallets:[];
    s.instapay=Array.isArray(s.instapay)?s.instapay:[];
    return s;
  }
  function field(label,value,onInput,attrs={}) {
    const wrap=document.createElement("label"); wrap.className="field";
    const caption=document.createElement("span"); caption.textContent=label; wrap.append(caption);
    const input=document.createElement(attrs.multiline?"textarea":"input");
    if(!attrs.multiline) input.type=attrs.type||"text";
    if(attrs.placeholder) input.placeholder=attrs.placeholder;
    if(attrs.dir) input.dir=attrs.dir;
    if(attrs.multiline) input.rows=attrs.rows||3;
    input.value=value??""; input.addEventListener("input",()=>onInput(input.value));
    wrap.append(input); return wrap;
  }
  function uploadField(label,value,onChange) {
    const wrap=document.createElement("div"); wrap.className="field";
    const caption=document.createElement("span"); caption.textContent=label; wrap.append(caption);
    const url=document.createElement("input"); url.placeholder="رابط الصورة"; url.value=value||""; url.addEventListener("input",()=>onChange(url.value));
    const file=document.createElement("input"); file.type="file"; file.accept="image/jpeg,image/png,image/webp";
    const preview=document.createElement("img"); preview.className="preview"; preview.src=value||""; preview.hidden=!value;
    file.addEventListener("change",async()=>{
      const f=file.files?.[0]; if(!f)return;
      if(f.size>4*1024*1024){toast("الصورة أكبر من 4 ميجابايت");return;}
      const reader=new FileReader();
      reader.onload=async()=>{try{const result=await api("/api/admin/upload",{method:"POST",body:JSON.stringify({image:reader.result})});url.value=result.url;onChange(result.url);preview.src=result.url;preview.hidden=false;toast("تم رفع الصورة");}catch(e){toast(e.message);}};
      reader.readAsDataURL(f);
    });
    url.addEventListener("input",()=>{preview.src=url.value;preview.hidden=!url.value;});
    wrap.append(url,file,preview); return wrap;
  }
  function button(label,action,kind="secondary") { const b=document.createElement("button");b.type="button";b.className=kind;b.textContent=label;b.addEventListener("click",action);return b; }
  function card(title,description) { const c=document.createElement("section");c.className="card";const h=document.createElement("h3");h.textContent=title;c.append(h);if(description){const p=document.createElement("p");p.className="muted";p.textContent=description;c.append(p);}return c; }
  function renderAccounts(kind) {
    const list=kind==="wallets"?state.wallets:state.instapay;
    const host=$(kind==="wallets"?"walletEditors":"instaEditors");host.replaceChildren();
    list.forEach((item,index)=>{
      const c=card((kind==="wallets"?"محفظة ":"حساب إنستا باي ")+(index+1),"تعديل بيانات هذا الحساب لا يؤثر على الحسابات الأخرى.");
      c.append(field("الاسم",item.name,v=>item.name=v));
      if(kind==="wallets") c.append(field("رقم الموبايل",item.number,v=>item.number=v,{type:"tel",dir:"ltr"}));
      else {c.append(field("اليوزر / عنوان الحساب",item.ipa,v=>item.ipa=v,{dir:"ltr"}));c.append(field("رابط الدفع (اختياري)",item.url,v=>item.url=v,{dir:"ltr"}));}
      c.append(button("حذف هذا الحساب",()=>{if(confirm("هل أنت متأكد من حذف هذا الحساب؟")){list.splice(index,1);renderAccounts(kind);}},"danger"));
      host.append(c);
    });
    if(!list.length){const p=document.createElement("p");p.className="muted";p.textContent="لا توجد حسابات مضافة حتى الآن.";host.append(p);}
  }
  async function uploadOfferImage(file) {
    if(!file.type.match(/^image\/(jpeg|png|webp)$/)) throw new Error("الصيغ المسموحة JPG وPNG وWEBP");
    if(file.size>4*1024*1024) throw new Error("الصورة أكبر من 4 ميجابايت");
    const dataUrl=await new Promise((resolve,reject)=>{
      const reader=new FileReader();
      reader.onload=()=>resolve(reader.result);
      reader.onerror=()=>reject(new Error("تعذر قراءة الصورة"));
      reader.readAsDataURL(file);
    });
    const result=await api("/api/admin/upload",{method:"POST",body:JSON.stringify({image:dataUrl})});
    return result.url;
  }
  function renderSections() {
    const host=$("sectionsEditor");host.replaceChildren();
    state.sections.forEach((section,index)=>{
      const c=card((index+1)+". "+section.title,"إعدادات مستقلة لهذا الزر. التغييرات لا تؤثر على الأقسام الأخرى.");
      const title=field("اسم الزر الظاهر للعملاء",section.title,v=>section.title=v);
      const icon=field("اللوجو أو الرمز",section.icon,v=>section.icon=v);
      const typeWrap=document.createElement("label");typeWrap.className="field";const caption=document.createElement("span");caption.textContent="نوع القسم";typeWrap.append(caption);
      const select=document.createElement("select");TYPES.forEach(([value,label])=>{const o=document.createElement("option");o.value=value;o.textContent=label;select.append(o);});select.value=section.type;select.addEventListener("change",()=>{section.type=select.value;renderSections();});typeWrap.append(select);
      c.append(title,icon,uploadField("صورة أو شعار الزر (اختياري)",section.image||"",v=>section.image=v),typeWrap);
      c.append(field("وصف أو رسالة داخل القسم",section.text,v=>section.text=v,{multiline:true}));
      if(section.type==="contact"){
        c.append(uploadField("صورة / شعار القسم",section.image,v=>section.image=v));
        c.append(field("رقم واتساب أو رابط واتساب",section.whatsapp,v=>section.whatsapp=v,{dir:"ltr"}));
        c.append(field("رقم الاتصال",section.phone,v=>section.phone=v,{dir:"ltr"}));
      } else if(section.type==="delivery"){
        c.append(field("رقم الدليفري",section.phone||state.deliveryPhone,v=>{section.phone=v;state.deliveryPhone=v;},{dir:"ltr",type:"tel"}));
        c.append(field("رسالة واتساب الجاهزة",section.message||state.deliveryMessage,v=>{section.message=v;state.deliveryMessage=v;},{multiline:true}));
      } else if(section.type==="location"){
        c.append(field("رابط خرائط Google",section.url,v=>section.url=v,{dir:"ltr"}));
        c.append(button("تحديد موقعي الحالي",()=>{if(!navigator.geolocation){toast("تحديد الموقع غير متاح");return;}navigator.geolocation.getCurrentPosition(pos=>{section.url="https://www.google.com/maps?q="+pos.coords.latitude+","+pos.coords.longitude;renderSections();toast("تم تحديد الموقع؛ احفظ التعديلات");},()=>toast("اسمح للمتصفح بتحديد موقعك"),{enableHighAccuracy:true,timeout:15000});}));
      } else if(section.type==="offers"){
        const items=Array.isArray(section.items)?section.items:[];
        const list=document.createElement("div");list.className="nested";
        list.style.cssText="display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:12px";
        items.forEach((item,itemIndex)=>{
          const sub=card("صورة العرض "+(itemIndex+1),"");
          if(item.image){
            const preview=document.createElement("img");preview.src=item.image;preview.alt="صورة العرض "+(itemIndex+1);
            preview.style.cssText="display:block;width:100%;max-height:260px;object-fit:contain;background:#f4f7fb;border-radius:12px;margin:8px auto";
            sub.append(preview);
          } else {
            const empty=document.createElement("p");empty.className="muted";empty.textContent="لم يتم اختيار صورة لهذا العرض";sub.append(empty);
          }
          const editFile=document.createElement("input");editFile.type="file";editFile.accept="image/jpeg,image/png,image/webp";editFile.hidden=true;
          editFile.addEventListener("change",async()=>{
            const file=editFile.files?.[0];if(!file)return;
            try{
              const url=await uploadOfferImage(file);
              item.image=url;item.text="";renderSections();await saveAll();
              toast("تم تعديل صورة العرض ونشرها");
            }catch(error){toast(error.message);}
          });
          sub.append(editFile);
          sub.append(button("تعديل الصورة",()=>editFile.click(),"secondary"));
          sub.append(button("حذف الصورة",async()=>{
            if(!confirm("هل تريد حذف صورة هذا العرض؟"))return;
            items.splice(itemIndex,1);renderSections();await saveAll();
            toast("تم حذف صورة العرض");
          },"danger"));
          list.append(sub);
        });
        const addFile=document.createElement("input");addFile.type="file";addFile.accept="image/jpeg,image/png,image/webp";addFile.hidden=true;
        addFile.addEventListener("change",async()=>{
          const file=addFile.files?.[0];if(!file)return;
          try{
            const url=await uploadOfferImage(file);
            section.items.push({text:"",image:url,url:""});
            renderSections();await saveAll();
            toast("تمت إضافة الصورة ونشرها على صفحة العروض");
          }catch(error){toast(error.message);}
        });
        c.append(list,addFile,button("＋ إضافة صورة عرض",()=>addFile.click(),"primary"));
      } else if(section.type==="custom"){
        const items=Array.isArray(section.items)?section.items:[];
        const list=document.createElement("div");list.className="nested";
        items.forEach((item,itemIndex)=>{
          const sub=card("عنصر "+(itemIndex+1),"كل عنصر مستقل ويمكن تعديله أو حذفه وحده.");
          sub.append(field("النص أو الوصف",item.text||"",v=>item.text=v,{multiline:true}));
          sub.append(uploadField("الصورة",item.image||"",v=>item.image=v));
          sub.append(field("الرابط (اختياري)",item.url||"",v=>item.url=v,{dir:"ltr"}));
          sub.append(button("حذف العنصر",()=>{items.splice(itemIndex,1);renderSections();},"danger"));list.append(sub);
        });
        c.append(list,button("إضافة صورة / عنصر",()=>{section.items.push({text:"",image:"",url:""});renderSections();},"primary"));
      }
      c.append(button("حذف هذا الزر",()=>requestDelete(index),"danger"));
      host.append(c);
    });
  }
  function render() {
    $("editName").value=state.name||"";$("editSubtitle").value=state.subtitle||"";
    $("editLogo").value=state.logo||"";$("editColor").value=state.color||"#174c91";
    $("customLine").value=state.customLine||"";
    $("deliveryMessage").value=state.deliveryMessage||"";
    $("deliveryPhone").value=state.deliveryPhone||"";
    renderSections();renderAccounts("wallets");renderAccounts("instapay");
  }
  function requestDelete(index) {
    currentDelete=index;
    $("deleteTarget").textContent=state.sections[index]?.title||"القسم";
    $("deletePassword").value="";$("deleteDialog").showModal();
  }
  async function saveAll() {
    try{
      state.name=$("editName").value.trim();state.subtitle=$("editSubtitle").value.trim();
      state.logo=$("editLogo").value.trim();state.color=$("editColor").value;
      state.customLine=$("customLine").value;state.deliveryMessage=$("deliveryMessage").value;
      state.deliveryPhone=$("deliveryPhone").value.trim();
      await api("/api/admin/state",{method:"PUT",body:JSON.stringify({state})});
      toast("تم حفظ الإعدادات بنجاح");$("saveStatus").textContent="آخر حفظ: "+new Date().toLocaleString("ar-EG");
    }catch(e){toast(e.message);}
  }
  async function confirmDelete() {
    const password=$("deletePassword").value;
    if(!password){toast("أدخل كلمة مرور التأكيد");return;}
    try{
      await api("/api/login",{method:"POST",body:JSON.stringify({password})});
      if(currentDelete<0||!state.sections[currentDelete])throw new Error("القسم غير موجود");
      state.sections.splice(currentDelete,1);$("deleteDialog").close();renderSections();
      toast("تم حذف القسم من المسودة؛ اضغط حفظ التعديلات لاعتماد الحذف");
    }catch(e){toast(e.message);}
  }
  async function init() {
    try{await api("/api/state");}catch{}
    $("loginForm").addEventListener("submit",async e=>{e.preventDefault();try{await api("/api/login",{method:"POST",body:JSON.stringify({password:$("loginPassword").value})});$("loginDialog").close();state=normalize((await api("/api/state")).state);$("adminApp").hidden=false;render();}catch(err){$("loginError").textContent=err.message;}});
    $("addSection").addEventListener("click",()=>{state.sections.push({title:"قسم جديد",icon:"⭐",type:"custom",text:"",items:[]});renderSections();});
    $("addWallet").addEventListener("click",()=>{state.wallets.push({name:"",number:""});renderAccounts("wallets");});
    $("addInstapay").addEventListener("click",()=>{state.instapay.push({name:"",ipa:"",url:""});renderAccounts("instapay");});
    $("logoFile").addEventListener("change",async()=>{const file=$("logoFile").files?.[0];if(!file)return;if(file.size>4*1024*1024){toast("الصورة أكبر من 4 ميجابايت");return;}const reader=new FileReader();reader.onload=async()=>{try{const result=await api("/api/admin/upload",{method:"POST",body:JSON.stringify({image:reader.result})});$("editLogo").value=result.url;toast("تم رفع شعار الشركة؛ اضغط حفظ التعديلات");}catch(err){toast(err.message);}};reader.readAsDataURL(file);});
    $("saveButton").addEventListener("click",saveAll);
    $("confirmDelete").addEventListener("click",confirmDelete);
    $("cancelDelete").addEventListener("click",()=>$("deleteDialog").close());
    $("logoutButton").addEventListener("click",async()=>{await fetch("/api/logout",{method:"POST"});location.reload();});
    const params=new URLSearchParams(location.search);
    if(params.get("panel")==="1")$("loginDialog").showModal();
  }
  document.addEventListener("DOMContentLoaded",init);
})();