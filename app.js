const $ = (id) => document.getElementById(id);

let siteState = null;
let isAdmin = false;
let toastTimer = null;
let refreshTimer = null;

const DEFAULT_INSTAPAY_URL =
  "https://ipn.eg/S/ahmedakaram/instapay/5cphTb";

const DEFAULT_DELIVERY_PHONE = "01006760999";

const DEFAULT_VODAFONE_WALLETS = [
  { name: "الحاج خالد", number: "01014969691" },
  { name: "الحجة", number: "01068065558" },
  { name: "أحمد كرم", number: "01061916867" }
];

const defaultState = {
  name: "العباسي ماركت",
  subtitle: "أهلاً وسهلاً بكم",
  logo: "م",
  color: "#174c91",
  customLine: "",
  line2: "",
  line3: "معنا كل احتياجاتك بأفضل الأسعار",
  tickerText: "",
  tickerDirection: "rtl",
  tickerPaused: false,
  deliveryMessage: "",
  deliveryPhone: DEFAULT_DELIVERY_PHONE,
  sections: [
    { title: "عروض العباسي", icon: "🏷️", text: "", items: [] },
    { title: "القسم الثاني", icon: "⭐", text: "", items: [] },
    { title: "دليفري", icon: "🛵", type: "delivery", text: "", items: [] },
    { title: "الموقع", icon: "🌐", text: "", url: "https://maps.app.goo.gl/iLLJZ8vXsNZyyCQWA", items: [] },
    { title: "فودافون كاش", icon: "📱", type: "vodafone", text: "", items: [] },
    { title: "إنستا باي", icon: "IP", type: "instapay", text: "", items: [] }
  ],
  wallets: structuredClone(DEFAULT_VODAFONE_WALLETS),
  instapay: [
    {
      name: "العباسي ماركت",
      ipa: "ahmedakaram@instapay",
      url: DEFAULT_INSTAPAY_URL
    },
    { name: "الحساب الثاني", ipa: "", url: "" },
    { name: "الحساب الثالث", ipa: "", url: "" }
  ]
};

function showToast(message) {
  const el = $("toast");
  if (!el) return;
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 5000);
}

async function api(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    }
  });

  let data = {};
  try {
    data = await res.json();
  } catch {}

  if (!res.ok) throw new Error(data.error || "حدث خطأ في الاتصال");
  return data;
}

function openDialog(id) {
  const dialog = $(id);
  if (!dialog) return;
  if (typeof dialog.showModal === "function") {
    if (!dialog.open) dialog.showModal();
  } else {
    dialog.style.display = "block";
  }
}

function closeDialog(id) {
  const dialog = $(id);
  if (!dialog) return;
  if (typeof dialog.close === "function") dialog.close();
  else dialog.style.display = "none";
}

function normalizeState(state) {
  const result = {
    ...structuredClone(defaultState),
    ...(state || {})
  };

  result.customLine =
    typeof result.customLine === "string" ? result.customLine : "";

  const deliveryPhone = String(
    result.deliveryPhone || DEFAULT_DELIVERY_PHONE
  ).replace(/\s/g, "");

  result.deliveryPhone = /^01\d{9}$/.test(deliveryPhone)
    ? deliveryPhone
    : DEFAULT_DELIVERY_PHONE;

  result.sections = Array.isArray(result.sections)
    ? result.sections
    : structuredClone(defaultState.sections);

  result.sections = result.sections
    .filter(section => section && typeof section === "object")
    .map((section, index) => {
      const sectionTitle = String(section.title || "");
      const validTypes = ["vodafone", "instapay", "delivery", "contact", "offers", "location", "custom"];

      let sectionType = validTypes.includes(section.type)
        ? section.type
        : "";

      // الحفاظ على قسم التواصل القديم وربطه بالمحرر الديناميكي.
      if (!sectionType && index === 1) sectionType = "contact";

      // ربط قسم الدليفري القديم تلقائياً بنوع الدليفري.
      if (
        !sectionType &&
        /دليفري|توصيل/i.test(sectionTitle)
      ) {
        sectionType = "delivery";
      }

      return {
        ...section,
        title: sectionTitle,
        icon: String(section.icon || ""),
        type: sectionType,
        text: String(section.text || ""),
        url: typeof section.url === "string" ? section.url : (sectionTitle === "الموقع" ? "https://maps.app.goo.gl/iLLJZ8vXsNZyyCQWA" : ""),
        whatsapp: sectionType === "contact" ? String(section.whatsapp || "01014969691") : section.whatsapp,
        phone: sectionType === "contact" ? String(section.phone || "01014969691") : section.phone,
        items: Array.isArray(section.items) ? section.items : []
      };
    });

  // لا نعيد المحافظ الافتراضية إذا كانت هناك قائمة محفوظة فارغة.
  if (!Array.isArray(result.wallets)) {
    result.wallets = structuredClone(DEFAULT_VODAFONE_WALLETS);
  } else {
    result.wallets = result.wallets
      .filter(w => w && typeof w === "object")
      .map(w => ({
        name: String(w.name || "").trim(),
        number: String(w.number || "").replace(/\s/g, "")
      }))
      .filter(w => w.name && /^01\d{9}$/.test(w.number));
  }

  if (!Array.isArray(result.instapay)) {
    result.instapay = structuredClone(defaultState.instapay);
  } else {
    result.instapay = result.instapay
      .filter(a => a && typeof a === "object")
      .map(a => ({
        name: String(a.name || ""),
        ipa: String(a.ipa || ""),
        url: String(a.url || "")
      }))
      .filter(a => a.name || a.ipa || a.url);
  }
  result.instapay = result.instapay.slice(0, 3);
  while (result.instapay.length < 3) {
    result.instapay.push({ name: "الحساب " + ["الأول", "الثاني", "الثالث"][result.instapay.length], ipa: "", url: "" });
  }

  return result;
}

/* صفحة القسم بكامل الشاشة */

function addSectionPageStyles() {
  if (document.getElementById("section-page-styles")) return;

  const style = document.createElement("style");
  style.id = "section-page-styles";
  style.textContent = `
    .section-page-overlay {
      position:fixed;inset:0;z-index:99999;width:100%;height:100%;
      height:100dvh;overflow-y:auto;background:#f4f7fc;direction:rtl;
      animation:sectionPageIn .25s ease;-webkit-overflow-scrolling:touch;
    }
    @keyframes sectionPageIn {
      from{opacity:0;transform:translateY(15px)}
      to{opacity:1;transform:translateY(0)}
    }
    .section-page-header {
      position:sticky;top:0;z-index:5;min-height:76px;display:flex;
      align-items:center;gap:14px;padding:12px 18px;
      background:linear-gradient(135deg,#06377f,#0756b5);color:#fff;
      box-shadow:0 4px 18px rgba(0,30,80,.18);
    }
    .section-page-back {
      width:45px;height:45px;border:1px solid #ffffff55;border-radius:14px;
      background:#ffffff25;color:#fff;font-size:25px;cursor:pointer;
    }
    .section-page-heading{flex:1;min-width:0}
    .section-page-heading h2{margin:0;font-size:19px;color:#fff}
    .section-page-heading p{margin:5px 0 0;color:#ffffffcc;font-size:12px}
    .section-page-body{max-width:850px;margin:auto;padding:20px 16px 45px}
    .section-page-description {
      background:#fff;border:1px solid #e7edf6;border-radius:18px;
      padding:17px;margin-bottom:18px;color:#26364c;line-height:1.9;
      overflow-wrap:anywhere;box-shadow:0 5px 18px #14325a0d;
    }
    .section-page-body .section-content {
      display:block;width:100%;padding:0;margin:0;border:0;
      border-radius:0;background:transparent;box-shadow:none;animation:none;
    }
    .section-page-body .section-content::before{display:none}
    .section-page-body .subitems {
      display:grid;grid-template-columns:repeat(2,minmax(0,1fr));
      gap:14px;width:100%;margin-top:16px;
    }
    .section-page-body .subitem {
      min-width:0;padding:15px;border:1px solid #e6edf6;
      border-radius:17px;background:#fff;box-shadow:0 5px 18px #14325a0f;
      overflow:hidden;
    }
    .section-page-body .subitem p{line-height:1.9;overflow-wrap:anywhere}
    .section-page-body .subitem img {
      display:block;width:100%;height:auto;max-height:420px;
      object-fit:contain;border-radius:12px;margin:8px auto;
    }
    .section-page-body .action-link,
    .section-page-body .small-action {
      display:inline-flex;align-items:center;justify-content:center;
      min-height:45px;padding:10px 16px;border-radius:12px;
      text-decoration:none;font-weight:700;cursor:pointer;
    }
    .section-page-body input,.section-page-body select {
      width:100%;min-width:0;min-height:48px;box-sizing:border-box;
      border:1px solid #dce5f0;border-radius:12px;padding:10px 12px;
      background:#fff;font-size:15px;
    }
    .section-page-empty {
      padding:25px 15px;border:1px dashed #cbd7e8;border-radius:16px;
      background:#fff;color:#64748b;text-align:center;line-height:1.8;
    }
    .section-page-footer {
      display:grid;gap:10px;max-width:850px;margin:0 auto;
      padding:0 16px calc(24px + env(safe-area-inset-bottom));
    }
    .section-page-footer button {
      width:100%;min-height:50px;border:0;border-radius:14px;
      font:800 16px inherit;cursor:pointer;
    }
    .section-page-footer .section-page-previous {
      background:#e7edf6;color:#173b76;border:1px solid #d7e1ef;
    }
    .section-page-footer .section-page-admin {
      background:linear-gradient(135deg,#6541a5,#8057c8);color:#fff;
      box-shadow:0 5px 16px #6541a533;
    }
    @media(max-width:560px) {
      .section-page-header{min-height:68px;padding:10px 13px}
      .section-page-heading h2{font-size:17px}
      .section-page-body{padding:15px 12px 35px}
      .section-page-body .subitems{grid-template-columns:1fr;gap:12px}
    }
  `;
  document.head.append(style);
}

let sectionPageHistoryActive = false;

function closeSectionPage(fromPopState = false) {
  // عند استخدام زر الرجوع داخل الهاتف، ارجع خطوة في سجل المتصفح أولاً.
  if (!fromPopState && sectionPageHistoryActive) {
    history.back();
    return;
  }

  sectionPageHistoryActive = false;
  document.getElementById("sectionPageOverlay")?.remove();
  document.body.style.overflow = "";
}

function setupSectionPageHistory() {
  window.addEventListener("popstate", () => {
    // خطوة الرجوع التي أضفناها عند فتح القسم تعيد المستخدم للصفحة الرئيسية.
    if (sectionPageHistoryActive) {
      closeSectionPage(true);
    }
  });
}

function contactActionMarkup(type, label) {
  const icon = type === "whatsapp"
    ? '<svg viewBox="0 0 64 64" style="width:38px;height:38px;flex:0 0 38px" aria-hidden="true" focusable="false"><path fill="#dce5e6" d="M9 54 14 39A26 26 0 1 1 25 51Z"/><path fill="#fff" d="M7 55 13 39A27 27 0 1 1 24 51Z"/><path fill="#36c653" d="M15 48 18 38A22 22 0 1 1 26 46Z"/><path fill="#fff" d="M24 19c-1.5 0-3 1.2-3.8 2.7-1 1.8-1.5 4.2-.5 7.1 1.7 5.1 7.8 11.4 14.1 14 3.2 1.3 5.7 1.1 7.6.1 1.5-.8 2.7-2.3 2.8-3.8.1-1-.3-1.5-1.1-2l-5.2-2.7c-.8-.4-1.4-.2-2 .5l-2.2 2.5c-.4.5-.9.6-1.5.3-2.2-1-5.2-3.7-6.4-5.8-.3-.6-.2-1.1.3-1.6l2.1-2.3c.5-.6.6-1.2.2-2l-2.4-5.5c-.4-.9-.9-1.5-2-1.5Z"/></svg>'
    : '<svg viewBox="0 0 64 64" style="width:38px;height:38px;flex:0 0 38px" aria-hidden="true" focusable="false"><defs><linearGradient id="phoneIconGreen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#00e85b"/><stop offset=".55" stop-color="#00c94b"/><stop offset="1" stop-color="#008d31"/></linearGradient><linearGradient id="phoneIconShine" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><circle cx="32" cy="32" r="29" fill="#006b25"/><circle cx="32" cy="30" r="28" fill="url(#phoneIconGreen)" stroke="#00a936" stroke-width="2"/><path d="M8 29A24 24 0 0 1 55 19" fill="none" stroke="url(#phoneIconShine)" stroke-width="7" stroke-linecap="round"/><path d="M19 16c-1.8 0-3.5 1.5-4.4 3.2-1.2 2.2-1.5 5.1-.3 8.6 2 6.2 9.4 13.8 17 16.8 3.8 1.5 6.9 1.3 9.2.1 1.8-.9 3.2-2.8 3.3-4.6.1-1.2-.4-1.8-1.4-2.4l-6.2-3.2c-1-.5-1.7-.2-2.4.6l-2.7 3c-.5.6-1.1.7-1.8.4-2.7-1.2-6.3-4.5-7.7-7-.4-.7-.3-1.3.4-1.9l2.5-2.8c.6-.7.7-1.5.2-2.4l-2.9-6.6c-.5-1.1-1.1-1.8-2.4-1.8Z" fill="#fff" stroke="#008a32" stroke-width="1.1" stroke-linejoin="round"/></svg>';
  return `<span class="contact-action-icon">${icon}</span><span>${label}</span>`;
}
/* قسم الدليفري */

function renderDelivery(host, section = {}) {
  const phone = String(
    siteState?.deliveryPhone || DEFAULT_DELIVERY_PHONE
  ).replace(/\s/g, "");

  const card = document.createElement("div");
  card.style.cssText = `
    width:100%;box-sizing:border-box;padding:22px 18px;margin:12px 0;
    border-radius:22px;background:linear-gradient(145deg,#fff,#f0f7ff);
    border:1px solid #dce9f8;box-shadow:0 8px 25px #164b8514;
    direction:rtl;text-align:center;
  `;

  const icon = document.createElement("div");
  if (section.image) { const img=document.createElement("img");img.src=section.image;img.alt=section.title||"الدليفري";img.style.cssText="width:110px;height:110px;object-fit:cover;border-radius:50%;margin-bottom:10px";icon.append(img); } else icon.textContent = section.icon || "🛵";
  icon.style.cssText = "font-size:48px;margin-bottom:8px";

  const heading = document.createElement("h3");
  heading.textContent = section.title || "خدمة توصيل الطلبات";
  heading.style.cssText =
    "margin:0 0 8px;color:#06377f;font-size:21px;font-weight:900";

  const description = document.createElement("p");
  description.textContent = section.text || "للطلب أو الاستفسار تواصل معنا";
  description.style.cssText =
    "margin:0 0 17px;color:#64748b;font-size:14px";

  const buttons = document.createElement("div");
  buttons.style.cssText =
    "display:grid;grid-template-columns:1fr 1fr;gap:10px";

  if (/^01\d{9}$/.test(phone)) {
    const whatsapp = document.createElement("a");
    const message = String(siteState?.deliveryMessage || "").trim();
    whatsapp.href = `https://wa.me/20${phone.slice(1)}${message ? "?text=" + encodeURIComponent(message) : ""}`;
    whatsapp.target = "_blank";
    whatsapp.rel = "noopener noreferrer";
    whatsapp.innerHTML = contactActionMarkup("whatsapp", "واتساب");
    whatsapp.style.cssText = `
      display:flex;align-items:center;justify-content:center;
      min-height:54px;border-radius:14px;background:#159b55;
      color:#fff;font-size:16px;font-weight:800;text-decoration:none;gap:9px;
    `;

    const call = document.createElement("a");
    call.href = `tel:${phone}`;
    call.innerHTML = contactActionMarkup("call", "اتصال هاتفي");
    call.style.cssText = `
      display:flex;align-items:center;justify-content:center;
      min-height:54px;border-radius:14px;background:#0756b5;
      color:#fff;font-size:16px;font-weight:800;text-decoration:none;gap:9px;
    `;

    buttons.append(whatsapp, call);
  } else {
    const warning = document.createElement("p");
    warning.textContent =
      "رقم الدليفري غير صحيح، يرجى مراجعته من لوحة التحكم.";
    warning.style.cssText = "color:#b42332;font-size:13px";
    card.append(icon, heading, warning);
    host.append(card);
    return;
  }

  card.append(icon, heading, description, buttons);
  host.append(card);
}

const OWNER_KHALED_PHOTO = "data:image/webp;base64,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";

function renderOwnerContact(host, section) {
  const card = document.createElement("div");
  card.style.cssText = "width:100%;box-sizing:border-box;padding:25px 18px;margin:12px 0;border:1px solid #dce7f5;border-radius:22px;background:linear-gradient(145deg,#fff,#f3f7fd);box-shadow:0 8px 24px #123b7012;text-align:center;direction:rtl;";
  const photo = document.createElement("div");
  photo.style.cssText = "width:138px;height:138px;margin:0 auto 14px;border-radius:50%;overflow:hidden;border:4px solid #fff;box-shadow:0 4px 18px #123b7030;background:#e8eef8;display:grid;place-items:center;color:#174c91;font-size:48px;font-weight:900;";
  const imageUrl = String(section.image || (section.items || []).find(item => item && item.image)?.image || (section.title && /خالد/.test(section.title) ? OWNER_KHALED_PHOTO : "")).trim();
  if (imageUrl) {
    const img = document.createElement("img");
    img.src = imageUrl; img.alt = section.title || "صورة القسم";
    img.style.cssText = "width:100%;height:100%;object-fit:cover;display:block;";
    photo.append(img);
  } else photo.textContent = (section.title || "ق").slice(0,1);
  const name = document.createElement("h3");
  name.textContent = section.title || "القسم";
  name.style.cssText = "margin:0 0 18px;color:#173b76;font-size:22px;font-weight:900;";
  const actions = document.createElement("div");
  actions.style.cssText = "display:grid;grid-template-columns:1fr 1fr;gap:10px;max-width:420px;margin:auto;";
  const rawWhatsapp = String(section.whatsapp || section.phone || "").trim();
  let whatsappUrl = "";
  if (/^https:\/\//i.test(rawWhatsapp)) whatsappUrl = rawWhatsapp;
  else if (/^01\d{9}$/.test(rawWhatsapp.replace(/\s/g,""))) whatsappUrl = "https://wa.me/20" + rawWhatsapp.replace(/\s/g,"").slice(1);
  if (whatsappUrl) {
    const whatsapp = document.createElement("a");
    whatsapp.href = whatsappUrl; whatsapp.target = "_blank"; whatsapp.rel = "noopener noreferrer";
    whatsapp.innerHTML = contactActionMarkup("whatsapp", "واتساب");
    whatsapp.style.cssText = "display:flex;align-items:center;justify-content:center;min-height:52px;border-radius:13px;background:#159b55;color:#fff;text-decoration:none;font-weight:900;font-size:16px;gap:9px;";
    actions.append(whatsapp);
  }
  const phone = String(section.phone || "").replace(/\s/g,"");
  if (/^01\d{9}$/.test(phone)) {
    const call = document.createElement("a");
    call.href = "tel:" + phone;
    call.innerHTML = contactActionMarkup("call", "اتصال");
    call.style.cssText = "display:flex;align-items:center;justify-content:center;min-height:52px;border-radius:13px;background:#0756b5;color:#fff;text-decoration:none;font-weight:900;font-size:16px;gap:9px;";
    actions.append(call);
  }
  card.append(photo,name,actions); host.append(card);
}
function openImageGallery(images, startIndex) {
  if (!images.length) return;
  let index = startIndex;
  const overlay = document.createElement("div");
  overlay.style.cssText = "position:fixed;inset:0;z-index:100100;background:#07111eee;display:flex;align-items:center;justify-content:center;padding:18px;direction:ltr;";
  const image = document.createElement("img");
  image.style.cssText = "max-width:94vw;max-height:82vh;object-fit:contain;border-radius:10px;";
  const close = document.createElement("button");
  close.textContent = "×"; close.setAttribute("aria-label","إغلاق");
  close.style.cssText = "position:absolute;top:16px;right:18px;width:44px;height:44px;border:0;border-radius:50%;background:#ffffff22;color:#fff;font-size:32px;cursor:pointer;";
  const previous = document.createElement("button");
  previous.textContent = "‹"; previous.setAttribute("aria-label","الصورة السابقة");
  previous.style.cssText = "position:absolute;left:12px;top:50%;width:48px;height:58px;border:0;border-radius:12px;background:#ffffff22;color:#fff;font-size:40px;cursor:pointer;";
  const next = document.createElement("button");
  next.textContent = "›"; next.setAttribute("aria-label","الصورة التالية");
  next.style.cssText = "position:absolute;right:12px;top:50%;width:48px;height:58px;border:0;border-radius:12px;background:#ffffff22;color:#fff;font-size:40px;cursor:pointer;";
  const counter = document.createElement("div");
  counter.style.cssText = "position:absolute;bottom:18px;left:0;right:0;text-align:center;color:#fff;font-size:14px;";
  function paint(){image.src=images[index].src;image.alt=images[index].alt||"صورة العرض";counter.textContent=(index+1)+" / "+images.length;previous.hidden=images.length<2;next.hidden=images.length<2;}
  function closeGallery(){overlay.remove();document.removeEventListener("keydown",keys);}
  function keys(event){if(event.key==="Escape")closeGallery();if(event.key==="ArrowLeft")move(1);if(event.key==="ArrowRight")move(-1);}
  function move(direction){index=(index+direction+images.length)%images.length;paint();}
  close.addEventListener("click",closeGallery);previous.addEventListener("click",()=>move(-1));next.addEventListener("click",()=>move(1));
  overlay.addEventListener("click",event=>{if(event.target===overlay)closeGallery();});
  overlay.append(image,close,previous,next,counter);document.body.append(overlay);paint();document.addEventListener("keydown",keys);
}

function openSectionPage(index) {
  if (!siteState || !siteState.sections[index]) return;

  // أغلق أي قسم سابق دون التأثير على سجل الرجوع.
  closeSectionPage(true);
  addSectionPageStyles();

  const section = siteState.sections[index];
  const overlay = document.createElement("div");
  overlay.id = "sectionPageOverlay";
  overlay.className = "section-page-overlay";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");

  const header = document.createElement("header");
  header.className = "section-page-header";

  const back = document.createElement("button");
  back.type = "button";
  back.className = "section-page-back";
  back.textContent = "→";
  back.setAttribute("aria-label", "رجوع");
  back.addEventListener("click", closeSectionPage);

  const heading = document.createElement("div");
  heading.className = "section-page-heading";

  const title = document.createElement("h2");
  title.textContent = section.title || "القسم";

  const subtitle = document.createElement("p");
  subtitle.textContent = siteState.name || "العباسي ماركت";

  heading.append(title, subtitle);
  header.append(back, heading);

  const body = document.createElement("main");
  body.className = "section-page-body";

  if (section.text && !(section.type === "contact" || (index === 1 && /خالد|الحاج/i.test(section.title || "")))) {
    const description = document.createElement("div");
    description.className = "section-page-description";
    description.textContent = section.text;
    body.append(description);
  }

  const content = document.createElement("div");
  content.className = "section-content";

  if (section.type === "vodafone") renderVodafone(content);
  if (section.type === "instapay") renderInstapay(content);
  if (section.type === "delivery") renderDelivery(content, section);

  const isOwnerSection = section.type === "contact" || (index === 1 && /خالد|الحاج/i.test(section.title || ""));
  if (isOwnerSection) renderOwnerContact(content, section);
  const items = document.createElement("div");
  items.className = "subitems";
  if (!isOwnerSection) (section.items || []).forEach(item => {
    if (item !== ownerImageItem) items.append(renderItem(item));
  });
  if (items.childElementCount) {
    content.append(items);
    const galleryImages = Array.from(items.querySelectorAll("img"));
    galleryImages.forEach((img, imageIndex) => {
      img.style.cursor = "zoom-in";
      img.addEventListener("click", () => openImageGallery(galleryImages, imageIndex));
    });
  }

  const hasSpecialContent = isOwnerSection || [
    "vodafone", "instapay", "delivery"
  ].includes(section.type);

  if (!section.text && !section.items?.length && !hasSpecialContent) {
    const empty = document.createElement("div");
    empty.className = "section-page-empty";
    empty.textContent = "لا يوجد محتوى مضاف لهذا القسم حالياً.";
    body.append(empty);
  } else {
    body.append(content);
  }

  overlay.append(header, body);
  document.body.append(overlay);
  document.body.style.overflow = "hidden";

  // أضف خطوة في سجل المتصفح حتى يعمل زر الرجوع في Android وChrome.
  history.pushState(
    { ...(history.state || {}), abbasiySectionPage: true },
    "",
    location.href
  );
  sectionPageHistoryActive = true;

  overlay.addEventListener("click", event => {
    if (event.target === overlay) closeSectionPage();
  });

  const escapeHandler = event => {
    if (event.key === "Escape") {
      closeSectionPage();
      document.removeEventListener("keydown", escapeHandler);
    }
  };
  document.addEventListener("keydown", escapeHandler);
  back.focus();
}

/* عرض الصفحة الرئيسية */

function render() {
  if (!siteState) return;
  if (!$("storeLine2")) { const el=document.createElement("small");el.id="storeLine2";el.hidden=true;const brand=$(".brand");if(brand)brand.insertAdjacentElement("afterend",el); }
  if (!$("storeTicker")) { const el=document.createElement("div");el.id="storeTicker";el.hidden=true;el.innerHTML="<span></span>";const hintEl=document.querySelector(".hint");if(hintEl)hintEl.insertAdjacentElement("afterend",el); }

  document.title = siteState.name || "المحل";

  if ($("storeName")) $("storeName").textContent = siteState.name || "";
  if ($("storeSubtitle")) $("storeSubtitle").textContent = siteState.subtitle || "";
  if ($("footerName")) $("footerName").textContent = siteState.name || "";

  const hint = document.querySelector(".hint"); if (hint) hint.textContent = siteState.line3 || "";
  const line2 = $("storeLine2"); if (line2) { line2.textContent = siteState.line2 || ""; line2.hidden = !siteState.line2; }
  const ticker = $("storeTicker"); if (ticker) { ticker.querySelector("span").textContent = String(siteState.tickerText || "").split("\n").filter(Boolean).join("  •  "); ticker.hidden = !siteState.tickerText; ticker.dataset.direction = siteState.tickerDirection || "rtl"; ticker.classList.toggle("ticker-paused", !!siteState.tickerPaused); }
  const customLine = $("customLine");
  if (customLine) {
    customLine.textContent = siteState.customLine || "";
    customLine.hidden = !siteState.customLine;
  }

  const logo = $("logoMark");
  if (logo) {
    logo.innerHTML = "";
    const logoValue = String(siteState.logo || "").trim();
    if (/^https?:\/\//i.test(logoValue) || /^data:image\//i.test(logoValue)) {
      const img = document.createElement("img");
      img.src = logoValue;
      img.alt = "شعار العباسي ماركت";
      logo.append(img);
    } else {
      logo.textContent = logoValue || "م";
    }
  }

  const sections = $("sections");
  if (!sections) return;
  sections.innerHTML = "";

  siteState.sections.forEach((section, index) => {
    const wrap = document.createElement("div");
    const btn = document.createElement("button");

    btn.type = "button";
    btn.className = "section-button";
    if (index === 0 || /عروض/.test(section.title || "")) btn.classList.add("section-button--offers");
    if (section.type === "instapay") btn.classList.add("section-button--instapay");
    if (section.type === "vodafone") btn.classList.add("section-button--vodafone");
    if (section.type === "delivery") btn.classList.add("section-button--delivery");
    if (index === 3 || section.title === "الموقع") btn.classList.add("section-button--site");
    btn.style.setProperty("--button-color", siteState.color || "#174c91");
    btn.setAttribute("aria-expanded", "false");
    btn.innerHTML =
      '<span class="symbol"></span><span class="section-title"></span><span class="arrow">⌄</span>';

    const symbol = btn.querySelector(".symbol");
    const sectionTitle = btn.querySelector(".section-title");
    if (section.image && /^https?:\/\//i.test(section.image)) {
      const iconImage = document.createElement("img");
      iconImage.src = section.image; iconImage.alt = section.title || "شعار القسم";
      iconImage.style.cssText = "width:100%;height:100%;object-fit:contain;border-radius:12px;";
      symbol.append(iconImage);
      sectionTitle.textContent = section.title || "القسم";
    } else if (section.type === "offers" || index === 0 || /عروض/.test(section.title || "")) {
      symbol.innerHTML = '<span class="offers-app-icon" aria-label="العروض"><svg viewBox="0 0 120 110" role="img" aria-hidden="true"><defs><linearGradient id="offersGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3a0"/><stop offset=".42" stop-color="#f8bd22"/><stop offset="1" stop-color="#b87500"/></linearGradient><linearGradient id="offersRed" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff5555"/><stop offset="1" stop-color="#c90019"/></linearGradient></defs><path d="M12 18h12l9 48h48l13-35H34" fill="none" stroke="url(#offersGold)" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><path d="M39 43h48l-7 17H43z" fill="#f8bd22" opacity=".3"/><circle cx="43" cy="77" r="7" fill="url(#offersGold)" stroke="#9b5b00" stroke-width="2"/><circle cx="77" cy="77" r="7" fill="url(#offersGold)" stroke="#9b5b00" stroke-width="2"/><path d="M78 8h26v34H78z" rx="5" fill="url(#offersRed)" stroke="#a90016" stroke-width="2" transform="rotate(12 91 25)"/><text x="91" y="32" text-anchor="middle" font-size="25" font-weight="900" fill="#fff2a1">%</text><path d="M21 7l4 8m-13 4 9 2m88 17 7 4m-8-16 8-3" stroke="#e51b2a" stroke-width="4" stroke-linecap="round"/></svg></span>';
      sectionTitle.textContent = section.title || "العروض";
    } else if (section.type === "instapay") {
      symbol.innerHTML = '<span class="instapay-app-icon" aria-label="InstaPay"><svg viewBox="0 0 140 74" role="img" aria-hidden="true"><path fill="#552078" d="M12 8h15l-5 20H7zM4 37h15L9 68H-6z" transform="translate(8 0)"/><path fill="#ec796c" d="M43 7h16l23 30-25 31H39l25-31z"/><path fill="#f26a00" d="M70 7h16l23 30-25 31H66l25-31z"/><path fill="#76509a" d="M111 8h17c17 0 24 9 24 21 0 13-9 21-24 21h-19l-7 19H85l11-31h31c7 0 10-3 10-8s-3-8-10-8H96z" transform="translate(-20 0)"/></svg></span>';
      sectionTitle.textContent = "InstaPay";
    } else if (section.type === "vodafone") {
      symbol.innerHTML = '<span class="vodafone-app-icon" aria-label="Vodafone Cash"><svg viewBox="0 0 100 100" role="img" aria-hidden="true"><circle cx="50" cy="50" r="49" fill="#ed1c24"/><path d="M34 17h32a5 5 0 0 1 5 5v56a5 5 0 0 1-5 5H34a5 5 0 0 1-5-5V22a5 5 0 0 1 5-5zm2 7v43h28V24zm9 50a3 3 0 1 0 0 6 3 3 0 0 0 0-6zm9-1h5v7h-5z" fill="#fff"/><path d="M17 48c13 0 20-5 29-17l7-9 29 17c-9 17-23 25-42 23-9-1-16-5-23-14z" fill="#fff"/></svg></span>';
      sectionTitle.textContent = "فودافون كاش";
    } else if (section.type === "delivery") {
      symbol.innerHTML = '<span class="delivery-app-icon" aria-label="Delivery"><svg viewBox="0 0 180 130" role="img" aria-hidden="true"><g fill="#ff9d00"><path d="M5 43h42q8 0 8 7t-8 7H5q-8 0-8-7t8-7zm-2 25h54q8 0 8 7t-8 7H3q-8 0-8-7t8-7z" opacity=".95"/></g><path d="M54 24h45q10 0 14 8l13 24-11 26H42l-7-35q-2-23 19-23z" fill="#ff9800"/><path d="M54 37h48l11 21H48z" fill="#ffb21c"/><path d="M57 44h9v7h-9zm14 0h9v7h-9zm14 0h9v7h-9zM54 55h9v7h-9zm14 0h9v7h-9zm14 0h9v7h-9z" fill="#fff"/><path d="M47 78h69" stroke="#b93613" stroke-width="5" stroke-linecap="round"/><circle cx="57" cy="88" r="10" fill="#10224f"/><circle cx="107" cy="88" r="10" fill="#10224f"/><circle cx="57" cy="88" r="4" fill="#fff"/><circle cx="107" cy="88" r="4" fill="#fff"/><path d="M77 32q8-19 27-16l12 4-5 10-13-2-8 12" fill="#ff1d25"/><circle cx="91" cy="17" r="11" fill="#ff1d25"/><path d="M83 17h17" stroke="#10224f" stroke-width="5"/><path d="M99 44l18 12 14 2-5 8-19-3-16-11z" fill="#ffb27a"/><path d="M118 56l19-2 10 7-5 8-23-2z" fill="#ed1c24"/><path d="M126 68l-9 14-8-3 7-17" fill="#10224f"/><path d="M41 92h92" stroke="#10224f" stroke-width="4" stroke-linecap="round"/></svg></span>';
      sectionTitle.textContent = "دليفري العباسي";
    } else if (section.type === "location" || index === 3 || section.title === "الموقع") {
      symbol.innerHTML = '<span class="site-app-icon" aria-label="الموقع"><svg viewBox="0 0 100 100" role="img" aria-hidden="true"><path d="M50 7C29 7 13 23 13 44c0 27 37 50 37 50s37-23 37-50C87 23 71 7 50 7z" fill="#4285F4"/><path d="M50 7C34 7 20 17 15 32l21 9c2-8 8-13 14-13z" fill="#34A853"/><path d="M15 32C8 52 25 77 50 94V68c-10-7-16-16-14-27z" fill="#FBBC04"/><path d="M50 7c16 0 30 10 35 25l-21 9c-2-8-8-13-14-13z" fill="#EA4335"/><circle cx="50" cy="43" r="19" fill="#fff"/><circle cx="50" cy="43" r="9" fill="#4285F4"/></svg></span>';
      sectionTitle.textContent = "الموقع";
    } else if (section.type === "contact" || (index === 1 && /خالد|الحاج/i.test(section.title || ""))) {
      btn.classList.add("section-button--owner");
      const ownerImage = document.createElement("img");
      ownerImage.src = section.image || OWNER_KHALED_PHOTO;
      ownerImage.alt = section.title || "صورة القسم";
      ownerImage.className = "owner-button-photo";
      symbol.append(ownerImage);
      sectionTitle.textContent = section.title || "القسم";
    } else {
      symbol.textContent = section.icon || "●";
      sectionTitle.textContent = section.title || "قسم";
    }
    btn.addEventListener("click", () => {
      // زر الموقع يفتح رابط خرائط Google مباشرة دون صفحة وسيطة.
      if (section.type === "location" || index === 3 || section.title === "الموقع") {
        const locationUrl = String(section.url || "").trim();
        if (/^https?:\/\//i.test(locationUrl)) {
          window.location.href = locationUrl;
        } else {
          showToast("رابط الموقع غير مضبوط. حدّثه من لوحة الإدارة.");
        }
        return;
      }
      openSectionPage(index);
    });

    wrap.append(btn);
    sections.append(wrap);
  });

  // زر لوحة التحكم هو الزر السابع في صفحة الإدارة فقط.
  // صفحة العملاء لا تنشئ هذا الزر إطلاقاً، حتى لو كانت هناك عناصر قديمة في DOM.
  const isAdminPage = document.body.dataset.page === "admin" &&
    (location.pathname === "/admin/" || location.pathname === "/admin");
  if (isAdminPage) {
    const adminWrap = document.createElement("div");
    adminWrap.className = "admin-only-control";
    const adminButton = document.createElement("button");
    adminButton.type = "button";
    adminButton.className = "section-button section-button--admin";
    adminButton.innerHTML =
      '<span class="symbol" aria-hidden="true">⚙️</span><span class="section-title">لوحة التحكم</span>';
    adminButton.addEventListener("click", () => {
      const url = new URL("/admin/", location.origin);
      url.searchParams.set("panel", "1");
      location.href = url.toString();
    });
    adminWrap.append(adminButton);
    sections.append(adminWrap);
  } else {
    sections.querySelectorAll(".admin-only-control, .section-button--admin")
      .forEach(element => element.remove());
  }
}

function renderItem(item) {
  const box = document.createElement("div");
  box.className = "subitem";

  if (item.name) {
    const heading=document.createElement("h3");heading.textContent=item.name;heading.style.cssText="margin:0 0 7px;color:#173b76;font-size:17px";box.append(heading);
  }
  if (item.text || item.description) {
    const p = document.createElement("p");
    p.textContent = item.text || item.description;
    box.append(p);
  }
  if (item.price !== undefined && item.price !== null && String(item.price).trim() !== "") {
    const price=document.createElement("strong");price.textContent="السعر: "+item.price+" جنيه";price.style.cssText="display:block;color:#0a7a43;font-size:16px;margin:7px 0";box.append(price);
  }

  if (item.image) {
    const img = document.createElement("img");
    img.src = item.image;
    img.alt = item.alt || "صورة";
    img.loading = "lazy";
    box.append(img);
  }

  if (item.url) {
    const a = document.createElement("a");
    a.className = "action-link";
    a.href = item.url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.textContent = item.label || "فتح الرابط";
    box.append(a);
  }

  return box;
}

/* فودافون كاش */

function renderVodafone(host) {
  const wallets = Array.isArray(siteState?.wallets)
    ? siteState.wallets
    : [];

  const card = document.createElement("div");
  card.style.cssText = `
    width:100%;box-sizing:border-box;padding:18px;margin:12px 0;
    border-radius:20px;background:linear-gradient(145deg,#fff,#fff5f5);
    border:1px solid #f4dada;box-shadow:0 7px 22px #be1e2d14;
    direction:rtl;text-align:right;
  `;

  const heading = document.createElement("h3");
  heading.textContent = "الدفع عبر فودافون كاش";
  heading.style.cssText = "margin:0 0 8px;color:#c82032;font-size:19px;font-weight:800";

  const description = document.createElement("p");
  description.textContent = "اختر المحفظة التي تريد التحويل إليها";
  description.style.cssText = "margin:0 0 15px;color:#687386;font-size:13px";

  const walletLabel = document.createElement("label");
  walletLabel.textContent = "اختر اسم صاحب المحفظة";

  const walletButtons = document.createElement("div");
  walletButtons.style.cssText = "display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;margin:8px 0 12px";
  let selectedWalletIndex = 0;
  wallets.slice(0,3).forEach((wallet,index)=>{const button=document.createElement("button");button.type="button";button.style.cssText="min-height:78px;padding:6px;border:0;border-radius:0;background:transparent;color:#a51d2c;font-weight:800;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;box-shadow:none";const icon=document.createElement("span");icon.textContent="◉";icon.style.cssText="width:42px;height:42px;border-radius:50%;background:#e60023;color:#fff;display:grid;place-items:center;font-size:22px";const walletName=document.createElement("span");walletName.textContent=wallet.name||("محفظة "+(index+1));button.append(icon,walletName);button.addEventListener("click",()=>{selectedWalletIndex=index;updateWallet();});walletButtons.append(button);});

  const numberBox = document.createElement("div");
  numberBox.style.cssText = "padding:12px 14px;margin-bottom:15px;border-radius:13px;background:#fff;border:1px solid #f0dddd";

  const numberLabel = document.createElement("div");
  numberLabel.textContent = "رقم المحفظة";
  numberLabel.style.cssText = "color:#87909d;font-size:12px;margin-bottom:5px";

  const numberValue = document.createElement("div");
  numberValue.dir = "ltr";
  numberValue.style.cssText = "color:#b51e2e;font-size:19px;font-weight:800;text-align:right";
  numberBox.append(numberLabel, numberValue);

  const amountLabel = document.createElement("label");
  amountLabel.textContent = "اكتب المبلغ المراد تحويله بالجنيه";

  const amount = document.createElement("input");
  amount.type = "number";
  amount.min = "1";
  amount.step = "0.01";
  amount.inputMode = "decimal";
  amount.placeholder = "مثال: 100";
  amount.style.cssText = "width:100%;min-height:53px;box-sizing:border-box;padding:12px;border:1px solid #e6caca;border-radius:13px;font-size:18px;margin:8px 0 15px";

  const copyButton = document.createElement("button");
  copyButton.type = "button";
  copyButton.className = "small-action";
  copyButton.textContent = "نسخ كود التحويل";
  copyButton.style.cssText = "width:100%;min-height:50px;margin-bottom:10px;border:1px solid #c82032;border-radius:13px;background:#fff;color:#c82032;font-weight:800;cursor:pointer";

  const dialButton = document.createElement("a");
  dialButton.className = "action-link";
  dialButton.textContent = "فتح كود التحويل في الاتصال";
  dialButton.style.cssText = "display:flex;width:100%;min-height:53px;align-items:center;justify-content:center;margin-bottom:12px;border-radius:13px;background:linear-gradient(135deg,#e60023,#b90020);color:#fff;font-weight:800;text-decoration:none";

  const note = document.createElement("p");
  note.textContent = "سيتم فتح لوحة الاتصال بالكود جاهزاً. راجع الرقم والمبلغ، ثم اضغط اتصال وأكمل خطوات التأكيد بنفسك.";
  note.style.cssText = "margin:5px 0 0;color:#777f8d;font-size:12px;line-height:1.9;text-align:center";

  function selectedWallet() {
    return wallets[selectedWalletIndex];
  }

  function getTransferCode() {
    const wallet = selectedWallet();
    const enteredAmount = amount.value.trim();

    if (!wallet) {
      showToast("لا توجد محافظ مضافة حالياً");
      return "";
    }

    if (!enteredAmount || !Number.isFinite(Number(enteredAmount)) || Number(enteredAmount) <= 0) {
      showToast("اكتب مبلغاً صحيحاً أولاً");
      amount.focus();
      return "";
    }

    const number = wallet.number.replace(/\D/g, "");
    if (!/^01\d{9}$/.test(number)) {
      showToast("رقم المحفظة غير صحيح");
      return "";
    }

    return `*9*7*${number}*${enteredAmount}#`;
  }

  function updateWallet() {
    numberValue.textContent = selectedWallet()?.number || "";
    Array.from(walletButtons.children).forEach((button,index)=>{button.style.background="transparent";button.style.color="#a51d2c";button.querySelector("span:first-child").style.outline=index===selectedWalletIndex?"3px solid #ffc6cc":"none";button.querySelector("span:last-child").style.color=index===selectedWalletIndex?"#a51d2c":"#6b7280";});
    dialButton.removeAttribute("href");
    dialButton.style.opacity = ".65";
  }

  amount.addEventListener("input", () => {
    dialButton.removeAttribute("href");
    dialButton.style.opacity = ".65";
  });

  copyButton.addEventListener("click", async () => {
    const code = getTransferCode();
    if (!code) return;
    const wallet = selectedWallet();
    const details =
      `فودافون كاش\nالمستفيد: ${wallet.name}\nرقم المحفظة: ${wallet.number}\nالمبلغ: ${amount.value} جنيه\nكود التحويل: ${code}`;

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(details);
      } else {
        const temporary = document.createElement("textarea");
        temporary.value = details;
        temporary.style.position = "fixed";
        temporary.style.opacity = "0";
        document.body.append(temporary);
        temporary.select();
        const copied = document.execCommand("copy");
        temporary.remove();
        if (!copied) throw new Error("تعذر النسخ");
      }
      showToast("تم نسخ بيانات وكود التحويل");
    } catch {
      showToast("تعذر النسخ، حاول مرة أخرى");
    }
  });

  dialButton.addEventListener("click", event => {
    const code = getTransferCode();
    if (!code) {
      event.preventDefault();
      return;
    }
    dialButton.href = `tel:${code.replace("#", "%23")}`;
  });

  updateWallet();

  if (!wallets.length) {
    const empty = document.createElement("p");
    empty.textContent = "لا توجد محافظ مضافة حالياً.";
    card.append(heading, empty);
  } else {
    card.append(
      heading, description, walletLabel, walletButtons, numberBox,
      amountLabel, amount, copyButton, dialButton, note
    );
  }

  host.append(card);
}

/* إنستا باي */

function renderInstapay(host) {
  const accounts = Array.isArray(siteState.instapay)
    ? siteState.instapay.slice(0, 3)
    : [];

  const card = document.createElement("div");
  card.style.cssText = "width:100%;box-sizing:border-box;margin:14px 0;padding:16px 8px;border-radius:18px;background:#fff;direction:rtl;text-align:center";

  const heading = document.createElement("h3");
  heading.textContent = "إنستا باي";
  heading.style.cssText = "margin:0 0 15px;color:#552078";

  const buttons = document.createElement("div");
  buttons.style.cssText = "display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px";

  const actions = document.createElement("div");
  actions.hidden = true;
  actions.style.cssText = "display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:14px 6px 0;padding:12px;background:#f7f3fb;border-radius:14px";

  const open = document.createElement("a");
  open.className = "action-link";
  open.textContent = "فتح InstaPay";
  open.target = "_blank";
  open.rel = "noopener noreferrer";
  open.style.cssText = "background:#552078;color:#fff";

  const copy = document.createElement("button");
  copy.type = "button";
  copy.className = "small-action";
  copy.textContent = "نسخ رابط الدفع";
  copy.style.cssText = "border:0;background:#eee5f6;color:#552078";

  const hint = document.createElement("p");
  hint.style.cssText = "grid-column:1/-1;font-size:12px;color:#776b82;line-height:1.8;margin:4px 0 0";
  hint.textContent = "بيانات الحساب لا تظهر هنا؛ استخدم زر فتح أو نسخ رابط الدفع.";

  actions.append(open, copy, hint);

  function copyValue(value) {
    if (!value) {
      showToast("لا يوجد رابط دفع مُعدّ لهذا الحساب");
      return;
    }
    const fallback = () => {
      const t = document.createElement("textarea");
      t.value = value;
      t.style.position = "fixed";
      t.style.opacity = "0";
      document.body.append(t);
      t.select();
      const ok = document.execCommand("copy");
      t.remove();
      if (!ok) throw new Error("copy");
    };
    (navigator.clipboard && window.isSecureContext
      ? navigator.clipboard.writeText(value)
      : Promise.resolve().then(fallback)
    ).then(() => showToast("تم نسخ رابط الدفع"))
      .catch(() => showToast("تعذر النسخ"));
  }

  for (let i = 0; i < 3; i++) {
    const account = accounts[i] || { name: "الحساب " + (i + 1), ipa: "", url: "" };
    const button = document.createElement("button");
    button.type = "button";
    button.style.cssText = "border:0;background:transparent;padding:5px 2px;display:flex;flex-direction:column;align-items:center;gap:7px;color:#43205e;font:800 12px Tahoma,Arial;cursor:pointer;min-width:0";

    const logo = document.createElement("span");
    logo.style.cssText = "width:54px;height:54px;border-radius:17px;background:linear-gradient(145deg,#8c4bc5,#552078);display:grid;place-items:center;color:#fff;font:bold 15px Arial";
    logo.textContent = "IP";

    const name = document.createElement("span");
    name.textContent = account.name || ("حساب " + (i + 1));
    name.style.cssText = "overflow-wrap:anywhere";

    button.append(logo, name);
    button.addEventListener("click", () => {
      if (!account.url) {
        actions.hidden = true;
        showToast("لا يوجد رابط دفع مُعدّ لهذا الحساب");
        return;
      }
      open.href = account.url;
      copy.onclick = () => copyValue(account.url);
      actions.hidden = false;
    });
    buttons.append(button);
  }

  card.append(heading, buttons, actions);
  host.append(card);
}
/* أدوات لوحة التحكم */

function editorButton(label, color, action) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  button.style.cssText = `
    min-height:40px;padding:8px 12px;border:0;border-radius:10px;
    background:${color};color:#fff;font-weight:700;cursor:pointer;
  `;
  button.addEventListener("click", action);
  return button;
}

function captureEditors() {
  if (!$("buttonEditors")) return;

  const updated = collectState();
  siteState = normalizeState(updated);
}

function addSection() {
  try {
    captureEditors();

    if (siteState.sections.length >= 30) {
      showToast("وصلت للحد الأقصى وهو 30 قسماً");
      return;
    }

    siteState.sections.push({
      title: "قسم جديد",
      icon: "🛍️",
      type: "",
      text: "",
      items: []
    });

    renderEditors();
    showToast("تمت إضافة قسم جديد");
  } catch (error) {
    showToast(error.message);
  }
}

function deleteSection(index) {
  try {
    captureEditors();

    if (siteState.sections.length <= 1) {
      showToast("يجب الاحتفاظ بقسم واحد على الأقل");
      return;
    }

    const sectionName = siteState.sections[index]?.title || "القسم";
    if (!confirm(`هل تريد حذف "${sectionName}"؟`)) return;

    siteState.sections.splice(index, 1);
    renderEditors();
    showToast("تم حذف القسم. اضغط حفظ التعديلات لتأكيد الحذف");
  } catch (error) {
    showToast(error.message);
  }
}

function moveSection(index, direction) {
  try {
    captureEditors();

    const target = index + direction;
    if (target < 0 || target >= siteState.sections.length) return;

    const sections = siteState.sections;
    [sections[index], sections[target]] = [sections[target], sections[index]];

    renderEditors();
    showToast("تم تغيير ترتيب الأقسام. اضغط حفظ التعديلات");
  } catch (error) {
    showToast(error.message);
  }
}

function renderEditors() {
  $("editName").value = siteState.name || "";
  $("editLogo").value = siteState.logo || "";
  const logoPreview = $("storeLogoPreview");
  if (logoPreview) {
    const currentLogo = String(siteState.logo || "").trim();
    if (/^https?:\/\//i.test(currentLogo) || /^data:image\//i.test(currentLogo)) {
      logoPreview.src = currentLogo;
      logoPreview.hidden = false;
    } else {
      logoPreview.removeAttribute("src");
      logoPreview.hidden = true;
    }
  }
  $("editSubtitle").value = siteState.subtitle || "";
  $("editLine2").value = siteState.line2 || "";
  $("editLine3").value = siteState.line3 || "";
  $("editTickerText").value = siteState.tickerText || "";
  $("editTickerDirection").value = siteState.tickerDirection || "rtl";
  $("editTickerPaused").checked = !!siteState.tickerPaused;
  $("editDeliveryMessage").value = siteState.deliveryMessage || "";
  $("editColor").value = siteState.color || "#174c91";

  if ($("editCustomLine")) {
    $("editCustomLine").value = siteState.customLine || "";
  }

  $("editWallets").value = (siteState.wallets || [])
    .map(w => `${w.name} | ${w.number}`)
    .join("\n");

  $("editInstapay").value = (siteState.instapay || [])
    .map(a => `${a.name} | ${a.ipa} | ${a.url || ""}`)
    .join("\n");

  const logoFileInput = $("editLogoFile");
  const logoUploadButton = $("uploadStoreLogo");
  if (logoUploadButton && !logoUploadButton.dataset.bound) {
    logoUploadButton.dataset.bound = "1";
    logoUploadButton.addEventListener("click", async () => {
      const file = logoFileInput?.files?.[0];
      if (!file) {
        showToast("اختر صورة الشعار أولاً");
        return;
      }
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        showToast("اختر صورة JPG أو PNG أو WEBP فقط");
        return;
      }
      if (file.size > 4 * 1024 * 1024) {
        showToast("حجم الصورة أكبر من 4 ميجابايت");
        return;
      }
      logoUploadButton.disabled = true;
      logoUploadButton.textContent = "جارٍ رفع الشعار...";
      try {
        const image = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = () => reject(new Error("تعذرت قراءة الصورة"));
          reader.readAsDataURL(file);
        });
        const result = await api("/api/admin/upload", {
          method: "POST",
          body: JSON.stringify({ image })
        });
        if (!result.url) throw new Error("لم يرجع الخادم رابط الصورة");
        $("editLogo").value = result.url;
        if (logoPreview) {
          logoPreview.src = result.url;
          logoPreview.hidden = false;
        }
        logoFileInput.value = "";
        showToast("تم رفع الشعار. اضغط حفظ التعديلات لتفعيله");
      } catch (error) {
        showToast(error.message);
      } finally {
        logoUploadButton.disabled = false;
        logoUploadButton.textContent = "رفع صورة الشعار";
      }
    });
  }

  const editors = $("buttonEditors");
  editors.innerHTML = "";

  /* إعدادات رقم الدليفري */

  const deliveryBox = document.createElement("div");
  deliveryBox.style.cssText = `
    padding:15px;margin:12px 0 18px;border:1px solid #dce9f8;
    border-radius:15px;background:#f5f9ff;direction:rtl;
  `;

  const deliveryHeading = document.createElement("h4");
  deliveryHeading.textContent = "🛵 بيانات الدليفري";
  deliveryHeading.style.cssText =
    "margin:0 0 10px;color:#06377f;font-size:16px";

  const deliveryLabel = document.createElement("label");
  deliveryLabel.textContent = "رقم واتساب واتصال الدليفري";
  deliveryLabel.style.cssText =
    "display:block;margin-bottom:7px;font-weight:700";

  const deliveryInput = document.createElement("input");
  deliveryInput.id = "editDeliveryPhone";
  deliveryInput.type = "tel";
  deliveryInput.inputMode = "numeric";
  deliveryInput.maxLength = 11;
  deliveryInput.placeholder = "01006760999";
  deliveryInput.value = siteState.deliveryPhone || DEFAULT_DELIVERY_PHONE;
  deliveryInput.style.cssText = `
    width:100%;box-sizing:border-box;min-height:48px;padding:10px 12px;
    border:1px solid #cbd9eb;border-radius:11px;background:#fff;
    font-size:17px;direction:ltr;text-align:right;
  `;

  const deliveryNote = document.createElement("p");
  deliveryNote.textContent =
    "اكتب رقم موبايل مصري مكوّن من 11 رقمًا ويبدأ بـ 01. سيتم استخدامه لزرّي واتساب والاتصال في قسم الدليفري فقط.";
  deliveryNote.style.cssText =
    "margin:8px 0 0;color:#64748b;font-size:12px;line-height:1.8";

  deliveryBox.append(
    deliveryHeading,
    deliveryLabel,
    deliveryInput,
    deliveryNote
  );
  editors.append(deliveryBox);

  const topControls = document.createElement("div");
  topControls.style.cssText = "display:flex;flex-wrap:wrap;gap:8px;margin:12px 0 18px";

  topControls.append(
    editorButton("＋ إضافة قسم جديد", "#16734a", addSection)
  );

  const count = document.createElement("span");
  count.textContent = `${siteState.sections.length} قسم`;
  count.style.cssText = "align-self:center;color:#64748b;font-weight:700";
  topControls.append(count);
  editors.append(topControls);

  siteState.sections.forEach((section, index) => {
    const box = document.createElement("div");
    box.className = "edit-section";

    const h = document.createElement("h4");
    h.textContent = `القسم ${index + 1}`;
    box.append(h);

    const controls = document.createElement("div");
    controls.style.cssText = "display:flex;flex-wrap:wrap;gap:7px;margin:8px 0 12px";

    controls.append(
      editorButton("↑ لأعلى", "#315b91", () => moveSection(index, -1)),
      editorButton("↓ لأسفل", "#315b91", () => moveSection(index, 1)),
      editorButton("حذف القسم", "#bd2938", () => deleteSection(index))
    );
    box.append(controls);

    const title = document.createElement("input");
    title.placeholder = "اسم القسم";
    title.value = section.title || (index === 1 ? "الحاج خالد العباسي" : "");
    title.dataset.field = "title";

    const icon = document.createElement("input");
    icon.placeholder = "رمز أو إيموجي";
    icon.value = section.icon || "";
    icon.dataset.field = "icon";

    const type = document.createElement("select");
    type.innerHTML =
      '<option value="">قسم عادي</option><option value="offers">عروض</option><option value="contact">صفحة الحاج خالد العباسي</option><option value="delivery">دليفري</option><option value="location">الموقع</option><option value="vodafone">فودافون كاش</option><option value="instapay">إنستا باي</option><option value="custom">قسم مخصص</option>';
    type.value = section.type || "";
    type.dataset.field = "type";

    const textArea = document.createElement("textarea");
    textArea.placeholder = "وصف القسم";
    textArea.value = section.text || "";
    textArea.dataset.field = "text";

    const items = document.createElement("textarea");
    items.rows = 5;
    items.placeholder = 'المنتجات/العروض بصيغة JSON: [{"name":"اسم المنتج","price":"100","text":"الوصف","image":"رابط الصورة"}]';
    items.value = JSON.stringify(section.items || [], null, 2);
    items.dataset.field = "items";

    const fileLabel = document.createElement("label");
    fileLabel.textContent = "اختيار صور من الموبايل";

    const fileInput = document.createElement("input");
    fileInput.type = "file";
    fileInput.accept = "image/jpeg,image/png,image/webp";
    fileInput.multiple = true;

    const uploadButton = document.createElement("button");
    uploadButton.type = "button";
    uploadButton.className = "small-action";
    uploadButton.textContent = "رفع الصور للقسم";

    uploadButton.addEventListener("click", async () => {
      const files = Array.from(fileInput.files);

      if (!files.length) {
        showToast("اختر صورة أولاً");
        return;
      }

      uploadButton.disabled = true;
      uploadButton.textContent = "جارٍ رفع الصور...";

      try {
        const currentItems = JSON.parse(items.value || "[]");
        if (!Array.isArray(currentItems)) {
          throw new Error("محتوى القسم غير صحيح");
        }

        for (const file of files) {
          if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
            throw new Error("اختر صور JPG أو PNG أو WEBP فقط");
          }

          if (file.size > 4 * 1024 * 1024) {
            throw new Error("حجم الصورة أكبر من 4 ميجابايت");
          }

          const image = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = () => reject(new Error("تعذرت قراءة الصورة"));
            reader.readAsDataURL(file);
          });

          const result = await api("/api/admin/upload", {
            method: "POST",
            body: JSON.stringify({ image })
          });

          if (!result.url) throw new Error("لم يرجع الخادم رابط الصورة");

          currentItems.push({
            text: "",
            image: result.url,
            alt: file.name
          });
        }

        items.value = JSON.stringify(currentItems, null, 2);
        if (typeof refreshImageManager === "function") refreshImageManager();
        fileInput.value = "";
        showToast("تم رفع الصور. اضغط حفظ التعديلات");
      } catch (error) {
        showToast(error.message);
      } finally {
        uploadButton.disabled = false;
        uploadButton.textContent = "رفع الصور للقسم";
      }
    });

    const imageManager = document.createElement("div");
    imageManager.style.cssText = "display:grid;gap:8px;margin-top:8px";
    const refreshImageManager = () => {
      imageManager.innerHTML = "";
      let current;
      try { current = JSON.parse(items.value || "[]"); } catch { return; }
      current.forEach((item,itemIndex) => {
        if (!item?.image) return;
        const row=document.createElement("div");row.style.cssText="display:flex;align-items:center;gap:9px;padding:8px;border:1px solid #e1e8f2;border-radius:12px;background:#fff";
        const preview=document.createElement("img");preview.src=item.image;preview.alt=item.alt||"صورة";preview.style.cssText="width:64px;height:64px;object-fit:cover;border-radius:9px";
        const label=document.createElement("span");label.textContent=item.alt||("صورة "+(itemIndex+1));label.style.cssText="flex:1;min-width:0;overflow-wrap:anywhere;font-size:12px";
        const actions=document.createElement("div");actions.style.cssText="display:grid;gap:5px";
        const replaceInput=document.createElement("input");replaceInput.type="file";replaceInput.accept="image/jpeg,image/png,image/webp";replaceInput.hidden=true;
        const replaceButton=document.createElement("button");replaceButton.type="button";replaceButton.className="small-action";replaceButton.textContent="استبدال";
        replaceButton.addEventListener("click",()=>replaceInput.click());
        replaceInput.addEventListener("change",async()=>{const file=replaceInput.files?.[0];if(!file)return;if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>4*1024*1024){showToast("اختر صورة JPG أو PNG أو WEBP أقل من 4 ميجابايت");return;}replaceButton.disabled=true;try{const image=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(new Error("تعذرت قراءة الصورة"));reader.readAsDataURL(file);});const result=await api("/api/admin/upload",{method:"POST",body:JSON.stringify({image})});if(!result.url)throw new Error("لم يرجع رابط الصورة");const list=JSON.parse(items.value||"[]");list[itemIndex]={...list[itemIndex],image:result.url,alt:file.name};items.value=JSON.stringify(list,null,2);refreshImageManager();showToast("تم استبدال الصورة؛ اضغط حفظ التعديلات");}catch(error){showToast(error.message);}finally{replaceButton.disabled=false;}});
        const deleteButton=document.createElement("button");deleteButton.type="button";deleteButton.className="small-action";deleteButton.textContent="حذف";deleteButton.style.color="#b42332";deleteButton.addEventListener("click",()=>{const list=JSON.parse(items.value||"[]");list.splice(itemIndex,1);items.value=JSON.stringify(list,null,2);refreshImageManager();showToast("تم حذف الصورة من المحتوى؛ اضغط حفظ التعديلات");});
        actions.append(replaceButton,deleteButton,replaceInput);row.append(preview,label,actions);imageManager.append(row);
      });
    };
    refreshImageManager();

    const isOwnerEditor = section.type === "contact" || (index === 1 && /خالد|الحاج/i.test(section.title || ""));
    if (isOwnerEditor || section.type === "delivery") { const imageField=document.createElement("input");imageField.placeholder="رابط الصورة (اختياري)";imageField.value=section.image||"";imageField.dataset.field="image";const imageUpload=document.createElement("input");imageUpload.type="file";imageUpload.accept="image/jpeg,image/png,image/webp";const imageUploadButton=document.createElement("button");imageUploadButton.type="button";imageUploadButton.className="small-action";imageUploadButton.textContent="رفع صورة من الجهاز";imageUploadButton.addEventListener("click",async()=>{const file=imageUpload.files?.[0];if(!file){showToast("اختر صورة أولاً");return;}if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>4*1024*1024){showToast("اختر JPG أو PNG أو WEBP بحجم أقل من 4 ميجابايت");return;}imageUploadButton.disabled=true;try{const image=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(new Error("تعذرت قراءة الصورة"));reader.readAsDataURL(file);});const result=await api("/api/admin/upload",{method:"POST",body:JSON.stringify({image})});if(!result.url)throw new Error("لم يرجع رابط الصورة");imageField.value=result.url;imageUpload.value="";showToast("تم رفع الصورة؛ اضغط حفظ التعديلات");}catch(error){showToast(error.message);}finally{imageUploadButton.disabled=false;}});const ownerLabel=document.createElement("strong");ownerLabel.textContent="الصورة والبيانات";box.append(ownerLabel,imageField,imageUpload,imageUploadButton);if(isOwnerEditor){const whatsappField=document.createElement("input");whatsappField.placeholder="رقم واتساب أو رابط واتساب";whatsappField.value=section.whatsapp||"";whatsappField.dataset.field="whatsapp";const phoneField=document.createElement("input");phoneField.placeholder="رقم الاتصال";phoneField.value=section.phone||"";phoneField.dataset.field="phone";box.append(whatsappField,phoneField);}}
    const isLocationSection = (section.title || "").trim() === "الموقع" || section.type === "location";
    if (isLocationSection) {
      const locationLabel = document.createElement("label");
      locationLabel.textContent = "رابط الموقع على خرائط Google";
      locationLabel.style.cssText = "display:block;margin:12px 0 7px;font-weight:800;color:#173b76";
      const locationInput = document.createElement("input");
      locationInput.type = "url";
      locationInput.inputMode = "url";
      locationInput.placeholder = "الصق رابط Google Maps هنا";
      locationInput.value = section.url || "";
      locationInput.dataset.field = "url";
      locationInput.style.cssText = "width:100%;box-sizing:border-box;min-height:49px;padding:11px 12px;border:1px solid #cbd9eb;border-radius:11px;background:#fff;direction:ltr;text-align:left;font-size:15px";
      [title, icon, type, textArea, items, fileLabel, fileInput, uploadButton].forEach(el => { el.hidden = true; });
      const geoButton=document.createElement("button");geoButton.type="button";geoButton.className="small-action";geoButton.textContent="استخدم موقعي الحالي من الجهاز";geoButton.addEventListener("click",()=>{if(!navigator.geolocation){showToast("تحديد الموقع غير مدعوم");return;}geoButton.disabled=true;navigator.geolocation.getCurrentPosition(pos=>{locationInput.value=`https://www.google.com/maps?q=${pos.coords.latitude},${pos.coords.longitude}`;geoButton.disabled=false;showToast("تم تحديد الموقع؛ اضغط حفظ التعديلات");},()=>{geoButton.disabled=false;showToast("تعذر تحديد الموقع؛ تحقق من إذن الجهاز");},{enableHighAccuracy:true,timeout:15000});});
      box.append(locationLabel, locationInput, geoButton);
    } else {
      box.append(title, icon, type, textArea, items, fileLabel, fileInput, uploadButton, imageManager);
    }
    editors.append(box);
  });
}

function collectState() {
  const updated = {
    ...siteState,
    name: $("editName").value.trim(),
    logo: $("editLogo").value.trim(),
    subtitle: $("editSubtitle").value.trim(),
    line2: $("editLine2").value.trim(),
    line3: $("editLine3").value.trim(),
    tickerText: $("editTickerText").value.trim(),
    tickerDirection: $("editTickerDirection").value,
    tickerPaused: $("editTickerPaused").checked,
    deliveryMessage: $("editDeliveryMessage").value.trim(),
    color: $("editColor").value,
    customLine: $("editCustomLine")
      ? $("editCustomLine").value.trim()
      : siteState.customLine || ""
  };

  const deliveryInput = $("editDeliveryPhone");
  const deliveryPhone = deliveryInput
    ? deliveryInput.value.replace(/\s/g, "")
    : siteState.deliveryPhone || DEFAULT_DELIVERY_PHONE;

  if (!/^01\d{9}$/.test(deliveryPhone)) {
    throw new Error("رقم الدليفري يجب أن يكون 11 رقمًا ويبدأ بـ 01");
  }

  updated.deliveryPhone = deliveryPhone;

  const walletLines = $("editWallets").value
    .split("\n")
    .map(line => line.trim())
    .filter(Boolean);

  updated.wallets = walletLines.map((line, index) => {
    const parts = line.split("|");
    const name = (parts[0] || "").trim();
    const number = (parts[1] || "").replace(/\s/g, "");

    if (!name || !/^01\d{9}$/.test(number)) {
      throw new Error(`بيانات المحفظة في السطر ${index + 1} غير صحيحة`);
    }

    return { name, number };
  });

  updated.instapay = $("editInstapay").value
    .split("\n")
    .map(line => {
      const parts = line.split("|");
      return {
        name: (parts[0] || "").trim(),
        ipa: (parts[1] || "").trim(),
        url: (parts[2] || "").trim()
      };
    })
    .filter(a => a.name || a.ipa || a.url);
  if (updated.instapay.length !== 3) {
    throw new Error("يجب إعداد ثلاثة حسابات InstaPay (يمكن ترك IPA فارغاً مؤقتاً)");
  }
  if (updated.wallets.length !== 3) {
    throw new Error("يجب الاحتفاظ بثلاث محافظ Vodafone Cash");
  }

  updated.sections = [];

  document.querySelectorAll(".edit-section").forEach((box, index) => {
    const get = field => box.querySelector(`[data-field="${field}"]`);

    let items;
    try {
      items = JSON.parse(get("items").value || "[]");
    } catch {
      throw new Error(`صيغة محتوى القسم ${index + 1} غير صحيحة`);
    }

    if (!Array.isArray(items)) {
      throw new Error(`محتوى القسم ${index + 1} يجب أن يكون قائمة`);
    }

    const sectionTitle = get("title").value.trim();
    const sectionData = {
      title: sectionTitle,
      icon: get("icon").value.trim(),
      type: get("type").value,
      text: get("text").value.trim(),
      items,
      image: get("image")?.value.trim() || "",
      whatsapp: get("whatsapp")?.value.trim() || "",
      phone: get("phone")?.value.trim() || ""
    };
    if (sectionTitle === "الموقع") {
      const locationUrl = (get("url")?.value || "").trim();
      if (locationUrl && !/^https?:\/\//i.test(locationUrl)) {
        throw new Error("الصق رابط موقع صحيح يبدأ بـ https:// أو http://");
      }
      sectionData.url = locationUrl;
    } else if (get("url")) {
      sectionData.url = get("url").value.trim();
    }
    updated.sections.push(sectionData);
  });

  if (updated.sections.length < 1 || updated.sections.length > 30) {
    throw new Error("يجب أن يكون عدد الأقسام من 1 إلى 30");
  }

  if (updated.sections.some(section => !section.title)) {
    throw new Error("اكتب اسمًا لكل قسم قبل الحفظ");
  }

  return updated;
}

async function saveState() {
  try {
    const updated = normalizeState(collectState());

    await api("/api/admin/state", {
      method: "PUT",
      body: JSON.stringify({ state: updated })
    });

    siteState = normalizeState(updated);
    render();
    renderEditors();
    showToast("تم حفظ التعديلات بنجاح");
  } catch (error) {
    showToast(error.message);
  }
}

async function loadState() {
  try {
    const data = await api("/api/state");
    siteState = normalizeState(data.state || defaultState);
    render();
  } catch {
    if (!siteState) {
      siteState = normalizeState(defaultState);
      render();
      showToast("تعذر تحميل البيانات من الخادم");
    }
  }
}

async function login(event) {
  event.preventDefault();
  const password = $("loginPassword").value;

  try {
    await api("/api/login", {
      method: "POST",
      body: JSON.stringify({ password })
    });

    isAdmin = true;
    closeDialog("loginDialog");
    $("loginPassword").value = "";
    renderEditors();
    openDialog("adminDialog");
    showToast("تم تسجيل الدخول");
  } catch (error) {
    if ($("loginError")) $("loginError").textContent = error.message;
    else showToast(error.message);
  }
}

async function changePassword() {
  const password = $("newPassword").value.trim();

  if (password.length < 6) {
    showToast("كلمة المرور يجب ألا تقل عن 6 أحرف");
    return;
  }

  try {
    await api("/api/admin/password", {
      method: "POST",
      body: JSON.stringify({ password })
    });
    $("newPassword").value = "";
    showToast("تم تغيير كلمة المرور بنجاح");
  } catch (error) {
    showToast(error.message);
  }
}

async function logout() {
  try {
    await api("/api/logout", { method: "POST" });
    isAdmin = false;
    closeDialog("adminDialog");
    showToast("تم تسجيل الخروج");
  } catch (error) {
    showToast(error.message);
  }
}

function ensureInlineAdminUI() {
  if ($("inlineAdminUI")) return;
  const style=document.createElement("style");style.id="inline-admin-styles";
  style.textContent=`#adminGear{position:absolute;top:12px;left:12px;right:auto;z-index:5;width:38px;height:38px;border:1px solid #ffffff70;border-radius:50%;background:#ffffff20;color:#fff;font-size:19px;cursor:pointer}
  #storeLine2{display:block;margin:8px auto 0;font-size:15px;font-weight:700;color:#fff}#storeLine2[hidden],#storeTicker[hidden]{display:none}
  #storeTicker{max-width:100%;overflow:hidden;margin:10px auto 0;padding:8px 12px;background:#fff5cf;color:#4b3100;border-radius:20px;font-weight:800;white-space:nowrap}#storeTicker span{display:inline-block;min-width:100%;animation:storeTickerMove 18s linear infinite}#storeTicker[data-direction="ltr"] span{animation-direction:reverse}#storeTicker.ticker-paused span{animation-play-state:paused}@keyframes storeTickerMove{from{transform:translateX(100%)}to{transform:translateX(-100%)}}
  #inlineAdminUI dialog{border:0;border-radius:18px;width:min(96vw,760px);max-height:92vh;padding:0;box-shadow:0 20px 70px #001b3d66}#inlineAdminUI dialog::backdrop{background:#061a36bb}#inlineAdminUI .admin-card{padding:18px;overflow:auto;max-height:90vh;display:grid;gap:12px}#inlineAdminUI .field{display:grid;gap:6px}#inlineAdminUI .field>label{font-size:13px;font-weight:800}#inlineAdminUI input:not([type=checkbox]),#inlineAdminUI textarea,#inlineAdminUI select{width:100%;box-sizing:border-box;padding:11px;border:1px solid #cad8e8;border-radius:10px;font:inherit;background:#fff}#inlineAdminUI button{font:inherit}#inlineAdminUI .admin-actions{display:flex;gap:8px;flex-wrap:wrap}#inlineAdminUI .admin-actions button{flex:1;min-height:44px;border:0;border-radius:10px;padding:10px;background:#174c91;color:#fff;font-weight:800}#inlineAdminUI .admin-actions .secondary{background:#eaf2fc;color:#174c91}#inlineAdminUI h2,#inlineAdminUI h3{margin:4px 0;color:#174c91}`;
  const host=document.createElement("div");host.id="inlineAdminUI";
  host.innerHTML=`<button id="adminGear" type="button" aria-label="دخول الإدارة" title="دخول الإدارة">⚙</button>
  <dialog id="loginDialog"><form id="loginForm" class="admin-card"><h2>دخول الإدارة</h2><label class="field"><label for="loginPassword">كلمة مرور الإدارة</label><input id="loginPassword" type="password" required autocomplete="current-password"></label><p id="loginError" class="error"></p><div class="admin-actions"><button type="submit">دخول</button><button type="button" class="secondary" id="cancelLogin">إلغاء</button></div></form></dialog>
  <dialog id="adminDialog"><form id="adminForm" class="admin-card"><h2>إدارة العباسي ماركت</h2><h3>بيانات رأس الصفحة</h3>
  <label class="field"><label for="editName">اسم المتجر</label><input id="editName"></label><label class="field"><label for="editLogo">الشعار أو رابط الصورة</label><input id="editLogo"><img id="storeLogoPreview" hidden style="width:76px;height:76px;object-fit:contain"></label>
  <label class="field"><label for="editLogoFile">اختيار صورة الشعار</label><input id="editLogoFile" type="file" accept="image/jpeg,image/png,image/webp"><button type="button" id="uploadStoreLogo" class="secondary">رفع صورة الشعار</button></label>
  <label class="field"><label for="editSubtitle">السطر الأول تحت الاسم</label><input id="editSubtitle"></label><label class="field"><label for="editLine2">السطر الثاني (اختياري)</label><input id="editLine2"></label><label class="field"><label for="editLine3">السطر الثالث</label><input id="editLine3"></label>
  <label class="field"><label for="editTickerText">الشريط المتحرك (كل رسالة في سطر)</label><textarea id="editTickerText" rows="3"></textarea></label><label class="field"><label for="editTickerDirection">اتجاه الشريط</label><select id="editTickerDirection"><option value="rtl">من اليمين إلى اليسار</option><option value="ltr">من اليسار إلى اليمين</option></select></label><label><input id="editTickerPaused" type="checkbox"> إيقاف حركة الشريط</label>
  <label class="field"><label for="editColor">لون الأزرار</label><input id="editColor" type="color"></label><label class="field"><label for="editCustomLine">نص إضافي أسفل الأقسام</label><textarea id="editCustomLine" rows="2"></textarea></label>
  <h3>بيانات الدليفري</h3><label class="field"><label for="editDeliveryPhone">رقم الدليفري</label><input id="editDeliveryPhone" type="tel" inputmode="numeric" maxlength="11"></label><label class="field"><label for="editDeliveryMessage">رسالة واتساب الجاهزة</label><textarea id="editDeliveryMessage" rows="2"></textarea></label>
  <h3>المحافظ الثلاث</h3><p>كل سطر: اسم المحفظة | رقم الموبايل</p><textarea id="editWallets" rows="4"></textarea><h3>حسابات InstaPay الثلاثة</h3><p>كل سطر: الاسم | IPA | رابط رسمي (اختياري)</p><textarea id="editInstapay" rows="4"></textarea>
  <h3>الأقسام والمنتجات والعروض</h3><div id="buttonEditors" class="button-editors"></div><h3>تغيير كلمة مرور الإدارة</h3><label class="field"><label for="newPassword">كلمة المرور الجديدة</label><input id="newPassword" type="password" minlength="6"></label><button id="changePasswordButton" type="button" class="secondary">تغيير كلمة المرور</button>
  <div class="admin-actions"><button type="submit">حفظ كل التعديلات</button><button type="button" class="secondary" id="logoutButton">خروج من وضع التحكم</button></div></form></dialog>`;
  document.body.append(host);
  $("adminGear").addEventListener("click",()=>{if(isAdmin){renderEditors();openDialog("adminDialog");}else{if($("loginError"))$("loginError").textContent="";openDialog("loginDialog");}});
  $("cancelLogin").addEventListener("click",()=>closeDialog("loginDialog"));
}
function setupEvents() {
  ensureInlineAdminUI();
  $("loginForm")?.addEventListener("submit", login);

  $("adminForm")?.addEventListener("submit", event => {
    event.preventDefault();
    saveState();
  });

  $("changePasswordButton")?.addEventListener("click", changePassword);
  $("logoutButton")?.addEventListener("click", logout);

  $("loginDialog")?.addEventListener("click", event => {
    if (event.target === $("loginDialog")) closeDialog("loginDialog");
  });

  $("adminDialog")?.addEventListener("click", event => {
    if (event.target === $("adminDialog")) closeDialog("adminDialog");
  });
}

function startRefresh() {
  clearInterval(refreshTimer);

  refreshTimer = setInterval(async () => {
    if (isAdmin) return;

    try {
      const data = await api("/api/state");
      const updated = normalizeState(data.state || defaultState);

      if (JSON.stringify(updated) !== JSON.stringify(siteState)) {
        siteState = updated;
        render();
      }
    } catch {}
  }, 5000);
}


/* زر تثبيت الموقع */
let deferredInstallPrompt = null;

function setupInstallButton() {
  // تسجيل Service Worker ضروري لإتاحة تثبيت الموقع كتطبيق ويب.
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      const isAdminPage = location.pathname.startsWith("/admin/");
      const workerPath = isAdminPage ? "/admin/service-worker.js" : "/service-worker.js";
      const workerScope = isAdminPage ? "/admin/" : "/";
      navigator.serviceWorker.register(workerPath, { scope: workerScope }).catch(() => {});
    }, { once: true });
  }

  // إظهار زر التثبيت في صفحة العملاء وصفحة الإدارة كلٌّ باسم تطبيقه.
  const button = document.createElement("button");
  button.id = "installPageButton";
  button.type = "button";
  const isAdminPage = location.pathname.startsWith("/admin/");
  const installLabel = isAdminPage ? "تثبيت إدارة العباسي" : "تثبيت العباسي ماركت";
  button.innerHTML = '<span aria-hidden="true" style="font-size:16px;line-height:1">↓</span><span>' + installLabel + '</span>';
  button.setAttribute("aria-label", installLabel);
  button.style.cssText = [
    "position:fixed",
    "z-index:99990",
    "left:50%",
    "bottom:calc(12px + env(safe-area-inset-bottom))",
    "transform:translateX(-50%)",
    "display:flex",
    "align-items:center",
    "justify-content:center",
    "gap:7px",
    "width:154px",
    "min-height:42px",
    "padding:8px 14px",
    "border:0",
    "border-radius:12px",
    "background:#0755b5",
    "color:#fff",
    "font-family:inherit",
    "font-size:14px",
    "font-weight:800",
    "box-shadow:0 4px 14px #073b7b35",
    "cursor:pointer"
  ].join(";");
  document.body.append(button);

  const isInstalled = window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true;
  if (isInstalled) button.hidden = true;

  button.addEventListener("click", async () => {
    if (!deferredInstallPrompt) {
      const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) ||
        (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
      if (isIOS) {
        alert("لتثبيت العباسي ماركت على iPhone أو iPad:\n1- افتح رابط الموقع في متصفح Safari.\n2- اضغط زر مشاركة.\n3- اختر «إضافة إلى الشاشة الرئيسية».\n4- اضغط «إضافة».");
      } else {
        alert("لتثبيت العباسي ماركت:\nافتح الموقع في Google Chrome، ثم اضغط قائمة ⋮ واختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».");
      }
      return;
    }

    button.disabled = true;
    try {
      deferredInstallPrompt.prompt();
      const choice = await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      if (choice && choice.outcome === "accepted") {
        button.hidden = true;
        showToast("تم طلب تثبيت العباسي ماركت");
      }
    } catch {
      showToast("تعذر فتح نافذة التثبيت. حاول مرة أخرى من Chrome.");
    } finally {
      button.disabled = false;
    }
  });

  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    deferredInstallPrompt = event;
    if (!isInstalled) button.hidden = false;
  });

  window.addEventListener("appinstalled", () => {
    button.hidden = true;
    deferredInstallPrompt = null;
    showToast(isAdminPage ? "تم تثبيت إدارة العباسي بنجاح" : "تم تثبيت العباسي ماركت بنجاح");
  });
}



document.addEventListener("DOMContentLoaded", async () => {
  setupEvents();
  setupSectionPageHistory();
  setupInstallButton();
  await loadState();
  // لا نعرض طلب كلمة المرور تلقائياً؛ المستخدم يضغط زر لوحة التحكم أولاً.
  startRefresh();
});
