
const $ = id => document.getElementById(id);

const els = {
  q: $("q"),
  wilaya: $("wilaya"),
  commune: $("commune"),
  category: $("category"),
  sort: $("sort"),
  results: $("results"),
  count: $("count"),
  empty: $("empty"),
  chips: $("chips")
};

const FAV_KEY = "khadma_favorites_v2";
let favorites = loadFavorites();
let showFavorites = false;
let PROVIDERS = [];
let loading = true;
let loadError = "";

function loadFavorites() {
  try { return JSON.parse(localStorage.getItem(FAV_KEY)) || []; }
  catch (e) { return []; }
}

function saveFavorites() {
  try { localStorage.setItem(FAV_KEY, JSON.stringify(favorites)); } catch (e) {}
}

function updateFavCount() {
  const counter = $("fav-count");
  if (counter) counter.textContent = favorites.length;
}

function safeText(value, fallback = "") {
  return value == null || value === "" ? fallback : String(value);
}

function normalizeCategory(value) {
  const raw = safeText(value).trim().toLowerCase();
  const found = CATEGORIES.find(c => c.id.toLowerCase() === raw || c.name.toLowerCase() === raw);
  return found ? found.id : raw;
}

function categoriesFor(provider) {
  return [...new Set((provider.services || []).map(s => normalizeCategory(s.category)).filter(Boolean))];
}

function categoryLabel(id) {
  const found = CATEGORIES.find(c => c.id === id);
  return found ? found.name : (id || "خدمات متنوعة");
}

function categoryIcon(id) {
  const found = CATEGORIES.find(c => c.id === id);
  return found ? found.icon : "🛠️";
}

function updateStats() {
  $("s-prov").textContent = PROVIDERS.length;
  $("s-cat").textContent = new Set(PROVIDERS.flatMap(categoriesFor)).size;
}

function populateFilters() {
  els.wilaya.innerHTML = '<option value="">كل الولايات</option>';
  WILAYAS.forEach((w, i) => {
    const option = document.createElement("option");
    option.value = w;
    option.textContent = String(i + 1).padStart(2, "0") + " - " + w;
    els.wilaya.appendChild(option);
  });

  els.category.innerHTML = '<option value="">كل الخدمات</option>';
  CATEGORIES.forEach(c => {
    const option = document.createElement("option");
    option.value = c.id;
    option.textContent = c.icon + " " + c.name;
    els.category.appendChild(option);
  });
}

function renderChips() {
  els.chips.innerHTML = "";
  const items = [{ id: "", name: "الكل", icon: "✦" }, ...CATEGORIES];

  items.forEach(c => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "chip" + (els.category.value === c.id ? " active" : "");
    button.textContent = c.icon + " " + c.name;
    button.addEventListener("click", () => {
      els.category.value = c.id;
      render();
    });
    els.chips.appendChild(button);
  });
}

function updateCommunes() {
  const wilaya = els.wilaya.value;
  const selected = els.commune.value;
  els.commune.innerHTML = '<option value="">كل البلديات</option>';

  const communes = [...new Set(PROVIDERS
    .filter(p => !wilaya || p.wilaya === wilaya)
    .map(p => p.commune)
    .filter(Boolean))].sort((a, b) => a.localeCompare(b, "ar"));

  communes.forEach(commune => {
    const option = document.createElement("option");
    option.value = commune;
    option.textContent = commune;
    els.commune.appendChild(option);
  });

  els.commune.disabled = communes.length === 0;
  if (communes.includes(selected)) els.commune.value = selected;
}

function cardHTML(provider) {
  const cats = categoriesFor(provider);
  const firstCategory = cats[0] || "";
  const servicesText = (provider.services || []).map(s => s.title).filter(Boolean).join("، ");
  const experience = provider.experience ? provider.experience + " سنوات خبرة" : "مقدم خدمة";
  const phone = (provider.services || []).find(s => s.phone)?.phone || "";
  const fav = favorites.includes(provider.id);
  const reviewsCount = typeof allReviews === "function" ? allReviews(provider).length : 0;
  const rating = typeof avgRating === "function" ? avgRating(provider) : 0;

  const categoryText = cats.length
    ? cats.map(categoryLabel).join("، ")
    : "ملف حرفي جديد";

  const contact = phone
    ? '<a class="btn wa" href="' + waLink({ phone }, "السلام عليكم، شفت ملفك في Khadma DZ وحبيت نستفسر على خدماتك.") + '" target="_blank" rel="noopener">واتساب ↗</a>'
    : "";

  return `<article class="card">
    <div class="card-top">
      <div class="cat-icon">${categoryIcon(firstCategory)}</div>
      <div class="card-title">
        <h3>${esc(provider.name)}</h3>
        <span class="badge">${esc(categoryText)}</span>
      </div>
      <span class="rating-pill ${reviewsCount ? "" : "none"}">${reviewsCount ? "★ " + rating.toFixed(1) + " (" + reviewsCount + ")" : "جديد"}</span>
      <button class="fav-btn ${fav ? "active" : ""}" type="button" data-fav="${esc(provider.id)}" aria-label="إضافة للمفضلة">${fav ? "♥" : "♡"}</button>
    </div>
    <div class="meta">
      <span>📍 ${esc(provider.wilaya || "غير محدد")} – ${esc(provider.commune || "غير محدد")}</span>
      <span>🧰 ${esc(experience)}</span>
    </div>
    <p class="bio">${esc(provider.bio || servicesText || "تصفح ملف الحرفي لمعرفة خدماته وأعماله.")}</p>
    <div class="card-actions">
      ${contact}
      <a class="btn ghost" href="profile.html?id=${encodeURIComponent(provider.id)}">ادخل للمتجر</a>
    </div>
  </article>`;
}

function render() {
  renderChips();

  if (loading) {
    els.count.textContent = "جاري تحميل الحرفيين...";
    els.results.innerHTML = "";
    els.empty.hidden = true;
    return;
  }

  if (loadError) {
    els.count.textContent = loadError;
    els.results.innerHTML = "";
    els.empty.hidden = true;
    return;
  }

  const query = els.q.value.trim().toLowerCase();

  let list = PROVIDERS.filter(provider => {
    if (els.wilaya.value && provider.wilaya !== els.wilaya.value) return false;
    if (els.commune.value && provider.commune !== els.commune.value) return false;
    if (els.category.value && !categoriesFor(provider).includes(els.category.value)) return false;
    if (showFavorites && !favorites.includes(provider.id)) return false;

    if (query) {
      const haystack = [
        provider.name,
        provider.bio,
        provider.wilaya,
        provider.commune,
        ...(provider.services || []).map(s => s.title),
        ...categoriesFor(provider).map(categoryLabel)
      ].join(" ").toLowerCase();

      if (!haystack.includes(query)) return false;
    }
    return true;
  });

  const sort = els.sort.value;
  list.sort((a, b) => {
    if (sort === "rating") return avgRating(b) - avgRating(a);
    if (sort === "exp") return (b.experience || 0) - (a.experience || 0);
    return a.name.localeCompare(b.name, "ar");
  });

  els.count.textContent = list.length + " حرفي" + (showFavorites ? " في المفضلة" : "");
  els.empty.hidden = list.length > 0;
  els.results.innerHTML = list.map(cardHTML).join("");
  updateFavCount();
}

async function loadProviders() {
  try {
    if (!window.supabase || !window.KHADMA_SUPABASE_URL || !window.KHADMA_SUPABASE_ANON_KEY) {
      throw new Error("Supabase configuration missing");
    }

    const client = window.supabase.createClient(
      window.KHADMA_SUPABASE_URL,
      window.KHADMA_SUPABASE_ANON_KEY
    );

    const [profilesResult, servicesResult] = await Promise.all([
      client.from("public_profiles")
        .select("id,full_name,wilaya,commune,created_at"),

      client.from("services")
        .select("id,user_id,title,category,wilaya,commune,phone,experience,description,image_url,status,created_at")
        .eq("status", "approved")
    ]);

    if (profilesResult.error) throw profilesResult.error;
    if (servicesResult.error) throw servicesResult.error;

    const servicesByUser = new Map();

    (servicesResult.data || []).forEach(service => {
      const list = servicesByUser.get(service.user_id) || [];
      list.push(service);
      servicesByUser.set(service.user_id, list);
    });

    PROVIDERS = (profilesResult.data || []).map(profile => {
      const services = servicesByUser.get(profile.id) || [];
      const firstService = services[0] || {};

      return {
        id: profile.id,
        name: profile.full_name || "حرفي في Khadma DZ",
        wilaya: firstService.wilaya || profile.wilaya || "",
        commune: firstService.commune || profile.commune || "",
        experience: Math.max(0, ...services.map(s => Number(s.experience) || 0)),
        bio: firstService.description || "",
        reviews: [],
        services
      };
    });

    updateStats();
    updateCommunes();
    loading = false;
    render();

  } catch (error) {
    console.error("Khadma DZ loading error:", error);
    loading = false;
    loadError = "ما قدرناش نحمّلو البيانات. تأكد من الاتصال بقاعدة البيانات وصلاحيات القراءة.";
    render();
  }
}

$("y").textContent = new Date().getFullYear();
populateFilters();
updateFavCount();

els.results.addEventListener("click", event => {
  const button = event.target.closest("[data-fav]");
  if (!button) return;

  const id = button.dataset.fav;
  favorites = favorites.includes(id)
    ? favorites.filter(item => item !== id)
    : [...favorites, id];

  saveFavorites();
  render();
});

$("favorites-toggle").addEventListener("click", () => {
  showFavorites = !showFavorites;
  $("favorites-toggle").innerHTML =
    (showFavorites ? "عرض الكل" : "♡ المفضلة") +
    " <span id='fav-count'>" + favorites.length + "</span>";
  render();
});

$("reset-search").addEventListener("click", () => {
  els.q.value = "";
  els.wilaya.value = "";
  els.commune.value = "";
  els.category.value = "";
  els.sort.value = "rating";
  showFavorites = false;
  updateCommunes();

  $("favorites-toggle").innerHTML =
    "♡ المفضلة <span id='fav-count'>" + favorites.length + "</span>";

  render();
});

els.wilaya.addEventListener("change", () => {
  els.commune.value = "";
  updateCommunes();
  render();
});

["input", "change"].forEach(eventName => {
  els.q.addEventListener(eventName, render);
  els.commune.addEventListener(eventName, render);
  els.category.addEventListener(eventName, render);
  els.sort.addEventListener(eventName, render);
});

$("filters").addEventListener("submit", event => event.preventDefault());

render();
loadProviders();
