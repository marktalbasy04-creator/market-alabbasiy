
const $ = (id) => document.getElementById(id);

let siteState = null;
let isAdmin = false;
let toastTimer = null;
let refreshTimer = null;

const DEFAULT_INSTAPAY_URL =
  "https://ipn.eg/S/ahmedakaram/instapay/5cphTb";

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
  sections: [
    { title: "عروض العباسي", icon: "🏷️", text: "", items: [] },
    { title: "القسم الثاني", icon: "⭐", text: "", items: [] },
    { title: "دليفري", icon: "🛵", text: "", items: [] },
    { title: "الموقع", icon: "🌐", text: "", items: [] },
    { title: "فودافون كاش", icon: "📱", type: "vodafone", text: "", items: [] },
    { title: "إنستا باي", icon: "IP", type: "instapay", text: "", items: [] }
  ],
  wallets: structuredClone(DEFAULT_VODAFONE_WALLETS),
  instapay: [
    {
      name: "العباسي ماركت",
      ipa: "ahmedakaram@instapay",
      url: DEFAULT_INSTAPAY_URL
    }
  ]
};

const buttonClasses = [
  "section-button--offers",
  "section-button--custom",
  "section-button--delivery",
  "section-button--site",
  "section-button--vodafone",
  "section-button--instapay"
];

function showToast(message) {
  const el = $("toast");
  if (!el) return;

  el.textContent = message;
  el.classList.add("show");

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    el.classList.remove("show");
  }, 5000);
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

  if (!res.ok) {
    throw new Error(data.error || "حدث خطأ في الاتصال");
  }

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

  if (typeof dialog.close === "function") {
    dialog.close();
  } else {
    dialog.style.display = "none";
  }
}

function normalizeState(state) {
  const result = {
    ...defaultState,
    ...(state || {})
  };

  result.customLine =
    typeof result.customLine === "string"
      ? result.customLine
      : "";

  result.sections = Array.isArray(result.sections)
    ? result.sections
    : structuredClone(defaultState.sections);

  while (result.sections.length < 6) {
    result.sections.push({
      title: "قسم جديد",
      icon: "🛍️",
      text: "",
      items: []
    });
  }

  result.sections = result.sections.slice(0, 6);

  result.sections.forEach(section => {
    if (!Array.isArray(section.items)) {
      section.items = [];
    }
  });

  const updateButton = (index, title, icon, type) => {
    const section = result.sections[index];

    section.title = title;
    section.icon = icon;

    if (type) section.type = type;
  };

  updateButton(0, "عروض العباسي", "🏷️");
  updateButton(2, "دليفري", "🛵");
  updateButton(3, "الموقع", "🌐");
  updateButton(4, "فودافون كاش", "📱", "vodafone");
  updateButton(5, "إنستا باي", "IP", "instapay");

  // إصلاح المحافظ: الاحتفاظ بالمحافظ الصحيحة
  // واستخدام المحافظ الافتراضية إذا كانت القائمة فارغة أو غير صالحة.
  const savedWallets = Array.isArray(result.wallets)
    ? result.wallets
        .filter(w => w && typeof w === "object")
        .map(w => ({
          name: String(w.name || "").trim(),
          number: String(w.number || "").replace(/\s/g, "")
        }))
        .filter(w => w.name && /^01\d{9}$/.test(w.number))
    : [];

  result.wallets = savedWallets.length
    ? savedWallets
    : structuredClone(DEFAULT_VODAFONE_WALLETS);

  result.instapay = Array.isArray(result.instapay)
    ? result.instapay
    : [];

  if (result.instapay.length === 0) {
    result.instapay = structuredClone(defaultState.instapay);
  }

  return result;
}

/* =========================================
   تصميم صفحة عرض الأقسام بكامل الشاشة
   ========================================= */

function addSectionPageStyles() {
  if (document.getElementById("section-page-styles")) return;

  const style = document.createElement("style");
  style.id = "section-page-styles";

  style.textContent = `
    .section-page-overlay {
      position: fixed;
      inset: 0;
      z-index: 99999;
      width: 100%;
      height: 100%;
      height: 100dvh;
      overflow-y: auto;
      overflow-x: hidden;
      box-sizing: border-box;
      background: #f4f7fc;
      direction: rtl;
      animation: sectionPageIn .25s ease;
      -webkit-overflow-scrolling: touch;
    }

    @keyframes sectionPageIn {
      from {
        opacity: 0;
        transform: translateY(15px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }

    .section-page-header {
      position: sticky;
      top: 0;
      z-index: 5;
      min-height: 76px;
      box-sizing: border-box;
      display: flex;
      align-items: center;
      gap: 14px;
      padding: 12px 18px;
      background: linear-gradient(135deg,#06377f,#0756b5);
      color: #fff;
      box-shadow: 0 4px 18px rgba(0,30,80,.18);
    }

    .section-page-back {
      width: 45px;
      height: 45px;
      flex-shrink: 0;
      border: 1px solid rgba(255,255,255,.3);
      border-radius: 14px;
      background: rgba(255,255,255,.15);
      color: #fff;
      font-size: 25px;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .section-page-heading {
      flex: 1;
      min-width: 0;
    }

    .section-page-heading h2 {
      margin: 0;
      font-size: 19px;
      font-weight: 800;
      color: #fff;
    }

    .section-page-heading p {
      margin: 5px 0 0;
      color: rgba(255,255,255,.8);
      font-size: 12px;
    }

    .section-page-body {
      width: 100%;
      max-width: 850px;
      box-sizing: border-box;
      margin: 0 auto;
      padding: 20px 16px 45px;
    }

    .section-page-description {
      background: #fff;
      border: 1px solid #e7edf6;
      border-radius: 18px;
      padding: 17px;
      margin-bottom: 18px;
      color: #26364c;
      font-size: 15px;
      line-height: 1.9;
      overflow-wrap: anywhere;
      box-shadow: 0 5px 18px rgba(20,50,90,.05);
    }

    .section-page-body .section-content {
      display: block;
      width: 100%;
      max-width: 100%;
      box-sizing: border-box;
      padding: 0;
      margin: 0;
      border: 0;
      border-radius: 0;
      background: transparent;
      box-shadow: none;
      animation: none;
    }

    .section-page-body .section-content::before {
      display: none;
    }

    .section-page-body .subitems {
      display: grid;
      grid-template-columns: repeat(2,minmax(0,1fr));
      gap: 14px;
      width: 100%;
      margin-top: 16px;
    }

    .section-page-body .subitem {
      width: 100%;
      min-width: 0;
      box-sizing: border-box;
      padding: 15px;
      border: 1px solid #e6edf6;
      border-radius: 17px;
      background: #fff;
      box-shadow: 0 5px 18px rgba(20,50,90,.06);
      overflow: hidden;
    }

    .section-page-body .subitem p {
      color: #26364c;
      line-height: 1.9;
      overflow-wrap: anywhere;
    }

    .section-page-body .subitem img {
      display: block;
      width: 100%;
      max-width: 100%;
      height: auto;
      max-height: 420px;
      object-fit: contain;
      border-radius: 12px;
      margin: 8px auto;
    }

    .section-page-body .action-link,
    .section-page-body .small-action {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 45px;
      box-sizing: border-box;
      padding: 10px 16px;
      border-radius: 12px;
      text-decoration: none;
      font-weight: 700;
      cursor: pointer;
    }

    .section-page-body .pay-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      width: 100%;
      margin-bottom: 14px;
    }

    .section-page-body input,
    .section-page-body select {
      width: 100%;
      min-width: 0;
      min-height: 48px;
      box-sizing: border-box;
      border: 1px solid #dce5f0;
      border-radius: 12px;
      padding: 10px 12px;
      background: #fff;
      font-size: 15px;
    }

    .section-page-empty {
      padding: 25px 15px;
      border: 1px dashed #cbd7e8;
      border-radius: 16px;
      background: #fff;
      color: #64748b;
      text-align: center;
      line-height: 1.8;
    }

    @media (max-width: 560px) {
      .section-page-header {
        min-height: 68px;
        padding: 10px 13px;
      }

      .section-page-heading h2 {
        font-size: 17px;
      }

      .section-page-body {
        padding: 15px 12px 35px;
      }

      .section-page-body .subitems {
        grid-template-columns: 1fr;
        gap: 12px;
      }

      .section-page-body .pay-row {
        grid-template-columns: 1fr;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .section-page-overlay {
        animation: none;
      }
    }
  `;

  document.head.append(style);
}

function closeSectionPage() {
  const page = document.getElementById("sectionPageOverlay");

  if (page) {
    page.remove();
  }

  document.body.style.overflow = "";
}

function openSectionPage(index) {
  if (!siteState || !siteState.sections[index]) return;

  closeSectionPage();
  addSectionPageStyles();

  const section = siteState.sections[index];

  const overlay = document.createElement("div");
  overlay.id = "sectionPageOverlay";
  overlay.className = "section-page-overlay";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", section.title || "تفاصيل القسم");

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

  if (section.text) {
    const description = document.createElement("div");
    description.className = "section-page-description";
    description.textContent = section.text;
    body.append(description);
  }

  const content = document.createElement("div");
  content.className = "section-content";

  if (section.type === "vodafone") {
    renderVodafone(content);
  } else if (section.type === "instapay") {
    renderInstapay(content);
  }

  const items = document.createElement("div");
  items.className = "subitems";

  (section.items || []).forEach(item => {
    items.append(renderItem(item));
  });

  content.append(items);

  const hasPayment = section.type === "vodafone" ||
    section.type === "instapay";

  if (
    !section.text &&
    !section.items?.length &&
    !hasPayment
  ) {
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

  overlay.addEventListener("click", event => {
    if (event.target === overlay) {
      closeSectionPage();
    }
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

/* =========================================
   عرض الصفحة الرئيسية والأزرار
   ========================================= */

function render() {
  if (!siteState) return;

  document.title = siteState.name || "المحل";

  if ($("storeName")) {
    $("storeName").textContent = siteState.name || "";
  }

  if ($("storeSubtitle")) {
    $("storeSubtitle").textContent = siteState.subtitle || "";
  }

  if ($("footerName")) {
    $("footerName").textContent = siteState.name || "";
  }

  const customLine = $("customLine");

  if (customLine) {
    customLine.textContent = siteState.customLine || "";
    customLine.hidden = !siteState.customLine;
  }

  const logo = $("logoMark");

  if (logo) {
    logo.innerHTML = "";

    if (/^https?:\/\//i.test(siteState.logo || "")) {
      const img = document.createElement("img");
      img.src = siteState.logo;
      img.alt = "شعار المحل";
      logo.append(img);
    } else {
      logo.textContent = siteState.logo || "م";
    }
  }

  const sections = $("sections");
  if (!sections) return;

  sections.innerHTML = "";

  siteState.sections.forEach((section, index) => {
    const wrap = document.createElement("div");

    const btn = document.createElement("button");

    btn.type = "button";
    btn.className =
      `section-button ${buttonClasses[index] || ""}`;

    btn.style.setProperty(
      "--button-color",
      siteState.color || "#174c91"
    );

    btn.setAttribute("aria-expanded", "false");

    btn.innerHTML =
      '<span class="symbol"></span><span class="section-title"></span><span class="arrow">⌄</span>';

    btn.querySelector(".symbol").textContent =
      section.icon || "●";

    btn.querySelector(".section-title").textContent =
      section.title || "قسم";

    btn.addEventListener("click", () => {
      openSectionPage(index);
    });

    wrap.append(btn);
    sections.append(wrap);
  });
}

function renderItem(item) {
  const box = document.createElement("div");
  box.className = "subitem";

  if (item.text) {
    const p = document.createElement("p");
    p.textContent = item.text;
    box.append(p);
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

/* =========================================
   فودافون كاش - المحافظ الثلاثة والتحويل
   ========================================= */

function renderVodafone(host) {
  // التأكد من وجود محافظ صحيحة قبل عرض القائمة.
  const savedWallets = Array.isArray(siteState?.wallets)
    ? siteState.wallets.filter(
        w => w && w.name && /^01\d{9}$/.test(
          String(w.number || "").replace(/\s/g, "")
        )
      )
    : [];

  const wallets = savedWallets.length
    ? savedWallets
    : structuredClone(DEFAULT_VODAFONE_WALLETS);

  const card = document.createElement("div");

  card.style.cssText = `
    width:100%;
    box-sizing:border-box;
    padding:18px;
    margin:12px 0;
    border-radius:20px;
    background:linear-gradient(145deg,#fff,#fff5f5);
    border:1px solid #f4dada;
    box-shadow:0 7px 22px rgba(190,30,45,.08);
    direction:rtl;
    text-align:right;
  `;

  const heading = document.createElement("h3");
  heading.textContent = "الدفع عبر فودافون كاش";

  heading.style.cssText = `
    margin:0 0 8px;
    color:#c82032;
    font-size:19px;
    font-weight:800;
  `;

  const description = document.createElement("p");
  description.textContent = "اختر المحفظة التي تريد التحويل إليها";

  description.style.cssText = `
    margin:0 0 15px;
    color:#687386;
    font-size:13px;
    line-height:1.8;
  `;

  const walletLabel = document.createElement("label");
  walletLabel.textContent = "اختر اسم صاحب المحفظة";

  walletLabel.style.cssText = `
    display:block;
    margin-bottom:6px;
    color:#344054;
    font-size:14px;
    font-weight:700;
  `;

  const select = document.createElement("select");

  select.setAttribute("aria-label", "اختيار محفظة فودافون كاش");

  select.style.cssText = `
    width:100%;
    min-height:52px;
    box-sizing:border-box;
    padding:10px 13px;
    border:1px solid #e6caca;
    border-radius:13px;
    background:#fff;
    color:#26364c;
    font-size:16px;
    font-weight:700;
    margin-bottom:12px;
  `;

  wallets.forEach((wallet, index) => {
    const option = document.createElement("option");
    option.value = String(index);
    option.textContent = wallet.name;
    select.append(option);
  });

  const numberBox = document.createElement("div");

  numberBox.style.cssText = `
    padding:12px 14px;
    margin-bottom:15px;
    border-radius:13px;
    background:#fff;
    border:1px solid #f0dddd;
  `;

  const numberLabel = document.createElement("div");
  numberLabel.textContent = "رقم المحفظة";

  numberLabel.style.cssText = `
    color:#87909d;
    font-size:12px;
    margin-bottom:5px;
  `;

  const numberValue = document.createElement("div");

  numberValue.dir = "ltr";
  numberValue.style.cssText = `
    color:#b51e2e;
    font-size:19px;
    font-weight:800;
    text-align:right;
    letter-spacing:1px;
  `;

  numberBox.append(numberLabel, numberValue);

  const amountLabel = document.createElement("label");
  amountLabel.textContent = "اكتب المبلغ المراد تحويله بالجنيه";

  amountLabel.style.cssText = `
    display:block;
    margin-bottom:6px;
    color:#344054;
    font-size:14px;
    font-weight:700;
  `;

  const amount = document.createElement("input");

  amount.type = "number";
  amount.min = "1";
  amount.step = "0.01";
  amount.inputMode = "decimal";
  amount.placeholder = "مثال: 100";

  amount.style.cssText = `
    width:100%;
    min-height:53px;
    box-sizing:border-box;
    padding:12px 14px;
    border:1px solid #e6caca;
    border-radius:13px;
    background:#fff;
    color:#26364c;
    font-size:18px;
    font-weight:700;
    margin-bottom:15px;
  `;

  const copyButton = document.createElement("button");

  copyButton.type = "button";
  copyButton.className = "small-action";
  copyButton.textContent = "نسخ كود التحويل";

  copyButton.style.cssText = `
    width:100%;
    min-height:50px;
    margin-bottom:10px;
    border:1px solid #c82032;
    border-radius:13px;
    background:#fff;
    color:#c82032;
    font-size:15px;
    font-weight:800;
    cursor:pointer;
  `;

  const dialButton = document.createElement("a");

  dialButton.className = "action-link";
  dialButton.textContent = "فتح كود التحويل في الاتصال";

  dialButton.style.cssText = `
    display:flex;
    width:100%;
    min-height:53px;
    box-sizing:border-box;
    align-items:center;
    justify-content:center;
    margin-bottom:12px;
    border:0;
    border-radius:13px;
    background:linear-gradient(135deg,#e60023,#b90020);
    color:#fff;
    font-size:15px;
    font-weight:800;
    text-decoration:none;
    box-shadow:0 5px 13px rgba(190,20,40,.18);
  `;

  const note = document.createElement("p");

  note.textContent =
    "سيتم فتح لوحة الاتصال بالكود جاهزاً. راجع الرقم والمبلغ، ثم اضغط اتصال وأكمل خطوات التأكيد بنفسك.";

  note.style.cssText = `
    margin:5px 0 0;
    color:#777f8d;
    font-size:12px;
    line-height:1.9;
    text-align:center;
  `;

  function selectedWallet() {
    return wallets[Number(select.value)];
  }

  function getTransferCode() {
    const wallet = selectedWallet();
    const enteredAmount = amount.value.trim();

    if (!wallet || !wallet.number) {
      showToast("اختر المحفظة أولاً");
      return "";
    }

    if (
      !enteredAmount ||
      !Number.isFinite(Number(enteredAmount)) ||
      Number(enteredAmount) <= 0
    ) {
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
    const wallet = selectedWallet();

    numberValue.textContent = wallet?.number || "";

    dialButton.removeAttribute("href");
    dialButton.style.opacity = ".65";
  }

  select.addEventListener("change", updateWallet);

  amount.addEventListener("input", () => {
    dialButton.removeAttribute("href");
    dialButton.style.opacity = ".65";
  });

  copyButton.addEventListener("click", async () => {
    const code = getTransferCode();

    if (!code) return;

    const wallet = selectedWallet();

    const details =
      `فودافون كاش\n` +
      `المستفيد: ${wallet.name}\n` +
      `رقم المحفظة: ${wallet.number}\n` +
      `المبلغ: ${amount.value} جنيه\n` +
      `كود التحويل: ${code}`;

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

    const dialCode = code.replace("#", "%23");

    dialButton.href = `tel:${dialCode}`;
  });

  updateWallet();

  card.append(
    heading,
    description,
    walletLabel,
    select,
    numberBox,
    amountLabel,
    amount,
    copyButton,
    dialButton,
    note
  );

  host.append(card);
}

/* =========================================
   تصميم إنستا باي - بدون تغيير
   ========================================= */

function renderInstapay(host) {
  const accounts = siteState.instapay.filter(
    a => a.ipa || a.url
  );

  const card = document.createElement("div");

  card.style.cssText = `
    width:100%;
    box-sizing:border-box;
    margin:14px 0;
    padding:18px;
    border-radius:22px;
    background:linear-gradient(145deg,#ffffff,#f4f0ff);
    border:1px solid #e7dcff;
    box-shadow:0 8px 25px rgba(91,45,145,.10);
    direction:rtl;
    text-align:right;
    animation:instaAppear .3s ease;
  `;

  const style = document.createElement("style");

  style.textContent = `
    @keyframes instaAppear {
      from { opacity:0; transform:translateY(-10px); }
      to { opacity:1; transform:translateY(0); }
    }

    .insta-input {
      width:100%;
      box-sizing:border-box;
      min-height:48px;
      border:1px solid #e3d9f5;
      border-radius:13px;
      padding:11px 13px;
      background:#fff;
      color:#27203a;
      font-size:15px;
      outline:none;
      margin-top:8px;
    }

    .insta-input:focus {
      border-color:#7137bd;
      box-shadow:0 0 0 3px rgba(113,55,189,.10);
    }

    .insta-main-btn {
      display:flex;
      justify-content:center;
      align-items:center;
      width:100%;
      min-height:50px;
      box-sizing:border-box;
      border:0;
      border-radius:14px;
      background:linear-gradient(135deg,#7137bd,#4b168c);
      color:#fff;
      font-size:15px;
      font-weight:700;
      text-decoration:none;
      margin-top:13px;
      cursor:pointer;
      box-shadow:0 6px 15px rgba(91,35,151,.20);
    }

    .insta-copy-btn {
      min-height:44px;
      padding:9px 12px;
      border:1px solid #ded0f3;
      border-radius:12px;
      background:#fff;
      color:#57269a;
      font-weight:700;
      font-size:13px;
      cursor:pointer;
    }

    .insta-account-box {
      background:#fff;
      border:1px solid #e9e0f5;
      border-radius:14px;
      padding:13px;
      margin-top:12px;
    }
  `;

  card.append(style);

  const header = document.createElement("div");

  header.style.cssText = `
    display:flex;
    align-items:center;
    gap:12px;
    margin-bottom:16px;
  `;

  const logo = document.createElement("div");

  logo.textContent = "IP";
  logo.style.cssText = `
    width:48px;
    height:48px;
    flex-shrink:0;
    display:flex;
    align-items:center;
    justify-content:center;
    border-radius:15px;
    background:linear-gradient(135deg,#7137bd,#4b168c);
    color:white;
    font-size:19px;
    font-weight:900;
    box-shadow:0 5px 12px rgba(91,35,151,.20);
  `;

  const heading = document.createElement("div");

  const title = document.createElement("div");
  title.textContent = "الدفع عبر إنستا باي";

  title.style.cssText = `
    color:#38205b;
    font-size:17px;
    font-weight:800;
  `;

  const subtitle = document.createElement("div");
  subtitle.textContent = "ادفع بسهولة وأمان";

  subtitle.style.cssText = `
    color:#88799e;
    font-size:12px;
    margin-top:4px;
  `;

  heading.append(title, subtitle);
  header.append(logo, heading);
  card.append(header);

  if (!accounts.length) {
    const message = document.createElement("p");
    message.textContent = "لا توجد حسابات إنستا باي مضافة حالياً.";
    message.style.color = "#665477";
    card.append(message);
    host.append(card);
    return;
  }

  const label = document.createElement("label");
  label.textContent = "اختر حساب الدفع";

  label.style.cssText = `
    display:block;
    color:#514064;
    font-size:13px;
    font-weight:700;
    margin-bottom:5px;
  `;

  const select = document.createElement("select");
  select.className = "insta-input";
  select.setAttribute("aria-label", "اختيار حساب إنستا باي");

  accounts.forEach((account, index) => {
    const option = document.createElement("option");

    option.value = String(index);
    option.textContent =
      `${account.name || "الحساب"} — ${account.ipa || ""}`;

    select.append(option);
  });

  card.append(label, select);

  const accountBox = document.createElement("div");
  accountBox.className = "insta-account-box";

  const accountTitle = document.createElement("div");
  accountTitle.textContent = "عنوان الدفع IPA";

  accountTitle.style.cssText = `
    color:#8a7b9d;
    font-size:12px;
    margin-bottom:7px;
  `;

  const accountValue = document.createElement("div");

  accountValue.dir = "ltr";
  accountValue.style.cssText = `
    color:#452174;
    font-size:16px;
    font-weight:800;
    overflow-wrap:anywhere;
    text-align:left;
  `;

  const copyAccount = document.createElement("button");
  copyAccount.type = "button";
  copyAccount.className = "insta-copy-btn";
  copyAccount.textContent = "نسخ عنوان الدفع";

  copyAccount.style.marginTop = "12px";

  accountBox.append(
    accountTitle,
    accountValue,
    copyAccount
  );

  card.append(accountBox);

  const amountLabel = document.createElement("label");
  amountLabel.textContent = "المبلغ المراد تحويله";

  amountLabel.style.cssText = `
    display:block;
    color:#514064;
    font-size:13px;
    font-weight:700;
    margin-top:16px;
  `;

  const amount = document.createElement("input");
  amount.className = "insta-input";
  amount.type = "number";
  amount.min = "1";
  amount.step = "0.01";
  amount.placeholder = "اكتب المبلغ بالجنيه";

  card.append(amountLabel, amount);

  const copyDetails = document.createElement("button");
  copyDetails.type = "button";
  copyDetails.className = "insta-copy-btn";
  copyDetails.textContent = "نسخ بيانات التحويل";

  copyDetails.style.cssText = `
    width:100%;
    margin-top:12px;
  `;

  const open = document.createElement("a");
  open.className = "insta-main-btn";
  open.target = "_blank";
  open.rel = "noopener noreferrer";
  open.textContent = "فتح رابط الدفع ←";

  const note = document.createElement("div");

  note.textContent =
    "راجع اسم المستفيد والمبلغ داخل تطبيق إنستا باي قبل تأكيد التحويل.";

  note.style.cssText = `
    color:#88799e;
    font-size:11px;
    line-height:1.8;
    text-align:center;
    margin-top:12px;
  `;

  function selected() {
    return accounts[Number(select.value)];
  }

  function updateAccount() {
    const account = selected();

    accountValue.textContent = account?.ipa || "لا يوجد عنوان دفع";

    let validUrl = "";

    try {
      const parsed = new URL((account?.url || "").trim());

      if (parsed.protocol === "https:") {
        validUrl = parsed.href;
      }
    } catch {}

    if (validUrl) {
      open.href = validUrl;
      open.style.opacity = "1";
      open.style.pointerEvents = "auto";
      open.removeAttribute("aria-disabled");
    } else {
      open.removeAttribute("href");
      open.style.opacity = ".55";
      open.style.pointerEvents = "none";
      open.setAttribute("aria-disabled", "true");
    }
  }

  async function copyText(text, successMessage) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const temporary = document.createElement("textarea");
        temporary.value = text;
        temporary.style.position = "fixed";
        temporary.style.opacity = "0";
        document.body.append(temporary);
        temporary.select();

        const copied = document.execCommand("copy");
        temporary.remove();

        if (!copied) throw new Error("تعذر النسخ");
      }

      showToast(successMessage);
    } catch {
      showToast("تعذر النسخ، حاول مرة أخرى");
    }
  }

  copyAccount.addEventListener("click", () => {
    const account = selected();

    copyText(
      account?.ipa || "",
      "تم نسخ عنوان إنستا باي"
    );
  });

  copyDetails.addEventListener("click", () => {
    const account = selected();

    const details =
      `إنستا باي\n` +
      `المستفيد: ${account?.name || ""}\n` +
      `عنوان الدفع: ${account?.ipa || ""}\n` +
      `المبلغ: ${amount.value || "غير محدد"} جنيه`;

    copyText(details, "تم نسخ بيانات التحويل");
  });

  select.addEventListener("change", updateAccount);

  updateAccount();

  card.append(copyDetails, open, note);
  host.append(card);
}

/* =========================================
   نهاية تصميم إنستا باي
   ========================================= */

function renderEditors() {
  $("editName").value = siteState.name || "";
  $("editLogo").value = siteState.logo || "";
  $("editSubtitle").value = siteState.subtitle || "";
  $("editColor").value = siteState.color || "#174c91";

  if ($("editCustomLine")) {
    $("editCustomLine").value =
      siteState.customLine || "";
  }

  // ضمان عرض المحافظ الافتراضية في لوحة التحكم أيضاً.
  const editorWallets = Array.isArray(siteState.wallets)
    ? siteState.wallets
    : [];

  $("editWallets").value = editorWallets
    .map(w => `${w.name} | ${w.number}`)
    .join("\n");

  $("editInstapay").value = siteState.instapay
    .map(a => `${a.name} | ${a.ipa} | ${a.url || ""}`)
    .join("\n");

  $("buttonEditors").innerHTML = "";

  siteState.sections.forEach((s, i) => {
    const box = document.createElement("div");
    box.className = "edit-section";

    const h = document.createElement("h4");
    h.textContent = `الزر ${i + 1}`;
    box.append(h);

    const title = document.createElement("input");
    title.placeholder = "اسم الزر";
    title.value = s.title || "";
    title.dataset.field = "title";

    const icon = document.createElement("input");
    icon.placeholder = "رمز أو إيموجي";
    icon.value = s.icon || "";
    icon.dataset.field = "icon";

    const type = document.createElement("select");

    type.innerHTML =
      '<option value="">قسم عادي</option><option value="vodafone">فودافون كاش</option><option value="instapay">إنستا باي</option>';

    type.value = s.type || "";
    type.dataset.field = "type";

    const textArea = document.createElement("textarea");

    textArea.placeholder = "وصف القسم";
    textArea.value = s.text || "";
    textArea.dataset.field = "text";

    const items = document.createElement("textarea");

    items.rows = 5;
    items.placeholder = "محتوى القسم بصيغة JSON";
    items.value = JSON.stringify(s.items || [], null, 2);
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
        let currentItems = JSON.parse(items.value || "[]");

        if (!Array.isArray(currentItems)) {
          throw new Error("محتوى القسم غير صحيح");
        }

        for (const file of files) {
          if (
            !["image/jpeg", "image/png", "image/webp"]
              .includes(file.type)
          ) {
            throw new Error(
              "اختر صور JPG أو PNG أو WEBP فقط"
            );
          }

          if (file.size > 4 * 1024 * 1024) {
            throw new Error(
              "حجم الصورة أكبر من 4 ميجابايت"
            );
          }

          const image = await new Promise((resolve, reject) => {
            const reader = new FileReader();

            reader.onload = () => resolve(reader.result);
            reader.onerror = () =>
              reject(new Error("تعذرت قراءة الصورة"));

            reader.readAsDataURL(file);
          });

          const result = await api("/api/admin/upload", {
            method: "POST",
            body: JSON.stringify({ image })
          });

          if (!result.url) {
            throw new Error("لم يرجع الخادم رابط الصورة");
          }

          currentItems.push({
            text: "",
            image: result.url,
            alt: file.name
          });
        }

        items.value = JSON.stringify(currentItems, null, 2);
        fileInput.value = "";

        showToast("تم رفع الصور. اضغط حفظ التعديلات");

      } catch (err) {
        showToast(err.message);

      } finally {
        uploadButton.disabled = false;
        uploadButton.textContent = "رفع الصور للقسم";
      }
    });

    box.append(
      title,
      icon,
      type,
      textArea,
      items,
      fileLabel,
      fileInput,
      uploadButton
    );

    $("buttonEditors").append(box);
  });
}

function collectState() {
  const updated = {
    ...siteState,

    name: $("editName").value.trim(),
    logo: $("editLogo").value.trim(),
    subtitle: $("editSubtitle").value.trim(),
    color: $("editColor").value,

    customLine: $("editCustomLine")
      ? $("editCustomLine").value.trim()
      : siteState.customLine || ""
  };

  // لا تسمح بحفظ قائمة محافظ فارغة أو أرقام غير صحيحة.
  const enteredWallets = $("editWallets").value
    .split("\n")
    .map(line => {
      const parts = line.split("|");

      return {
        name: (parts[0] || "").trim(),
        number: (parts[1] || "").replace(/\s/g, "").trim()
      };
    })
    .filter(w => w.name && /^01\d{9}$/.test(w.number));

  updated.wallets = enteredWallets.length
    ? enteredWallets
    : structuredClone(DEFAULT_VODAFONE_WALLETS);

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

  updated.sections = [];

  document.querySelectorAll(".edit-section").forEach((box, i) => {
    const get = field =>
      box.querySelector(`[data-field="${field}"]`);

    let items;

    try {
      items = JSON.parse(get("items").value || "[]");
    } catch {
      throw new Error(
        `صيغة محتوى الزر ${i + 1} غير صحيحة`
      );
    }

    if (!Array.isArray(items)) {
      throw new Error(
        `محتوى الزر ${i + 1} يجب أن يكون قائمة`
      );
    }

    updated.sections.push({
      title: get("title").value.trim(),
      icon: get("icon").value.trim(),
      type: get("type").value,
      text: get("text").value.trim(),
      items
    });
  });

  return updated;
}

async function saveState() {
  try {
    // تطبيع البيانات قبل إرسالها للخادم وبعد الحفظ.
    const updated = normalizeState(collectState());

    await api("/api/admin/state", {
      method: "PUT",
      body: JSON.stringify({ state: updated })
    });

    siteState = normalizeState(updated);

    render();

    showToast("تم حفظ التعديلات بنجاح");

  } catch (error) {
    showToast(error.message);
  }
}

async function loadState() {
  try {
    const data = await api("/api/state");

    siteState = normalizeState(
      data.state || defaultState
    );

    render();

  } catch (error) {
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
    if ($("loginError")) {
      $("loginError").textContent = error.message;
    } else {
      showToast(error.message);
    }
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
    await api("/api/logout", {
      method: "POST"
    });

    isAdmin = false;

    closeDialog("adminDialog");

    showToast("تم تسجيل الخروج");

  } catch (error) {
    showToast(error.message);
  }
}

function setupEvents() {
  $("brandButton")?.addEventListener("click", () => {
    if (isAdmin) {
      renderEditors();
      openDialog("adminDialog");
    } else {
      if ($("loginError")) {
        $("loginError").textContent = "";
      }

      openDialog("loginDialog");
    }
  });

  $("loginForm")?.addEventListener("submit", login);

  $("adminForm")?.addEventListener("submit", event => {
    event.preventDefault();
    saveState();
  });

  $("changePasswordButton")?.addEventListener(
    "click",
    changePassword
  );

  $("logoutButton")?.addEventListener(
    "click",
    logout
  );

  $("loginDialog")?.addEventListener("click", event => {
    if (event.target === $("loginDialog")) {
      closeDialog("loginDialog");
    }
  });

  $("adminDialog")?.addEventListener("click", event => {
    if (event.target === $("adminDialog")) {
      closeDialog("adminDialog");
    }
  });
}

function startRefresh() {
  clearInterval(refreshTimer);

  refreshTimer = setInterval(async () => {
    if (isAdmin) return;

    try {
      const data = await api("/api/state");

      const updated = normalizeState(
        data.state || defaultState
      );

      if (
        JSON.stringify(updated) !==
        JSON.stringify(siteState)
      ) {
        siteState = updated;
        render();
      }

    } catch {}
  }, 5000);
}

document.addEventListener("DOMContentLoaded", async () => {
  setupEvents();

  await loadState();

  startRefresh();
});
