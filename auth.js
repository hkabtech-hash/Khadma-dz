import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const url = window.KHADMA_SUPABASE_URL;
const key = window.KHADMA_SUPABASE_ANON_KEY;
const ready = Boolean(url && key && !url.includes("YOUR_") && !key.includes("YOUR_"));

const form = document.getElementById("form");
const extra = document.getElementById("extra");
const notice = document.getElementById("notice");
const submit = document.getElementById("submit");
const heading = document.getElementById("heading");
const signupTab = document.getElementById("signup-tab");
const loginTab = document.getElementById("login-tab");

let mode = "signup";
let db;

function show(message, bad = false) {
  notice.textContent = message;
  notice.style.color = bad ? "#ffb5bd" : "#b8f5d2";
  notice.classList.add("show");
}

function setMode(nextMode) {
  mode = nextMode;
  extra.hidden = mode === "login";
  extra.querySelectorAll("input, select").forEach((field) => {
    field.required = mode === "signup";
  });
  document.getElementById("password").autocomplete =
    mode === "signup" ? "new-password" : "current-password";
  heading.textContent = mode === "signup" ? "إنشاء حساب حرفي" : "تسجيل الدخول";
  submit.textContent = mode === "signup" ? "إنشاء الحساب" : "دخول";
  signupTab.classList.toggle("active", mode === "signup");
  loginTab.classList.toggle("active", mode === "login");
  notice.classList.remove("show");
}

signupTab.addEventListener("click", () => setMode("signup"));
loginTab.addEventListener("click", () => setMode("login"));

const wilayaSelect = document.getElementById("wilaya");
const wilayas = (typeof WILAYAS !== "undefined" && Array.isArray(WILAYAS))
  ? WILAYAS
  : (Array.isArray(window.WILAYAS) ? window.WILAYAS : []);

wilayas.forEach((wilaya, index) => {
  const option = document.createElement("option");
  option.value = wilaya;
  option.textContent = `${index + 1} - ${wilaya}`;
  wilayaSelect.appendChild(option);
});

if (!ready) {
  show("إعدادات Supabase غير مكتملة. تحقق من ملف supabase-config.js.", true);
  submit.disabled = true;
} else {
  try {
    db = createClient(url, key);
    const { data, error } = await db.auth.getSession();
    if (error) throw error;
    if (data.session) window.location.replace("dashboard.html");
  } catch (error) {
    show(`تعذر الاتصال بخدمة الحسابات: ${error.message || error}`, true);
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!db) {
    show("خدمة الحسابات غير جاهزة. حدّث الصفحة وحاول مجدداً.", true);
    return;
  }

  submit.disabled = true;
  const values = new FormData(form);
  const email = String(values.get("email") || "").trim();
  const password = String(values.get("password") || "");

  try {
    if (mode === "signup") {
      const profile = {
        full_name: String(values.get("full_name") || "").trim(),
        phone: String(values.get("phone") || "").trim(),
        wilaya: String(values.get("wilaya") || ""),
        commune: String(values.get("commune") || "").trim()
      };
      const { data, error } = await db.auth.signUp({
        email,
        password,
        options: {
          data: profile,
          emailRedirectTo: `${window.location.origin}/dashboard.html`
        }
      });
      if (error) throw error;
      if (data.session) {
        window.location.replace("dashboard.html");
      } else {
        show("تم إنشاء الحساب. افتح بريدك الإلكتروني واضغط رابط التأكيد، ثم سجّل الدخول.");
      }
    } else {
      const { error } = await db.auth.signInWithPassword({ email, password });
      if (error) throw error;
      window.location.replace("dashboard.html");
    }
  } catch (error) {
    show(error.message || "حدث خطأ، حاول مجدداً.", true);
  } finally {
    submit.disabled = false;
  }
});
