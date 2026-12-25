
const $ = (id) => document.getElementById(id);

let siteState = null;
let isAdmin = false;
let toastTimer = null;
let refreshTimer = null;

const DEFAULT_INSTAPAY_URL =
  "https://ipn.eg/S/ahmedakaram/instapay/5cphTb";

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
  wallets: [],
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

  result.wallets = Array.isArray(result.wallets)
    ? result.wallets
    : [];

  result.instapay = Array.isArray(result.instapay)
    ? result.instapay
    : [];

  if (result.instapay.length === 0) {
    result.instapay = structuredClone(defaultState.instapay);
  }

  return result;
}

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

    btn.className =
      `section-button ${buttonClasses[index] || ""}`;

    btn.style.setProperty(
      "--button-color",
      siteState.color || "#174c91"
    );

    btn.setAttribute(
      "aria-expanded",
      String(window.openSection === index)
    );

    btn.innerHTML =
      '<span class="symbol"></span><span class="section-title"></span><span class="arrow">⌄</span>';

    btn.querySelector(".symbol").textContent =
      section.icon || "●";

    btn.querySelector(".section-title").textContent =
      section.title || "قسم";

    btn.addEventListener("click", () => {
      window.openSection =
        window.openSection === index ? -1 : index;

      render();
    });

    wrap.append(btn);

    if (window.openSection === index) {
      const content = document.createElement("div");
      content.className = "section-content";

      if (section.text) {
        const p = document.createElement("p");
        p.textContent = section.text;
        content.append(p);
      }

      if (section.type === "vodafone") {
        renderVodafone(content);
      } else if (section.type === "instapay") {
        renderInstapay(content);
      }

      const items = document.createElement("div");
      items.className = "subitems";

      section.items.forEach(item => {
        items.append(renderItem(item));
      });

      content.append(items);
      wrap.append(content);
    }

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

function renderVodafone(host) {
  const wallets = siteState.wallets.filter(w => w.number);

  if (!wallets.length) {
    host.append(
      document.createTextNode("لا توجد محافظ مضافة حالياً.")
    );
    return;
  }

  const select = document.createElement("select");
  select.setAttribute("aria-label", "اختيار المحفظة");

  wallets.forEach((w, i) => {
    const option = document.createElement("option");
    option.value = String(i);
    option.textContent = `${w.name} — ${w.number}`;
    select.append(option);
  });

  const amount = document.createElement("input");
  amount.type = "number";
  amount.min = "1";
  amount.placeholder = "المبلغ بالجنيه";

  const row = document.createElement("div");
  row.className = "pay-row";
  row.append(select, amount);

  host.append(row);

  const selected = () => wallets[Number(select.value)];

  const copy = document.createElement("button");
  copy.className = "small-action";
  copy.textContent = "نسخ الرقم";

  copy.onclick = () => {
    navigator.clipboard.writeText(selected()?.number || "")
      .then(() => showToast("تم نسخ رقم المحفظة"))
      .catch(() => showToast("تعذر النسخ"));
  };

  const share = document.createElement("button");
  share.className = "small-action";
  share.textContent = "نسخ بيانات طلب الدفع";

  share.onclick = () => {
    const w = selected();

    const text =
      `فودافون كاش\nالمستفيد: ${w?.name || ""}\nالرقم: ${w?.number || ""}\nالمبلغ: ${amount.value || "غير محدد"} جنيه`;

    navigator.clipboard.writeText(text)
      .then(() => showToast("تم نسخ بيانات طلب الدفع"))
      .catch(() => showToast("تعذر النسخ"));
  };

  const dial = document.createElement("a");
  dial.className = "action-link";
  dial.href = "tel:*9*7%23";
  dial.textContent = "فتح شاشة الاتصال";

  host.append(copy, share, dial);
}

/* =========================================
   تصميم إنستا باي الجديد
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

  $("editWallets").value = siteState.wallets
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

  updated.wallets = $("editWallets").value
    .split("\n")
    .map(line => {
      const parts = line.split("|");

      return {
        name: (parts[0] || "").trim(),
        number: (parts[1] || "").trim()
      };
    })
    .filter(w => w.name || w.number);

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
    const updated = collectState();

    await api("/api/admin/state", {
      method: "PUT",
      body: JSON.stringify({ state: updated })
    });

    siteState = updated;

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
