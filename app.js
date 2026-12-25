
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

  // إضافة حساب إنستا باي الافتراضي إذا لم توجد حسابات محفوظة.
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

function renderInstapay(host) {
  const accounts = siteState.instapay.filter(
    a => a.ipa || a.url
  );

  if (!accounts.length) {
    host.append(
      document.createTextNode("لا توجد حسابات إنستا باي مضافة.")
    );
    return;
  }

  const select = document.createElement("select");

  select.setAttribute(
    "aria-label",
    "اختيار حساب إنستا باي"
  );

  accounts.forEach((a, i) => {
    const option = document.createElement("option");

    option.value = String(i);
    option.textContent =
      `${a.name || "الحساب"} — ${a.ipa || ""}`;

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

  const selected = () => accounts[Number(select.value)];

  const copy = document.createElement("button");

  copy.className = "small-action";
  copy.textContent = "نسخ بيانات إنستا باي";

  copy.onclick = () => {
    const a = selected();

    const text =
      `إنستا باي\n${a?.name || ""}\n${a?.ipa || ""}\nالمبلغ: ${amount.value || "غير محدد"} جنيه`;

    navigator.clipboard.writeText(text)
      .then(() => showToast("تم نسخ بيانات إنستا باي"))
      .catch(() => showToast("تعذر النسخ"));
  };

  host.append(copy);

  const open = document.createElement("a");

  open.className = "action-link";
  open.textContent = "فتح تطبيق إنستا باي";
  open.target = "_blank";
  open.rel = "noopener noreferrer";

  function updateLink() {
    const url = (selected()?.url || "").trim();

    let validUrl = "";

    try {
      const parsed = new URL(url);

      if (parsed.protocol === "https:") {
        validUrl = parsed.href;
      }
    } catch {}

    open.href = validUrl || "#";

    open.textContent = validUrl
      ? "فتح تطبيق إنستا باي وإرسال الأموال"
      : "أضف رابط الدفع من لوحة التحكم";

    open.setAttribute(
      "aria-disabled",
      String(!validUrl)
    );

    open.style.pointerEvents = validUrl ? "auto" : "none";
    open.style.opacity = validUrl ? "1" : "0.6";
  }

  select.addEventListener("change", updateLink);

  updateLink();

  host.append(open);
}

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
