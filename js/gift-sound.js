// 抽籤音效（用 Web Audio 即時合成，不需要音檔）
let ctx = null;
export const SUSPENSE_MS = 4000;

// 瀏覽器規定：要先有點擊動作才能出聲
export function unlockSound() {
  try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state !== "running") ctx.resume();
  } catch {}
}

function tone(out, at, freq, dur, vol, type = "sine") {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(vol, at);
  g.gain.exponentialRampToValueAtTime(0.001, at + dur);
  o.connect(g).connect(out); o.start(at); o.stop(at + dur);
}
function noise(out, at, dur, vol, freq) {
  const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate);
  buf.getChannelData(0).forEach((_, i, d) => d[i] = Math.random() * 2 - 1);
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = buf; f.type = "highpass"; f.frequency.value = freq;
  g.gain.setValueAtTime(vol, at);
  g.gain.exponentialRampToValueAtTime(0.001, at + dur);
  s.connect(f).connect(g).connect(out); s.start(at);
}

// 緊張音樂 → 開獎。final = 公佈（多一段歡呼旋律）。回傳停止函式
export function playSuspense(final = false) {
  if (!ctx || ctx.state !== "running") return () => {};
  const out = ctx.createGain();
  out.connect(ctx.destination);
  const t = ctx.currentTime + 0.05, len = SUSPENSE_MS / 1000;
  // 越來越快的鼓滾
  for (let x = 0; x < len - 0.15; x += 0.14 - 0.1 * (x / len))
    noise(out, t + x, 0.07, 0.05 + 0.22 * (x / len), 1200);
  // 心跳低音＋一路升高的旋律
  for (let i = 0; i < 8; i++) {
    const at = t + i * len / 8;
    tone(out, at, 65, 0.18, 0.6);
    tone(out, at + 0.16, 55, 0.18, 0.4);
    tone(out, at, 220 * 2 ** (i / 12), 0.4, 0.09, "sawtooth");
    tone(out, at + 0.25, 233 * 2 ** (i / 12), 0.22, 0.07, "square");
  }
  // 開獎：鈸＋和弦
  noise(out, t + len, 1.2, 0.35, 4000);
  [523, 659, 784, 1047].forEach(f => tone(out, t + len, f, 1.1, 0.12, "triangle"));
  if (final) [784, 784, 1047, 988, 1047, 1319].forEach((f, i) =>
    tone(out, t + len + 0.6 + i * 0.16, f, i === 5 ? 0.9 : 0.2, 0.18, "square"));
  return () => out.disconnect();
}
