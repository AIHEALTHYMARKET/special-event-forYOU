// 禮物交換（參加者端）：由 pass.html 呼叫
import { doc, onSnapshot, updateDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";
import { esc } from "./shared.js";
import { isSoundOn } from "./checkin-fx.js";
import { unlockSound, playSuspense, SUSPENSE_MS } from "./gift-sound.js";

const CSS = `
.gx{text-align:center;margin-bottom:16px}
.gx .box{font-size:92px;line-height:1.2;display:inline-block;animation:gxw 1.6s ease-in-out infinite}
.gx .box.fast{animation:gxw .35s linear infinite}
.gx .no{font-size:30px;font-weight:900}
.gx .who{font-size:38px;font-weight:900;color:#c0264b;margin:8px 0;overflow-wrap:anywhere}
.gx button{font-size:20px;font-weight:900;padding:14px 22px;margin:8px 0;border:0;border-radius:99px;cursor:pointer;background:#15803d;color:#fff}
.gx button.sw{background:#f59e0b;color:#3b2500}
.gx button:disabled{opacity:.5}
@keyframes gxw{0%,60%,100%{transform:rotate(0)}70%{transform:rotate(-12deg)}80%{transform:rotate(10deg)}90%{transform:rotate(-6deg)}}
@media (prefers-reduced-motion:reduce){.gx .box{animation:none}}`;
const BOXES = ["🎁", "🧧", "📦", "🛍️", "🎀", "🧸"];

export function mountGift(db, token, el) {
  document.head.insertAdjacentHTML("beforeend", `<style>${CSS}</style>`);
  const ref = doc(db, "exchangePlayers", token);
  let last = null, data = null, timer = null, stop = () => {};
  document.addEventListener("pointerdown", unlockSound);

  onSnapshot(ref, snap => {
    data = snap.exists() ? snap.data() : null;
    const state = data ? [data.round, data.choice === "pending", !!data.giftFrom].join("|") : "";
    const isNew = last !== null && data && state !== last && (data.choice === "pending" || data.giftFrom);
    last = state;
    if (!data) { clearTimeout(timer); timer = null; stop(); el.innerHTML = ""; return; }
    if (isNew) {
      clearTimeout(timer); stop();
      if (isSoundOn()) stop = playSuspense(!!data.giftFrom);
      navigator.vibrate?.([100, 600, 100, 500, 100, 400, 100, 300, 100, 200, 100, 100, 400]);
      el.innerHTML = `<section class="card gx"><div class="box fast">🎁</div><h2>${data.giftFrom ? "即將公佈答案…" : "抽籤中…"}</h2></section>`;
      el.scrollIntoView({ behavior: "smooth" });
      timer = setTimeout(() => { timer = null; render(data); }, SUSPENSE_MS);
    } else if (!timer) render(data);
  }, e => console.warn("禮物交換讀取失敗", e));

  function render(p) {
    const icon = BOXES[p.box % BOXES.length];
    let h;
    if (p.giftFrom) {
      h = `<div class="box">🎉</div><h2>答案揭曉！請去找</h2><div class="who">${esc(p.giftFrom)}</div>
        <p>向他領取你的 ${p.box} 號禮物 ${icon}</p>
        <p class="muted">你帶來的禮物，請交給：<b>${esc(p.giveTo)}</b></p>`;
    } else {
      h = `<div class="box">${icon}</div><div class="no">${p.box} 號神秘禮物</div>`;
      if (p.choice === "pending")
        h += `<p>要收下它，還是再賭一把？<br><small class="muted">收下後就不能換了</small></p>
          <button data-c="accept">收下！</button><button class="sw" data-c="swap">再換！</button>`;
      else if (p.choice === "swap")
        h += `<h3>🔄 已放回禮物池</h3><p class="muted">等主持人再次抽籤…</p>`;
      else
        h += `<h3>🔒 ${p.destiny ? "命中注定！沒有別的可換了" : "你收下了這份禮物"}</h3><p class="muted">等大家選完，主持人就會公佈送禮人</p>`;
    }
    el.innerHTML = `<section class="card gx">${h}</section>`;

    el.querySelectorAll("button").forEach(b => b.onclick = async () => {
      el.querySelectorAll("button").forEach(x => x.disabled = true);
      try { await updateDoc(ref, { choice: b.dataset.c, chosenAt: serverTimestamp() }); }
      catch (e) {
        console.error(e);
        alert("送出失敗，請檢查網路後再試一次");
        el.querySelectorAll("button").forEach(x => x.disabled = false);
      }
    });
  }
}
