export type Locale = "en" | "zh-Hant";

export const THEME_NAMES_ZH: Record<string, string> = {
  "aerospace-defense": "航太與國防",
  "ai-infrastructure": "AI 算力與基建",
  "ai-software": "AI 軟件與應用",
  banks: "銀行",
  biotechnology: "生物科技",
  "capital-markets": "資本市場與券商",
  "clean-energy-solar": "潔淨能源與太陽能",
  "cloud-enterprise-software": "雲端與企業軟件",
  "industrial-metals-mining": "銅、鋼鐵與礦業",
  "crypto-digital-assets": "加密貨幣與數碼資產",
  cybersecurity: "網絡安全",
  "data-centers-power": "數據中心與 AI 電力",
  "utilities-grid": "電力公用與電網",
  "ev-autonomy": "電動車與自動駕駛",
  "fintech-payments": "金融科技與支付",
  "precious-metals": "黃金與白銀礦業",
  "healthcare-medtech": "醫療保健與器材",
  "homebuilders-reits": "建商與房地產",
  "industrial-machinery": "工業機械",
  "infrastructure-industrials": "基建與電力設備",
  insurance: "保險",
  "internet-media": "互聯網與數碼媒體",
  "memory-storage": "記憶體與儲存",
  "nuclear-uranium": "核能與鈾礦",
  "oil-gas": "石油與天然氣",
  "oil-services-midstream": "油服與中游管道",
  "optical-networking": "光通訊與 AI 網絡",
  pharmaceuticals: "製藥",
  "quantum-computing": "量子運算",
  "restaurants-consumer": "餐飲與消費必需品",
  "retail-ecommerce": "零售與電商",
  "robotics-automation": "機械人與自動化",
  semiconductors: "半導體",
  "shipping-freight": "航運與貨運",
  "space-drones": "太空與無人機",
  "travel-leisure": "旅遊、航空與休閒",
};

export function getThemeDisplayName(id: string, fallbackName: string, locale: Locale): string {
  if (locale === "zh-Hant") {
    return THEME_NAMES_ZH[id] ?? fallbackName;
  }
  return fallbackName;
}

export function formatSessionDateLocale(dateStr: string, locale: Locale): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return dateStr;
  const date = new Date(Date.UTC(y, m - 1, d));
  if (locale === "zh-Hant") {
    return `${y}年${m}月${d}日`;
  }
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function formatHktUpdated(isoStr: string, locale: Locale): string {
  const date = new Date(isoStr);
  if (Number.isNaN(date.getTime())) return "";
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Hong_Kong",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);

  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  const monthNum = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Hong_Kong",
    month: "numeric",
  }).format(date);
  const hourRaw = get("hour");
  const hour = hourRaw === "24" ? "00" : hourRaw;
  const time = `${hour}:${get("minute")} HKT`;

  if (locale === "zh-Hant") {
    return `${monthNum}月${get("day")}日 ${time}`;
  }
  return `${get("month")} ${get("day")}, ${time}`;
}

export const UI_COPY = {
  en: {
    searchTrigger: "Search ticker or theme",
    searchPlaceholder: "Jump to ticker, company, or theme...",
    overview: "Overview",
    table: "Table",
    all: "All",
    biotechHidden: "Biotech hidden",
    biotechShown: "Biotech shown",
    refresh: "Refresh",
    updating: "Updating...",
    themesAdvancing: (up: number, total: number) => `${up} of ${total} themes advancing`,
    upShort: "up",
    themeCol: "Theme",
    weeklyRankCol: "1W Rank",
    weeklyRankLabel: (rank: number, total: number) => `1W Rank #${rank} / ${total}`,
    participationCol: "Participation",
    dollarVolCol: "Dollar Vol",
    strongestCol: "Strongest Stock",
    stockCol: "Stock",
    priceCol: "Price",
    avgDollarVolCol: "Avg $ Vol",
    adrCol: "ADR",
    advancingDetail: (up: number, total: number) => `${up} of ${total} advancing`,
    copyList: "Copy list",
    close: "Close",
    copiedToast: (count: number, name: string) => `Copied ${count} symbols from ${name}`,
    noMatchingLiquidity: "No stocks match the current liquidity filter.",
    alsoIn: "Also in",
    stocksGroup: "Stocks",
    themesGroup: "Themes",
    leadingThemes: (tf: string) => `Leading Themes (${tf})`,
    noSearchResults: "No matching stock or theme found.",
  },
  "zh-Hant": {
    searchTrigger: "搜尋代號或主題",
    searchPlaceholder: "輸入股票代號、公司名或主題...",
    overview: "總覽",
    table: "列表",
    all: "全部",
    biotechHidden: "生技已隱藏",
    biotechShown: "生技已顯示",
    refresh: "更新",
    updating: "更新中...",
    themesAdvancing: (up: number, total: number) => `${up} / ${total} 個主題上升`,
    upShort: "升",
    themeCol: "主題",
    weeklyRankCol: "週排",
    weeklyRankLabel: (rank: number, total: number) => `週排 #${rank} / ${total}`,
    participationCol: "參與度",
    dollarVolCol: "成交額",
    strongestCol: "最強個股",
    stockCol: "個股",
    priceCol: "股價",
    avgDollarVolCol: "均成交額",
    adrCol: "日均波幅",
    advancingDetail: (up: number, total: number) => `${up} / ${total} 隻上升`,
    copyList: "複製清單",
    close: "關閉",
    copiedToast: (count: number, name: string) => `已複製「${name}」共 ${count} 個代號`,
    noMatchingLiquidity: "目前流動性條件下沒有相符個股。",
    alsoIn: "同時屬於",
    stocksGroup: "個股",
    themesGroup: "主題",
    leadingThemes: (tf: string) => `領先主題 (${tf})`,
    noSearchResults: "找不到相符的個股或主題。",
  },
} as const;
