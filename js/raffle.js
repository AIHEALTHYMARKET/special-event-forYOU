// 抽獎（參加者端）：由 pass.html 呼叫
import { doc, onSnapshot } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";
import { esc } from "./shared.js";
import { isSoundOn } from "./checkin-fx.js";
import { unlockSound, playSuspense, SUSPENSE_MS } from "./gift-sound.js";

export function mountRaffle(db, token, el) {
  let seen = null, timer = null, stop = () => {}, pop = null;
  document.addEventListener("pointerdown", unlockSound);
  const close = () => { clearTimeout(timer); stop(); pop?.remove(); pop = null; };
  const label = w => w.prize ? esc(w.prize) : "幸運得獎者";

  onSnapshot(doc(db, "raffleWins", token), snap => {
    const wins = snap.data()?.wins || [];
    const fresh = seen === null ? [] : wins.filter(w => !seen.includes(w.id));
    seen = wins.map(w => w.id);
    const card = () => el.innerHTML = wins.length
      ? `<section class="card" style="text-align:center;margin-bottom:16px"><h2>🏆 你中獎了！</h2>${wins.map(w => `<h3>${label(w)}</h3>`).join("")}<p class="muted">請向主持人出示此頁面領獎</p></section>` : "";
    if (!wins.length) { close(); card(); return; }
    if (!fresh.length) return;

    close();
    if (isSoundOn()) stop = playSuspense(true);
    pop = document.createElement("div");
    pop.style.cssText = "position:fixed;inset:0;z-index:999;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.82);padding:24px;text-align:center";
    pop.innerHTML = `<div style="color:#fff;font-size:32px;font-weight:900">🥁 抽獎中…</div>`;
    document.body.append(pop);
    timer = setTimeout(() => {
      card();
      navigator.vibrate?.([300, 100, 300, 100, 600]);
      pop.innerHTML = `<div class="card" style="max-width:360px;width:100%"><div style="font-size:80px">🎉🏆🎉</div><h2>恭喜中獎！</h2>${fresh.map(w => `<h1 style="color:#c0264b;overflow-wrap:anywhere">${label(w)}</h1>`).join("")}<button type="button">太好了！</button></div>`;
      pop.querySelector("button").onclick = close;
    }, SUSPENSE_MS);
  }, e => console.warn("抽獎讀取失敗", e));
}
