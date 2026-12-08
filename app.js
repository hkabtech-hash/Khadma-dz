const $ = id => document.getElementById(id);
const els = {
  q: $("q"), wilaya: $("wilaya"), commune: $("commune"),
  category: $("category"), sort: $("sort"),
  results: $("results"), count: $("count"), empty: $("empty"), chips: $("chips")
};

$("y").textContent = new Date().getFullYear();
$("s-prov").textContent = PROVIDERS.length;
$("s-cat").textContent = CATEGORIES.length;

// تعبئة القوائم
WILAYAS.forEach((w, i) => {
  const o = document.createElement("option");
  o.value = w;
  o.textContent = String(i + 1).padStart(2, "0") + " - " + w;
  els.wilaya.appendChild(o);
});
CATEGORIES.forEach(c => {
  const o = document.createElement("option");
  o.value = c.id;
  o.textContent = c.icon + " " + c.name;
  els.category.appendChild(o);
});

// أزرار سريعة للخدمات
function renderChips() {
  els.chips.innerHTML = "";
  const all = document.createElement("button");
  all.type = "button";
  all.className = "chip" + (els.category.value === "" ? " active" : "");
  all.textContent = "الكل";
  all.onclick = () => { els.category.value = ""; render(); };
  els.chips.appendChild(all);
  CATEGORIES.forEach(c => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "chip" + (els.category.value === c.id ? " active" : "");
    b.textContent = c.icon + " " + c.name;
    b.onclick = () => { els.category.value = c.id; render(); };
    els.chips.appendChild(b);
  });
}

// البلديات حسب الولاية المختارة (من البيانات المتوفرة)
function updateCommunes() {
  const w = els.wilaya.value;
  els.commune.innerHTML = '<option value="">كل البلديات</option>';
  if (!w) { els.commune.disabled = true; return; }
  const communes = [...new Set(PROVIDERS.filter(p => p.wilaya === w).map(p => p.commune))];
  communes.forEach(c => {
    const o = document.createElement("option");
    o.value = c; o.textContent = c;
    els.commune.appendChild(o);
  });
  els.commune.disabled = communes.length === 0;
}

function render() {
  renderChips();
  const q = els.q.value.trim().toLowerCase();
  let list = PROVIDERS.filter(p => {
    if (els.wilaya.value && p.wilaya !== els.wilaya.value) return false;
    if (els.commune.value && p.commune !== els.commune.value) return false;
    if (els.category.value && p.category !== els.category.value) return false;
    if (q) {
      const hay = (p.name + " " + p.bio + " " + catOf(p.category).name + " " + p.wilaya + " " + p.commune).toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const s = els.sort.value;
  list.sort((a, b) => {
    if (s === "rating") return avgRating(b) - avgRating(a);
    if (s === "exp") return b.experience - a.experience;
    return a.name.localeCompare(b.name, "ar");
  });

  els.count.textContent = list.length + " نتيجة";
  els.empty.hidden = list.length > 0;
  els.results.innerHTML = list.map(cardHTML).join("");
}

function cardHTML(p) {
  const c = catOf(p.category);
  const avg = avgRating(p);
  const n = allReviews(p).length;
  return `
  <article class="card">
    <div class="card-top">
      <div class="cat-icon">${c.icon}</div>
      <div>
        <h3>${esc(p.name)}</h3>
        <span class="badge">${esc(c.name)}</span>
      </div>
      ${n ? `<span class="rating-pill">★ ${avg.toFixed(1)} (${n})</span>` : `<span class="rating-pill none">جديد</span>`}
    </div>
    <div class="meta">
      <span>📍 ${esc(p.wilaya)} – ${esc(p.commune)}</span>
      <span>🧰 ${esc(p.experience)} سنوات خبرة</span>
    </div>
    <p class="bio">${esc(p.bio)}</p>
    <div class="card-actions">
      <a class="btn wa" href="${waLink(p)}" target="_blank" rel="noopener">واتساب</a>
      <a class="btn ghost" href="profile.html?id=${p.id}">الملف الشخصي</a>
    </div>
  </article>`;
}

els.wilaya.addEventListener("change", () => { updateCommunes(); render(); });
["input", "change"].forEach(ev => {
  els.q.addEventListener(ev, render);
  els.commune.addEventListener(ev, render);
  els.category.addEventListener(ev, render);
  els.sort.addEventListener(ev, render);
});
$("filters").addEventListener("submit", e => e.preventDefault());

render();
