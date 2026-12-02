export const CARD_BRANDS = [
  { key: "Lidl", color: "#0050AA", text: "#FFFFFF", group: "Магазини" },
  { key: "Kaufland", color: "#E10915", text: "#FFFFFF", group: "Магазини" },
  { key: "Billa", color: "#FFE500", text: "#C8102E", group: "Магазини" },
  { key: "Fantastico", color: "#E30613", text: "#FFFFFF", group: "Магазини" },
  { key: "T Market", color: "#00843D", text: "#FFFFFF", group: "Магазини" },
  { key: "CBA", color: "#D71920", text: "#FFFFFF", group: "Магазини" },
  { key: "Metro", color: "#002D72", text: "#FFE500", group: "Магазини" },
  { key: "dm", color: "#1E3C8C", text: "#FFFFFF", group: "Дрогерии и аптеки" },
  {
    key: "Lilly",
    color: "#E5007E",
    text: "#FFFFFF",
    group: "Дрогерии и аптеки",
  },
  {
    key: "Sopharmacy",
    color: "#00A651",
    text: "#FFFFFF",
    group: "Дрогерии и аптеки",
  },
  {
    key: "Subra",
    color: "#E30613",
    text: "#FFFFFF",
    group: "Дрогерии и аптеки",
  },
  { key: "Shell", color: "#FFD500", text: "#DD1D21", group: "Бензиностанции" },
  { key: "OMV", color: "#00205B", text: "#FFFFFF", group: "Бензиностанции" },
  { key: "Lukoil", color: "#D2232A", text: "#FFFFFF", group: "Бензиностанции" },
  { key: "EKO", color: "#0067B1", text: "#FFFFFF", group: "Бензиностанции" },
  { key: "Petrol", color: "#009FE3", text: "#FFFFFF", group: "Бензиностанции" },
  {
    key: "Rompetrol",
    color: "#003DA5",
    text: "#FFFFFF",
    group: "Бензиностанции",
  },
  {
    key: "Multisport",
    color: "#1B1B1B",
    text: "#FFFFFF",
    group: "Спорт и други",
  },
  {
    key: "Decathlon",
    color: "#0082C3",
    text: "#FFFFFF",
    group: "Спорт и други",
  },
  {
    key: "Technopolis",
    color: "#E30613",
    text: "#FFFFFF",
    group: "Спорт и други",
  },
  {
    key: "Praktiker",
    color: "#FFD100",
    text: "#003A70",
    group: "Спорт и други",
  },
  { key: "Jumbo", color: "#E30613", text: "#FFFFFF", group: "Спорт и други" },
  { key: "IKEA", color: "#0058A3", text: "#FFDB00", group: "Спорт и други" },
  { key: "H&M", color: "#E50010", text: "#FFFFFF", group: "Спорт и други" },
  {
    key: "Cinema City",
    color: "#E2001A",
    text: "#FFFFFF",
    group: "Спорт и други",
  },
];

const CUSTOM_COLORS = [
  "#1E5EFF",
  "#5B3E96",
  "#B4531F",
  "#1F6F8B",
  "#8B1E3F",
  "#2F4858",
  "#6A7B1F",
];

export const brandOf = (key) => {
  const k = String(key || "")
    .trim()
    .toLowerCase();
  const known = CARD_BRANDS.find((b) => b.key.toLowerCase() === k);
  if (known) return known;
  let h = 0;
  for (const ch of k) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return {
    key: key || "Карта",
    color: CUSTOM_COLORS[h % CUSTOM_COLORS.length],
    text: "#FFFFFF",
    custom: true,
  };
};

export const detectBrand = (text) => {
  const t = String(text || "").toLowerCase();

  if (!t) return null;

  return CARD_BRANDS.find((b) => t.includes(b.key.toLowerCase()))?.key ?? null;
};

export const money = (n) => `${Number(n || 0).toFixed(2)} €`;

export const formatDate = (iso) => {
  if (!iso) return "";

  const [y, m, d] = iso.slice(0, 10).split("-");

  return `${d}.${m}.${y}`;
};

export const CATEGORIES = [
  { key: "food", icon: "🥦", label: "Храна", color: "#1F6F5C" },
  { key: "drinks", icon: "🥤", label: "Напитки", color: "#3B82A0" },
  { key: "household", icon: "🧴", label: "Домакинство", color: "#8A6BB8" },
  { key: "fuel", icon: "⛽", label: "Гориво", color: "#E8A33D" },
  { key: "health", icon: "💊", label: "Здраве", color: "#C2412D" },
  { key: "clothes", icon: "👕", label: "Дрехи", color: "#D16BA5" },
  { key: "tech", icon: "💻", label: "Техника", color: "#4B5563" },
  { key: "other", icon: "📦", label: "Други", color: "#9CA3AF" },
];

export const categoryOf = (key) =>
  CATEGORIES.find((c) => c.key === key) ?? CATEGORIES.at(-1);

export const greeting = () => {
  const h = new Date().getHours();

  return h < 11 ? "Добро утро" : h < 18 ? "Добър ден" : "Добър вечер";
};

export const toISODate = (d) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
};

export const monthStart = (d = new Date()) =>
  toISODate(new Date(d.getFullYear(), d.getMonth(), 1));
