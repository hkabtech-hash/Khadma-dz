
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const notice = document.getElementById("notice");
const list = document.getElementById("services");
const form = document.getElementById("service-form");
const save = document.getElementById("save");
const welcome = document.getElementById("welcome");
const logout = document.getElementById("logout");

let db = null;
let user = null;

function say(message, bad = false) {
  notice.textContent = message;
  notice.style.color = bad ? "#ff8b98" : "#b8f5d2";
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function makeId() {
  return crypto.randomUUID
    ? crypto.randomUUID()
    : Date.now() + "-" + Math.random().toString(36).slice(2);
}

async function initialize() {
  try {
    if (!window.KHADMA_SUPABASE_URL ||
        !window.KHADMA_SUPABASE_ANON_KEY) {
      throw new Error("إعدادات Supabase غير موجودة.");
    }

    db = createClient(
      window.KHADMA_SUPABASE_URL,
      window.KHADMA_SUPABASE_ANON_KEY
    );

    say("جاري التحقق من الحساب...");

    const { data, error } = await db.auth.getSession();

    if (error) throw error;

    if (!data.session) {
      window.location.replace("auth.html");
      return;
    }

    user = data.session.user;

    welcome.textContent = "مرحبا " + (user.email || "بك");

    // تحميل معلومات الحرفي
    const { data: profile, error: profileError } = await db
      .from("profiles")
      .select("full_name")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError) {
      console.warn("Profile:", profileError.message);
    }

    if (profile?.full_name) {
      welcome.textContent = "مرحبا " + profile.full_name;
    }

    // تحميل الولايات
    const wilayaSelect = document.getElementById("wilaya");

    const wilayas =
      typeof WILAYAS !== "undefined" && Array.isArray(WILAYAS)
        ? WILAYAS
        : [];

    wilayas.forEach((wilaya, index) => {
      const option = document.createElement("option");
      option.value = wilaya;
      option.textContent = `${index + 1} - ${wilaya}`;
      wilayaSelect.appendChild(option);
    });

    // تحميل التخصصات
    const categorySelect = document.getElementById("category");

    const categories =
      typeof CATEGORIES !== "undefined" && Array.isArray(CATEGORIES)
        ? CATEGORIES
        : [];

    categories.forEach(category => {
      const option = document.createElement("option");
      option.value = category.id;
      option.textContent =
        (category.icon || "") + " " + category.name;
      categorySelect.appendChild(option);
    });

    await loadServices();

    say("حسابك جاهز. تقدر تضيف خدمتك الآن.");

  } catch (error) {
    console.error(error);
    say("حدث خطأ: " + (error.message || "تعذر تحميل لوحة التحكم."), true);
    list.textContent = "تعذر تحميل البيانات. راجع رسالة الخطأ أعلاه.";
  }
}

// تحميل الخدمات
async function loadServices() {
  list.textContent = "جاري تحميل خدماتك...";

  const { data, error } = await db
    .from("services")
    .select("title,status,created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) throw error;

  if (!data || data.length === 0) {
    list.textContent = "ما زلت ما أضفت حتى خدمة.";
    return;
  }

  list.innerHTML = data.map(service => {
    let status = "قيد المراجعة";

    if (service.status === "approved") {
      status = "مقبولة ومنشورة";
    } else if (service.status === "rejected") {
      status = "مرفوضة";
    }

    return `
      <div class="rowx">
        <strong>${escapeHtml(service.title)}</strong>
        <br>
        <span class="status">${status}</span>
      </div>
    `;
  }).join("");
}

// تسجيل الخروج
logout.addEventListener("click", async () => {
  try {
    logout.disabled = true;

    if (db) {
      const { error } = await db.auth.signOut();
      if (error) throw error;
    }

    window.location.replace("auth.html");

  } catch (error) {
    say("تعذر تسجيل الخروج: " + error.message, true);
    logout.disabled = false;
  }
});

// إضافة خدمة
form.addEventListener("submit", async event => {
  event.preventDefault();

  if (!db || !user) {
    say("الحساب غير جاهز. أعد تحميل الصفحة.", true);
    return;
  }

  save.disabled = true;
  say("جاري إرسال الخدمة...");

  try {
    const values = new FormData(form);
    let imageUrl = null;

    const file = values.get("photo");

    if (file && file.size > 0) {
      if (file.size > 4 * 1024 * 1024) {
        throw new Error("الصورة لازم تكون أقل من 4MB.");
      }

      const extension = file.type === "image/png"
        ? "png"
        : file.type === "image/webp"
          ? "webp"
          : "jpg";

      const path = `${user.id}/${makeId()}.${extension}`;

      const { error: uploadError } = await db.storage
        .from("provider-photos")
        .upload(path, file, {
          contentType: file.type,
          upsert: false
        });

      if (uploadError) throw uploadError;

      imageUrl = db.storage
        .from("provider-photos")
        .getPublicUrl(path).data.publicUrl;
    }

    const service = {
      user_id: user.id,
      title: String(values.get("title")).trim(),
      category: String(values.get("category")),
      wilaya: String(values.get("wilaya")),
      commune: String(values.get("commune")).trim(),
      phone: String(values.get("phone")).trim(),
      experience: Number(values.get("experience")),
      description: String(values.get("description")).trim(),
      image_url: imageUrl,
      status: "pending"
    };

    const { error } = await db
      .from("services")
      .insert(service);

    if (error) throw error;

    form.reset();

    say("تم إرسال خدمتك بنجاح. ستظهر بعد مراجعتها وقبولها.");

    await loadServices();

  } catch (error) {
    console.error(error);
    say("حدث خطأ: " + (error.message || "تعذر إرسال الخدمة."), true);
  } finally {
    save.disabled = false;
  }
});

// بدء تشغيل لوحة التحكم
initialize();
