// 網站主辦名稱（全站共用，管理員在後台設定，存在 Firestore：settings/site）
import { doc, getDoc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";

export const DEFAULT_ORG = "BS";
export const ORG_PRESETS = ["BS", "Unfinished"];
const CACHE_KEY = "siteOrganizerName";

function readCache() { try { return localStorage.getItem(CACHE_KEY) || ""; } catch { return ""; } }
function writeCache(n) { try { localStorage.setItem(CACHE_KEY, n); } catch {} }

// 把頁面上所有標記過的地方換成主辦名稱
//   data-org        → 主辦名稱（例如 Unfinished）
//   data-org-upper  → 大寫（例如 UNFINISHED）
//   <title data-org-tpl="報到｜{org} 活動報名中心"> → 網頁標題
export function applyOrg(name) {
  const n = (name || DEFAULT_ORG).trim() || DEFAULT_ORG;
  document.querySelectorAll("[data-org]").forEach(el => { el.textContent = n; });
  document.querySelectorAll("[data-org-upper]").forEach(el => { el.textContent = n.toUpperCase(); });
  const t = document.querySelector("title[data-org-tpl]");
  if (t) document.title = t.getAttribute("data-org-tpl").replace("{org}", n);
  return n;
}

export async function loadOrg(db) {
  try {
    const s = await getDoc(doc(db, "settings", "site"));
    const n = s.exists() ? String(s.data().organizerName || "").trim() : "";
    return n || DEFAULT_ORG;
  } catch (e) {
    console.warn("讀取主辦名稱失敗（請確認 Firestore Rules 已更新）", e);
    return readCache() || DEFAULT_ORG;
  }
}

// 每個頁面載入時呼叫：先用快取立刻顯示（避免閃一下舊名稱），再向資料庫確認最新名稱
export function initOrg(db) {
  const cached = readCache();
  if (cached) applyOrg(cached);
  loadOrg(db).then(n => { writeCache(n); applyOrg(n); });
}

export async function saveOrg(db, name) {
  const n = String(name || "").trim().slice(0, 30);
  if (!n) throw new Error("主辦名稱不能空白");
  await setDoc(doc(db, "settings", "site"), { organizerName: n, updatedAt: serverTimestamp() }, { merge: true });
  writeCache(n);
  applyOrg(n);
  return n;
}
