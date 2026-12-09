
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const $ = (id) => document.getElementById(id);

const notice = $("notice");
const list = $("services");
const form = $("service-form");
const save = $("save");
const welcome = $("welcome");
const logout = $("logout");

const locationButton = $("save-location");
const gpsNotice = $("gps-notice");

let db = null;
let user = null;

function show(message, bad = false) {
  if (!notice) return;

  notice.textContent = message;
  notice.style.display = "block";
  notice.style.color = bad ? "#ffb5bd" : "#b8f5d2";
  notice.style.padding = "12px";
  notice.style.background = "#241d34";
  notice.style.borderRadius = "12px";
}

function showGPS(message, bad = false) {
  if (!gpsNotice) return;

  gpsNotice.textContent = message;
  gpsNotice.style.display = "block";
  gpsNotice.style.color = bad ? "#ffb5bd" : "#b8f5d2";
  gpsNotice.style.padding = "10px";
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[c]);
}

function showError(error) {
  console.error("Khadma DZ:", error);
  show(error?.message || "حدث خطأ غير معروف.", true);
}

async function loadServices() {
  if (!db || !user || !list) return;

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

  list.innerHTML = data.map((item) => {
    let status = "قيد المراجعة";

    if (item.status === "approved") {
      status = "مقبولة ومنشورة";
    } else if (item.status === "rejected") {
      status = "مرفوضة";
    }

    return `
      <div class="rowx">
        <strong>${escapeHtml(item.title)}</strong>
        <br>
        <span class="status">${status}</span>
      </div>
    `;
  }).join("");
}

// حفظ موقع الحرفي
async function saveMyLocation() {
  if (!db || !user) {
    showGPS("يلزم تسجيل الدخول أولاً.", true);
    return;
  }

  if (!navigator.geolocation) {
    showGPS("متصفحك لا يدعم تحديد الموقع.", true);
    return;
  }

  locationButton.disabled = true;
  locationButton.textContent = "جاري تحديد موقعك...";
  showGPS("اسمح للمتصفح بالوصول إلى موقعك.");

  navigator.geolocation.getCurrentPosition(
    async (position) => {
      try {
        const latitude = position.coords.latitude;
        const longitude = position.coords.longitude;

        const { error } = await db
          .from("profiles")
          .update({
            latitude: latitude,
            longitude: longitude
          })
          .eq("id", user.id);

        if (error) throw error;

        showGPS("تم حفظ موقعك بنجاح! سيظهر للزبائن القريبين منك.");

        locationButton.textContent = "📍 تم حفظ موقعي";

      } catch (error) {
        console.error("GPS save:", error);
        showGPS(
          error.message || "تعذر حفظ الموقع. حاول مرة أخرى.",
          true
        );
        locationButton.textContent = "📍 إعادة تحديد موقعي";
      } finally {
        locationButton.disabled = false;
      }
    },
    (error) => {
      let message = "تعذر تحديد موقعك.";

      if (error.code === 1) {
        message = "لم تسمح بالوصول إلى الموقع. فعّل إذن الموقع.";
      } else if (error.code === 2) {
        message = "تعذر العثور على موقعك. حاول في مكان آخر.";
      } else if (error.code === 3) {
        message = "انتهت مهلة تحديد الموقع. حاول مجدداً.";
      }

      showGPS(message, true);
      locationButton.disabled = false;
      locationButton.textContent = "📍 إعادة تحديد موقعي";
    },
    {
      enableHighAccuracy: true,
      timeout: 20000,
      maximumAge: 0
    }
  );
}

if (locationButton) {
  locationButton.addEventListener("click", saveMyLocation);
}

async function initialize() {
  try {
    if (!form || !list || !notice || !save) {
      throw new Error(
        "عناصر لوحة التحكم ناقصة. تحقق من ملف dashboard.html."
      );
    }

    const url = window.KHADMA_SUPABASE_URL;
    const key = window.KHADMA_SUPABASE_ANON_KEY;

    if (!url || !key) {
      throw new Error(
        "إعدادات Supabase غير موجودة. تحقق من supabase-config.js."
      );
    }

    db = createClient(url, key);

    show("جاري التحقق من الحساب...");

    const { data, error } = await db.auth.getSession();

    if (error) throw error;

    user = data?.session?.user;

    if (!user) {
      list.textContent = "يلزم تسجيل الدخول أولاً.";
      show("لم نجد جلسة دخول فعالة. سجّل الدخول من جديد.", true);

      const link = document.createElement("a");
      link.href = "auth.html";
      link.textContent = "العودة إلى صفحة الدخول";
      link.style.cssText =
        "display:inline-block;margin-top:10px;color:#c4a7ff;text-decoration:underline";

      list.appendChild(document.createElement("br"));
      list.appendChild(link);

      save.disabled = true;
      if (locationButton) locationButton.disabled = true;
      return;
    }

    const { data: profile, error: profileError } = await db
      .from("profiles")
      .select("full_name")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError) {
      console.warn("Profile:", profileError.message);
    }

    if (welcome) {
      welcome.textContent =
        "مرحبا " + (profile?.full_name || user.email || "بك");
    }

    const wilayaSelect = $("wilaya");
    const categorySelect = $("category");

    if (
      wilayaSelect &&
      wilayaSelect.options.length <= 1 &&
      typeof WILAYAS !== "undefined"
    ) {
      WILAYAS.forEach((wilaya, index) => {
        const option = document.createElement("option");
        option.value = wilaya;
        option.textContent = `${index + 1} - ${wilaya}`;
        wilayaSelect.appendChild(option);
      });
    }

    if (
      categorySelect &&
      categorySelect.options.length <= 1 &&
      typeof CATEGORIES !== "undefined"
    ) {
      CATEGORIES.forEach((category) => {
        const option = document.createElement("option");
        option.value = category.id;
        option.textContent =
          `${category.icon || ""} ${category.name || category.id}`;
        categorySelect.appendChild(option);
      });
    }

    await loadServices();

    show("حسابك جاهز. تقدر تضيف خدمتك الآن.");

  } catch (error) {
    showError(error);

    if (list) {
      list.textContent = "تعذر تحميل البيانات. راجع رسالة الخطأ.";
    }
  }
}

if (logout) {
  logout.addEventListener("click", async () => {
    try {
      logout.disabled = true;

      if (db) {
        const { error } = await db.auth.signOut();
        if (error) throw error;
      }

      window.location.href = "auth.html";

    } catch (error) {
      showError(error);
      logout.disabled = false;
    }
  });
}

if (form) {
  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!db || !user) {
      show("الحساب غير جاهز. أعد تسجيل الدخول.", true);
      return;
    }

    save.disabled = true;
    show("جاري إرسال الخدمة...");

    try {
      const values = new FormData(form);

      let imageUrl = null;
      const file = values.get("photo");

      if (file && file.size > 0) {
        if (file.size > 4 * 1024 * 1024) {
          throw new Error("الصورة لازم تكون أقل من 4MB.");
        }

        const extension =
          file.type === "image/png" ? "png" :
          file.type === "image/webp" ? "webp" : "jpg";

        const fileId =
          typeof crypto.randomUUID === "function"
            ? crypto.randomUUID()
            : Date.now() + "-" + Math.random().toString(36).slice(2);

        const path = `${user.id}/${fileId}.${extension}`;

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
        title: String(values.get("title") || "").trim(),
        category: String(values.get("category") || ""),
        wilaya: String(values.get("wilaya") || ""),
        commune: String(values.get("commune") || "").trim(),
        phone: String(values.get("phone") || "").trim(),
        experience: Number(values.get("experience") || 0),
        description: String(values.get("description") || "").trim(),
        image_url: imageUrl,
        status: "pending"
      };

      const { error } = await db
        .from("services")
        .insert(service);

      if (error) throw error;

      form.reset();

      show(
        "تم إرسال خدمتك بنجاح. ستظهر بعد مراجعتها وقبولها."
      );

      await loadServices();

    } catch (error) {
      showError(error);

    } finally {
      save.disabled = false;
    }
  });
}

initialize();
