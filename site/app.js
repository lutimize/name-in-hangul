import { toHangul, keystrokes, compose, KEY_ROWS, SOUND_L, SOUND_V, SOUND_T, vowelPlace } from "./translit.js";

const $ = (s) => document.querySelector(s);
const form = $("#write"), input = $("#name"), hangulEl = $("#hangul"), soundEl = $("#sound");
const hearBtn = $("#hear"), replayBtn = $("#replay"), voiceNote = $("#voice-note");
const blocksEl = $("#blocks"), canvas = $("#card-canvas"), saveBtn = $("#save"), shareBtn = $("#share"), cardHelp = $("#card-help");

let current = null;      // last result from toHangul
let runId = 0;           // cancels a running typing sequence
const keyEls = {};

// ---------- keyboard
function buildKeyboard() {
  const wrap = $("#keys");
  KEY_ROWS.forEach((row, r) => {
    const rowEl = document.createElement("div");
    rowEl.className = `key-row r${r + 1}`;
    for (const [lat, ko] of row) {
      const k = document.createElement("div");
      k.className = "key";
      k.innerHTML = `<span class="lat">${lat}</span><span class="ko" lang="ko">${ko}</span>`;
      keyEls[lat] = k;
      rowEl.appendChild(k);
    }
    wrap.appendChild(rowEl);
  });
}
function press(key) {
  const k = keyEls[key];
  if (!k) return;
  k.classList.add("on", "used");
  setTimeout(() => k.classList.remove("on"), 280);
}
function clearUsed() { for (const k of Object.values(keyEls)) k.classList.remove("used", "on"); }
function markUsed(r) {
  clearUsed();
  for (const w of r.words) for (const b of w.blocks) for (const s of keystrokes(b)) keyEls[s.key]?.classList.add("used");
}
// Size the Hangul so no word breaks and a long name stays within three lines.
function fitStage(r) {
  const words = r ? r.words.map((w) => w.blocks.length) : [2];
  const longest = Math.max(...words), total = words.reduce((a, b) => a + b, 0) + words.length - 1;
  const w = hangulEl.clientWidth || 300;
  const px = Math.min(w / (longest * 1.04), (w * 3) / (total * 1.04));
  hangulEl.style.setProperty("--fit", `${Math.floor(px)}px`);
}

// ---------- stage
const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const latinOf = (r) => r.words.map((w) => cap(w.latin)).join(" ");

function showFinal(r) {
  fitStage(r); markUsed(r);
  hangulEl.textContent = r.hangul;
  soundEl.innerHTML = `<span class="stage-latin">${esc(latinOf(r))}</span> sounds like <strong>${esc(r.sound)}</strong>`;
}
function showEmpty() {
  fitStage(null); clearUsed();
  hangulEl.textContent = "이름";
  soundEl.innerHTML = `<span class="stage-latin">이름 means name.</span> Yours goes here.`;
}

// Partial block while typing: lone consonant, then consonant+vowel, then the whole block.
function partialOf(block, n) {
  const seq = keystrokes(block);
  if (n >= seq.length) return { text: block.ch, done: true };
  if (n === 1) return { text: block.l, lone: true };
  const vParts = seq.slice(1, block.t ? seq.length - 1 : seq.length).map((s) => s.jamo);
  if (n - 1 < vParts.length) return { text: compose(block.l, vParts[0]) };
  return { text: compose(block.l, block.v) };
}

const wait = (ms) => new Promise((res) => setTimeout(res, ms));

async function typeOut(r) {
  const id = ++runId;
  const stepMs = 170;
  let done = "";
  fitStage(r); clearUsed();
  hangulEl.textContent = "";
  soundEl.innerHTML = `<span class="stage-latin">${esc(latinOf(r))}</span> typing…`;
  for (let wi = 0; wi < r.words.length; wi++) {
    if (wi > 0) { done += " "; await wait(320); }
    for (const b of r.words[wi].blocks) {
      const seq = keystrokes(b);
      for (let n = 1; n <= seq.length; n++) {
        if (id !== runId) return;
        press(seq[n - 1].key);
        const p = partialOf(b, n);
        hangulEl.innerHTML = esc(done) + (p.done ? esc(p.text) : `<span class="${p.lone ? "lone" : "partial"}">${esc(p.text)}</span>`);
        await wait(stepMs);
      }
      done += b.ch;
      await wait(110);
    }
  }
  if (id !== runId) return;
  showFinal(r);
}

// ---------- blocks
function blockHtml(b, i, fromDict) {
  const parts = [[b.l, b.l === "ㅇ" ? "silent" : SOUND_L[b.l]], [b.v, SOUND_V[b.v]]];
  if (b.t) parts.push([b.t, SOUND_T[b.t] || ""]);
  const formula = parts.map(([j, s]) => `<span class="jamo"><b lang="ko">${j}</b><span>${s}</span></span>`).join('<span class="op">+</span>');
  const place = { beside: "The vowel sits beside the consonant.", below: "The vowel sits below the consonant.", around: "This vowel wraps below and beside." }[vowelPlace(b.v)];
  const lone = b.v === "ㅡ" && !/[aeiouy]/.test(b.src || "");
  let why;
  if (fromDict) why = "Standard Korean spelling of this name.";
  else if (lone) why = `From <span class="src">${esc(b.src)}</span> in your name. Korean adds the quiet vowel <span class="ij" lang="ko">ㅡ</span> (eu) so a lone consonant can be said.`;
  else why = `From <span class="src">${esc(b.src)}</span> in your name. ${place}`;
  if (b.t) why += " The final consonant closes the block underneath.";
  return `<li class="block" style="--i:${i}"><div class="block-glyph" lang="ko">${b.ch}</div><div class="block-body"><div class="formula">${formula}<span class="op">=</span><span class="jamo"><b lang="ko">${b.ch}</b></span></div><p class="block-note">${why}</p></div></li>`;
}
function renderBlocks(r) {
  if (!r || !r.words.length) {
    blocksEl.innerHTML = '<li class="block block-empty">Write a name above and its blocks appear here, one by one.</li>';
    return;
  }
  let i = 0;
  blocksEl.innerHTML = r.words.flatMap((w) => w.blocks.map((b) => blockHtml(b, i++, w.fromDictionary))).join("");
}

// ---------- speech
let koVoice = null, voicesKnown = false;
function pickVoice() {
  if (!("speechSynthesis" in window)) return;
  const vs = speechSynthesis.getVoices();
  if (vs.length) voicesKnown = true;
  koVoice = vs.find((v) => /^ko/i.test(v.lang)) || null;
}
if ("speechSynthesis" in window) { pickVoice(); speechSynthesis.addEventListener?.("voiceschanged", pickVoice); }
function hear() {
  if (!current) return;
  voiceNote.hidden = true;
  if (!("speechSynthesis" in window) || (voicesKnown && !koVoice)) {
    voiceNote.textContent = "This browser has no Korean voice. Try it on your phone.";
    voiceNote.hidden = false;
    return;
  }
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(current.hangul);
  u.lang = "ko-KR"; u.rate = 0.8;
  if (koVoice) u.voice = koVoice;
  speechSynthesis.speak(u);
}

// ---------- card
const STYLES = {
  bold:    { bg: "#2340D6", fg: "#FFFFFF", sub: "#C9D2FF", font: '400 VARpx "Black Han Sans"', fam: "Black Han Sans" },
  brush:   { bg: "#F7F8FA", fg: "#14161C", sub: "#2340D6", font: '400 VARpx "Nanum Brush Script"', fam: "Nanum Brush Script", scale: 1.25 },
  classic: { bg: "#14161C", fg: "#F7F8FA", sub: "#8EA0FF", font: '800 VARpx "Nanum Myeongjo"', fam: "Nanum Myeongjo" },
};
const styleNow = () => document.querySelector('input[name="style"]:checked').value;
// Only print the address when served from the real Embarko host.
const host = () => (location.hostname.endsWith(".embarko.app") ? location.host : "");

async function drawCard() {
  const r = current, st = STYLES[styleNow()];
  const W = 1080, H = 1920, M = 96;
  const ctx = canvas.getContext("2d");
  const lines = r && r.words.length ? r.words.map((w) => w.hangul) : ["이름"];
  try {
    await Promise.all([
      document.fonts.load(st.font.replace("VAR", "200"), lines.join("")),
      document.fonts.load('700 44px "Schibsted Grotesk"'),
      document.fonts.load('800 40px "Gothic A1"', "ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎㅏㅓㅗㅜㅡㅣ"),
    ]);
  } catch { /* draw with fallbacks */ }
  ctx.fillStyle = st.bg; ctx.fillRect(0, 0, W, H);
  ctx.textBaseline = "alphabetic";

  // Hangul: one word per line, as large as fits.
  const boxTop = 300, boxH = 980, maxW = W - M * 2;
  let size = 420;
  ctx.font = st.font.replace("VAR", "100");
  const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
  size = Math.min(size * (st.scale || 1), (maxW / widest) * 100, boxH / (lines.length * 1.08));
  ctx.font = st.font.replace("VAR", String(Math.floor(size)));
  ctx.fillStyle = st.fg;
  const lh = size * 1.08, total = lh * lines.length;
  let y = boxTop + (boxH - total) / 2 + size * 0.86;
  for (const l of lines) { ctx.fillText(l, M, y); y += lh; }

  if (r && r.words.length) {
    ctx.fillStyle = st.fg; ctx.font = '800 66px "Schibsted Grotesk", sans-serif';
    ctx.fillText(fit(ctx, latinOf(r), maxW), M, 1390);
    ctx.fillStyle = st.sub; ctx.font = '500 46px "Schibsted Grotesk", sans-serif';
    ctx.fillText(fit(ctx, `sounds like ${r.sound}`, maxW), M, 1460);
    // the pieces of the first word
    ctx.font = '800 44px "Gothic A1", sans-serif';
    let x = M;
    for (const b of r.words[0].blocks.slice(0, 6)) {
      const piece = [b.l, b.v, b.t].filter(Boolean).join(" ");
      const w = ctx.measureText(piece).width;
      if (x + w > W - M) break;
      ctx.fillStyle = st.fg; ctx.fillText(piece, x, 1580);
      x += w + 56;
    }
  }
  if (host()) { ctx.fillStyle = st.sub; ctx.font = '600 36px "Schibsted Grotesk", sans-serif'; ctx.fillText(host(), M, H - 110); }
}
function fit(ctx, text, maxW) {
  if (ctx.measureText(text).width <= maxW) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(t + "…").width > maxW) t = t.slice(0, -1);
  return t + "…";
}
function cardBlob() { return new Promise((res) => canvas.toBlob(res, "image/png")); }
const fileName = () => `hangul-${(current?.words.map((w) => w.latin).join("-") || "name")}.png`;
async function save() {
  const blob = await cardBlob();
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = fileName();
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
async function share() {
  const blob = await cardBlob();
  const file = new File([blob], fileName(), { type: "image/png" });
  try { await navigator.share({ files: [file], title: "My name in Hangul", text: `${current.hangul} (${current.sound})` }); } catch { /* user closed the sheet */ }
}
function canShareFiles() {
  try { return !!navigator.canShare && navigator.canShare({ files: [new File([new Blob(["x"])], "x.png", { type: "image/png" })] }); } catch { return false; }
}

// ---------- flow
function apply(name, { animate }) {
  const r = toHangul(name);
  if (!r.words.length) {
    current = null; runId++;
    showEmpty(); renderBlocks(null);
    hearBtn.disabled = replayBtn.disabled = saveBtn.disabled = true; shareBtn.hidden = true;
    cardHelp.textContent = name.trim() ? "Use Latin letters, like Priya or Rohan." : "Write a name first. The card is a 1080 by 1920 picture, sized for stories.";
    drawCard();
    return;
  }
  current = r;
  hearBtn.disabled = replayBtn.disabled = saveBtn.disabled = false;
  shareBtn.hidden = !canShareFiles();
  cardHelp.textContent = "A 1080 by 1920 picture, sized for stories.";
  renderBlocks(r);
  drawCard();
  if (animate) typeOut(r); else { runId++; showFinal(r); }
  const u = new URL(location.href); u.searchParams.set("name", latinOf(r)); history.replaceState(null, "", u);
}

let t = 0;
input.addEventListener("input", () => { clearTimeout(t); t = setTimeout(() => apply(input.value, { animate: false }), 300); });
// Bring the stage and the keyboard into view so the typing is seen, not just heard about.
function showPlay() {
  const play = $(".play"), r = play.getBoundingClientRect();
  if (r.top < 0 || r.bottom > innerHeight) $("#stage").scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
}
form.addEventListener("submit", (e) => { e.preventDefault(); clearTimeout(t); input.blur(); apply(input.value, { animate: true }); if (current) showPlay(); });
document.querySelectorAll(".chip").forEach((c) => c.addEventListener("click", () => { input.value = c.dataset.name; apply(c.dataset.name, { animate: true }); showPlay(); }));
replayBtn.addEventListener("click", () => current && typeOut(current));
$("#stage").addEventListener("click", (e) => { if (current && !e.target.closest("button")) { runId++; showFinal(current); } });
hearBtn.addEventListener("click", hear);
saveBtn.addEventListener("click", save);
shareBtn.addEventListener("click", share);
document.querySelectorAll('input[name="style"]').forEach((r) => r.addEventListener("change", drawCard));

buildKeyboard();
const start = new URLSearchParams(location.search).get("name");
if (start) { input.value = start.slice(0, 40); apply(input.value, { animate: true }); } else { drawCard(); }
document.fonts?.ready.then(() => drawCard());
