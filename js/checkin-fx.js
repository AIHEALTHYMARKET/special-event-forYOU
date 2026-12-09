/* =====================================================
   報到音效（不需要任何音檔，用瀏覽器內建的 Web Audio 產生）
   放在 js/checkin-fx.js
===================================================== */
let ctx = null;
let soundOn = true;
try { soundOn = localStorage.getItem("bsSound") !== "off"; } catch {}

export function isSoundOn() { return soundOn; }
export function setSoundOn(v) {
  soundOn = !!v;
  try { localStorage.setItem("bsSound", soundOn ? "on" : "off"); } catch {}
}

// 瀏覽器規定：要在使用者點擊／觸碰之後才能出聲，所以任何點擊都會順便「解鎖」
export function unlockAudio() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
    }
    if (ctx.state === "suspended") ctx.resume();
    return true;
  } catch { return false; }
}
export function audioReady() { return !!ctx && ctx.state === "running"; }

["pointerdown", "touchstart", "click", "keydown"].forEach(ev =>
  document.addEventListener(ev, unlockAudio, { passive: true })
);

function tone(freq, start, dur, type = "sine", vol = 0.28) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, start);
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(vol, start + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  o.connect(g); g.connect(ctx.destination);
  o.start(start);
  o.stop(start + dur + 0.05);
}

function ready() {
  if (!soundOn) return false;
  unlockAudio();
  return !!ctx && ctx.state !== "closed";
}

export function vibrate(pattern) {
  try { if (navigator.vibrate) navigator.vibrate(pattern); } catch {}
}

// ✅ 通過／報到成功：上揚三音「叮叮叮↗」
export function playSuccess() {
  vibrate(120);
  if (!ready()) return;
  const t = ctx.currentTime + 0.02;
  tone(784, t, 0.13);
  tone(988, t + 0.13, 0.13);
  tone(1319, t + 0.26, 0.32);
}

// ⚠️ 已經報到過：兩聲短促低音「嗶嗶」
export function playDup() {
  vibrate([90, 70, 90]);
  if (!ready()) return;
  const t = ctx.currentTime + 0.02;
  tone(392, t, 0.16, "square", 0.2);
  tone(392, t + 0.24, 0.16, "square", 0.2);
}

// ❌ 無效／失效：低沉長音「嗡——」
export function playBad() {
  vibrate(300);
  if (!ready()) return;
  const t = ctx.currentTime + 0.02;
  tone(160, t, 0.45, "sawtooth", 0.22);
  tone(120, t + 0.18, 0.4, "sawtooth", 0.2);
}
