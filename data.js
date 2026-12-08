// ===== بيانات المنصة =====
// ملاحظة: هاذي بيانات تجريبية. بدّل الأرقام والأسماء بالحقيقية.
// أرقام الواتساب بالصيغة الدولية بلا + ولا 0 في الأول: 213 + الرقم (مثال: 213550123456)

const WILAYAS = [
  "أدرار","الشلف","الأغواط","أم البواقي","باتنة","بجاية","بسكرة","بشار","البليدة","البويرة",
  "تمنراست","تبسة","تلمسان","تيارت","تيزي وزو","الجزائر","الجلفة","جيجل","سطيف","سعيدة",
  "سكيكدة","سيدي بلعباس","عنابة","قالمة","قسنطينة","المدية","مستغانم","المسيلة","معسكر","ورقلة",
  "وهران","البيض","إيليزي","برج بوعريريج","بومرداس","الطارف","تندوف","تيسمسيلت","الوادي","خنشلة",
  "سوق أهراس","تيبازة","ميلة","عين الدفلى","النعامة","عين تموشنت","غرداية","غليزان","تيميمون",
  "برج باجي مختار","أولاد جلال","بني عباس","عين صالح","عين قزام","تقرت","جانت","المغير","المنيعة"
];

const CATEGORIES = [
  { id: "electrician", name: "كهربائي", icon: "⚡" },
  { id: "mechanic", name: "ميكانيكي", icon: "🔧" },
  { id: "designer", name: "مصمم", icon: "🎨" },
  { id: "phone", name: "مصلح هواتف", icon: "📱" },
  { id: "delivery", name: "توصيل", icon: "🚚" },
  { id: "plumber", name: "سباك", icon: "🚰" },
  { id: "painter", name: "دهّان", icon: "🖌️" },
  { id: "carpenter", name: "نجار", icon: "🪚" }
];

const PROVIDERS = [
  {
    id: 1, name: "كريم بن علي", category: "electrician", wilaya: "الجزائر", commune: "باب الزوار",
    phone: "213550000001", experience: 8,
    bio: "كهربائي منزلي وصناعي: تركيب وصيانة، لوحات كهربائية، إنارة. نتنقل لكامل العاصمة.",
    reviews: [
      { name: "ياسين", rating: 5, text: "خدمة نظيفة وسريعة، ربي يبارك." },
      { name: "أمينة", rating: 4, text: "محترف ومتفاهم في السعر." }
    ]
  },
  {
    id: 2, name: "ورشة الأمين للميكانيك", category: "mechanic", wilaya: "وهران", commune: "السانيا",
    phone: "213550000002", experience: 12,
    bio: "صيانة عامة، فرامل، محرك، تشخيص إلكتروني لكل أنواع السيارات.",
    reviews: [{ name: "حمزة", rating: 5, text: "عرف المشكل من أول مرة وصلحها بسعر معقول." }]
  },
  {
    id: 3, name: "سارة للتصميم", category: "designer", wilaya: "قسنطينة", commune: "الخروب",
    phone: "213550000003", experience: 5,
    bio: "تصميم شعارات، بطاقات، منشورات سوشيال ميديا، وهوية بصرية كاملة.",
    reviews: [
      { name: "نبيل", rating: 5, text: "تصميم احترافي وسلمتلي الخدمة في الوقت." },
      { name: "ليلى", rating: 5, text: "ذوق راقي، نوصي بيها." }
    ]
  },
  {
    id: 4, name: "فون كلينيك", category: "phone", wilaya: "سطيف", commune: "سطيف",
    phone: "213550000004", experience: 6,
    bio: "تبديل شاشات وبطاريات، إصلاح الماذربورد، فك الحماية. ضمان على القطع.",
    reviews: [{ name: "رياض", rating: 4, text: "خدمة مليحة وسريعة." }]
  },
  {
    id: 5, name: "سريع للتوصيل", category: "delivery", wilaya: "الجزائر", commune: "بئر مراد رايس",
    phone: "213550000005", experience: 3,
    bio: "توصيل طرود ووجبات داخل العاصمة في نفس اليوم.",
    reviews: [{ name: "مريم", rating: 4, text: "وصلني الطلب في الوقت." }]
  },
  {
    id: 6, name: "عمي صالح للسباكة", category: "plumber", wilaya: "تيزي وزو", commune: "تيزي وزو",
    phone: "213550000006", experience: 20,
    bio: "تسربات، تركيب حمامات ومطابخ، تسخين مركزي.",
    reviews: [
      { name: "فارس", rating: 5, text: "خبرة كبيرة وخدمة مضمونة." },
      { name: "سميرة", rating: 5, text: "جا في نفس اليوم." }
    ]
  },
  {
    id: 7, name: "لمسة للدهان", category: "painter", wilaya: "وهران", commune: "بئر الجير",
    phone: "213550000007", experience: 7,
    bio: "دهن داخلي وخارجي، ديكورات جبس، ورق جدران.",
    reviews: []
  },
  {
    id: 8, name: "نجارة الأصالة", category: "carpenter", wilaya: "باتنة", commune: "باتنة",
    phone: "213550000008", experience: 15,
    bio: "مطابخ، غرف نوم، أبواب ونوافذ خشب حسب الطلب.",
    reviews: [{ name: "عبد الله", rating: 5, text: "شغل متقن وسعر مناسب." }]
  }
];

// ===== دوال مشتركة =====
const LS_KEY = "khadma_reviews_v1";

function esc(s) {
  const d = document.createElement("div");
  d.textContent = String(s);
  return d.innerHTML;
}

function getLocalReviews() {
  try { return JSON.parse(localStorage.getItem(LS_KEY)) || {}; } catch (e) { return {}; }
}

function allReviews(p) {
  const local = getLocalReviews()[p.id] || [];
  return [...local, ...p.reviews];
}

function addReview(id, review) {
  const data = getLocalReviews();
  data[id] = data[id] || [];
  data[id].unshift(review);
  try { localStorage.setItem(LS_KEY, JSON.stringify(data)); } catch (e) {}
}

function avgRating(p) {
  const r = allReviews(p);
  if (!r.length) return 0;
  return r.reduce((a, b) => a + b.rating, 0) / r.length;
}

function stars(n) {
  const full = Math.round(n);
  return "★".repeat(full) + "☆".repeat(5 - full);
}

function catOf(id) {
  return CATEGORIES.find(c => c.id === id) || { name: id, icon: "🛠️" };
}

function waLink(p, msg) {
  const text = msg || "السلام عليكم، شفت ملفك في Khadma DZ وحبيت نستفسر على خدماتك.";
  return "https://wa.me/" + p.phone + "?text=" + encodeURIComponent(text);
}
