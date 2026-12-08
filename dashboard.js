import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const $ = (id) => document.getElementById(id);
const notice = $("notice");
const list = $("services");
const form = $("service-form");
const save = $("save");
const welcome = $("welcome");
const logout = $("logout");

function show(message, bad = false) {
  if (notice) {
    notice.textContent = message;
    notice.style.display = "block";
    notice.style.color = bad ? "#ffb5bd" : "#b8f5d2";
    notice.style.padding = "12px";
    notice.style.background = "#241d34";
    notice.style.borderRadius = "12px";
  }
}
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[c]);
}
function fail(message) {
  show(message, true);
  if (list) list.textContent = "تعذر تحميل لوحة التحكم. راجع الرسالة أعلاه.";
  if (save) save.disabled = true;
}

try {
  if (!form || !list || !notice || !save) {
    throw new Error("بعض عناصر لوحة التحكم غير موجودة في dashboard.html. تأكد من نشر ملفات المشروع كاملة.");
  }

  const url = window.KHADMA_SUPABASE_URL;
  const key = window.KHADMA_SUPABASE_ANON_KEY;
  if (!url || !key || url.includes("YOUR_") || key.includes("YOUR_")) {
    throw new Error("إعدادات Supabase غير مكتملة في supabase-config.js.");
  }

  const db = createClient(url, key);
  const { data: sessionData, error: sessionError } = await db.auth.getSession();
  if (sessionError) throw sessionError;
  const user = sessionData?.session?.user;
  if (!user) {
    show("ما كاش جلسة دخول فعالة. ارجع لصفحة الدخول وسجّل الدخول من جديد.", true);
    list.textContent = "يلزم تسجيل الدخول أولاً.";
    save.disabled = true;
    const link = document.createElement("a");
    link.href = "auth.html";
    link.textContent = "العودة إلى صفحة الدخول";
    link.style.cssText = "display:inline-block;margin-top:10px;color:#c4a7ff;text-decoration:underline";
    list.appendChild(document.createElement("br"));
    list.appendChild(link);
    throw new Error("لم يتم العثور على جلسة مستخدم.");
  }

  const { data: profile, error: profileError } = await db
    .from("profiles").select("full_name").eq("id", user.id).maybeSingle();
  if (profileError) console.warn("تعذر تحميل الملف الشخصي:", profileError.message);
  if (welcome) welcome.textContent = "مرحبا " + (profile?.full_name || user.email || "بك");

  const wilayas = (typeof WILAYAS !== "undefined" && Array.isArray(WILAYAS)) ? WILAYAS : [];
  const categories = (typeof CATEGORIES !== "undefined" && Array.isArray(CATEGORIES)) ? CATEGORIES : [];
  const wilayaSelect = $("wilaya");
  const categorySelect = $("category");
  if (wilayaSelect && wilayaSelect.options.length <= 1) {
    wilayas.forEach((w, i) => {
      const option = document.createElement("option");
      option.value = w; option.textContent = `${i + 1} - ${w}`;
      wilayaSelect.appendChild(option);
    });
  }
  if (categorySelect && categorySelect.options.length <= 1) {
    categories.forEach((c) => {
      const option = document.createElement("option");
      option.value = c.id; option.textContent = `${c.icon || ""} ${c.name || c.id}`;
      categorySelect.appendChild(option);
    });
  }

  async function loadServices() {
    list.textContent = "جاري تحميل خدماتك...";
    const { data, error } = await db.from("services")
      .select("title,status,created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    if (error) throw error;
    if (!data?.length) {
      list.textContent = "ما زلت ما أضفت حتى خدمة.";
      return;
    }
    list.innerHTML = data.map((item) => {
      const status = item.status === "approved" ? "مقبولة ومنشورة" :
        item.status === "rejected" ? "مرفوضة" : "قيد المراجعة";
      return `<div class="rowx"><strong>${escapeHtml(item.title)}</strong><br><span class="status">${status}</span></div>`;
    }).join("");
  }

  logout?.addEventListener("click", async () => {
    logout.disabled = true;
    const { error } = await db.auth.signOut();
    if (error) show(error.message, true);
    else window.location.href = "auth.html";
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    save.disabled = true;
    try {
      const values = new FormData(form);
      let image_url = null;
      const file = values.get("photo");
      if (file && file.size) {
        if (file.size > 4 * 1024 * 1024) throw new Error("الصورة لازم تكون أقل من 4MB.");
        const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
        const path = `${user.id}/${crypto.randomUUID()}.${ext}`;
        const { error: uploadError } = await db.storage.from("provider-photos").upload(path, file, { contentType: file.type });
        if (uploadError) throw uploadError;
        image_url = db.storage.from("provider-photos").getPublicUrl(path).data.publicUrl;
      }
      const payload = {
        user_id: user.id,
        title: String(values.get("title") || "").trim(),
        category: String(values.get("category") || ""),
        wilaya: String(values.get("wilaya") || ""),
        commune: String(values.get("commune") || "").trim(),
        phone: String(values.get("phone") || "").trim(),
        experience: Number(values.get("experience") || 0),
        description: String(values.get("description") || "").trim(),
        image_url,
        status: "pending"
      };
      const { error: insertError } = await db.from("services").insert(payload);
      if (insertError) throw insertError;
      form.reset();
      show("وصلتنا خدمتك. تظهر للزوار بعد مراجعتها وقبولها.");
      await loadServices();
    } catch (error) {
      show(error.message || "تعذر إرسال الخدمة.", true);
    } finally {
      save.disabled = false;
    }
  });

  await loadServices();
} catch (error) {
  console.error("Khadma DZ dashboard error:", error);
  if (error?.message !== "لم يتم العثور على جلسة مستخدم.") fail(error?.message || "حدث خطأ غير معروف أثناء تشغيل لوحة التحكم.");
}
