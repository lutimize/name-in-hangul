// Name -> Hangul by sound. Rule-based, tuned for phonetically spelled names (most South Asian names)
// plus a small dictionary for English names whose spelling does not follow their sound.

const L = ["ㄱ","ㄲ","ㄴ","ㄷ","ㄸ","ㄹ","ㅁ","ㅂ","ㅃ","ㅅ","ㅆ","ㅇ","ㅈ","ㅉ","ㅊ","ㅋ","ㅌ","ㅍ","ㅎ"];
const V = ["ㅏ","ㅐ","ㅑ","ㅒ","ㅓ","ㅔ","ㅕ","ㅖ","ㅗ","ㅘ","ㅙ","ㅚ","ㅛ","ㅜ","ㅝ","ㅞ","ㅟ","ㅠ","ㅡ","ㅢ","ㅣ"];
const T = ["","ㄱ","ㄲ","ㄳ","ㄴ","ㄵ","ㄶ","ㄷ","ㄹ","ㄺ","ㄻ","ㄼ","ㄽ","ㄾ","ㄿ","ㅀ","ㅁ","ㅂ","ㅄ","ㅅ","ㅆ","ㅇ","ㅈ","ㅊ","ㅋ","ㅌ","ㅍ","ㅎ"];

export function compose(l, v, t = "") {
  const li = L.indexOf(l), vi = V.indexOf(v), ti = T.indexOf(t);
  if (li < 0 || vi < 0 || ti < 0) throw new Error(`bad jamo ${l}${v}${t}`);
  return String.fromCharCode(0xac00 + (li * 21 + vi) * 28 + ti);
}

export function decompose(ch) {
  const c = ch.charCodeAt(0) - 0xac00;
  if (c < 0 || c > 11171) return null;
  return { l: L[Math.floor(c / 588)], v: V[Math.floor((c % 588) / 28)], t: T[c % 28] };
}

// Sound names used in the breakdown and the readback (Revised Romanization, no assimilation).
export const SOUND_L = { "ㄱ":"g","ㄴ":"n","ㄷ":"d","ㄹ":"r","ㅁ":"m","ㅂ":"b","ㅅ":"s","ㅇ":"","ㅈ":"j","ㅊ":"ch","ㅋ":"k","ㅌ":"t","ㅍ":"p","ㅎ":"h" };
export const SOUND_V = { "ㅏ":"a","ㅐ":"ae","ㅑ":"ya","ㅓ":"eo","ㅔ":"e","ㅕ":"yeo","ㅖ":"ye","ㅗ":"o","ㅘ":"wa","ㅛ":"yo","ㅜ":"u","ㅝ":"wo","ㅞ":"we","ㅟ":"wi","ㅠ":"yu","ㅡ":"eu","ㅣ":"i" };
export const SOUND_T = { "":"","ㄱ":"k","ㄴ":"n","ㄹ":"l","ㅁ":"m","ㅂ":"p","ㅇ":"ng","ㅅ":"t" };

// Readback for English speakers: Revised Romanization, except ㅅ before i/y-vowels reads "sh"
// and ㄹ after a ㄹ final reads "l", which is how they are actually said.
const SH = { "ㅑ":"sha", "ㅛ":"sho", "ㅠ":"shu", "ㅖ":"she", "ㅣ":"shi", "ㅕ":"shyeo" };
export function romanize(hangul) {
  let prevT = "";
  return [...hangul].map((ch) => {
    const d = decompose(ch);
    if (!d) { prevT = ""; return ch; }
    let head = (SOUND_L[d.l] ?? "") + (SOUND_V[d.v] ?? "");
    if (d.l === "ㅅ" && SH[d.v]) head = SH[d.v];
    if (d.l === "ㄹ" && prevT === "ㄹ") head = "l" + (SOUND_V[d.v] ?? "");
    prevT = d.t;
    return head + (SOUND_T[d.t] ?? "");
  }).join("-");
}

// English and other names whose spelling and sound part ways. Standard Korean spellings.
const DICT = {
  john:"존", michael:"마이클", david:"데이비드", james:"제임스", sarah:"세라", sara:"사라", emma:"에마",
  olivia:"올리비아", sophia:"소피아", daniel:"대니얼", chris:"크리스", christopher:"크리스토퍼", alex:"알렉스",
  emily:"에밀리", jessica:"제시카", ryan:"라이언", kevin:"케빈", brian:"브라이언", steve:"스티브",
  steven:"스티븐", stephen:"스티븐", mary:"메리", lucy:"루시", kate:"케이트", grace:"그레이스",
  joseph:"조지프", thomas:"토머스", william:"윌리엄", george:"조지", peter:"피터", paul:"폴", mark:"마크",
  luke:"루크", adam:"애덤", mike:"마이크", max:"맥스", sam:"샘", ben:"벤", tom:"톰", jack:"잭", harry:"해리",
  lily:"릴리", noah:"노아", liam:"리엄", ethan:"이선", mason:"메이슨", logan:"로건", lucas:"루커스",
  chloe:"클로이", zoe:"조이", jennifer:"제니퍼", jake:"제이크", nick:"닉", andrew:"앤드루", matthew:"매슈",
  robert:"로버트", richard:"리처드", charles:"찰스", elizabeth:"엘리자베스", anne:"앤", jane:"제인",
  rose:"로즈", alice:"앨리스", jason:"제이슨", eric:"에릭", justin:"저스틴", tyler:"타일러",
  aaron:"에런", joshua:"조슈아", nathan:"네이선", oscar:"오스카", leo:"레오", mohammed:"무함마드",
  muhammad:"무함마드", mohammad:"무함마드", ahmed:"아메드", joy:"조이", jay:"제이", shane:"셰인",
  jerry:"제리", amy:"에이미", hannah:"해나", rachel:"레이철", monica:"모니카", mia:"미아", ava:"에이바",
  ella:"엘라", isabella:"이저벨라", charlotte:"샬럿", amelia:"아멜리아", harper:"하퍼", evelyn:"에벌린",
  sean:"숀", shaun:"숀", joe:"조", jose:"호세", maria:"마리아", anna:"안나", sophie:"소피",
  khan:"칸", singh:"싱", kaur:"카우르", india:"인디아", korea:"코리아",
  // Korean names written in English round-trip to their real spelling
  kim:"김", lee:"이", park:"박", choi:"최", jung:"정", kang:"강", cho:"조", yoon:"윤", jang:"장",
  lim:"임", han:"한", seo:"서", shin:"신", kwon:"권", hwang:"황", ahn:"안", song:"송", jeon:"전",
  hong:"홍", jiin:"지인", minji:"민지", seoyeon:"서연", jiwoo:"지우", minjun:"민준", hyun:"현",
  jimin:"지민", jungkook:"정국", taehyung:"태형", jennie:"제니", jisoo:"지수", lisa:"리사",
};

const VOWEL = { a:"ㅏ", e:"ㅔ", i:"ㅣ", o:"ㅗ", u:"ㅜ" };
const YV = { a:"ㅑ", e:"ㅖ", i:"ㅣ", o:"ㅛ", u:"ㅠ" };
const WV = { a:"ㅘ", e:"ㅞ", i:"ㅟ", o:"ㅝ", u:"ㅜ" };
const CONS = { k:"ㅋ", g:"ㄱ", ch:"ㅊ", j:"ㅈ", t:"ㅌ", d:"ㄷ", n:"ㄴ", p:"ㅍ", b:"ㅂ", m:"ㅁ", r:"ㄹ", l:"ㄹ", s:"ㅅ", sh:"ㅅ", h:"ㅎ", f:"ㅍ", v:"ㅂ", z:"ㅈ", ng:"ㅇ" };

// Latin -> phoneme tokens: {t:"V", v:"a"} or {t:"C", c:"k"} or {t:"G", g:"y"|"w"}.
function tokenize(w) {
  const out = [];
  let i = 0;
  const at = (k) => w[i + k] ?? "";
  const isV = (ch) => "aeiou".includes(ch);
  while (i < w.length) {
    const c = w[i], n = at(1), nn = at(2);
    const prevTok = out[out.length - 1];
    // vowels
    if (isV(c)) {
      if (c === "a" && n === "a") { out.push({ t: "V", v: "a", src: "aa" }); i += 2; continue; }
      if (c === "e" && n === "e") { out.push({ t: "V", v: "i", src: "ee" }); i += 2; continue; }
      if (c === "i" && n === "i") { out.push({ t: "V", v: "i", src: "ii" }); i += 2; continue; }
      if (c === "o" && n === "o") { out.push({ t: "V", v: "u", src: "oo" }); i += 2; continue; }
      if (c === "u" && n === "u") { out.push({ t: "V", v: "u", src: "uu" }); i += 2; continue; }
      if (c === "o" && n === "u") { out.push({ t: "V", v: "u", src: "ou" }); i += 2; continue; }
      if (c === "e" && n === "a") { out.push({ t: "V", v: "i", src: "ea" }); i += 2; continue; }
      out.push({ t: "V", v: c, src: c }); i += 1; continue;
    }
    if (c === "y") {
      if (isV(n)) { out.push({ t: "G", g: "y", src: "y" }); i += 1; continue; }
      out.push({ t: "V", v: "i", src: "y" }); i += 1; continue;
    }
    if (c === "w") {
      if (isV(n)) { out.push({ t: "G", g: "w", src: "w" }); i += 1; continue; }
      out.push({ t: "V", v: "u", src: "w" }); i += 1; continue;
    }
    // consonant digraphs
    const two = c + n, three = c + n + nn;
    if (three === "chh") { out.push({ t: "C", c: "ch", src: "chh" }); i += 3; continue; }
    if (three === "sch") { out.push({ t: "C", c: "s", src: "s" }, { t: "C", c: "k", src: "ch" }); i += 3; continue; }
    const DIG = { kh:"k", gh:"g", ch:"ch", jh:"j", th:"t", dh:"d", ph:"f", bh:"b", sh:"sh", ck:"k", qu:"kw", ng:"ng" };
    if (DIG[two]) {
      if (two === "ng" && isV(nn)) { out.push({ t: "C", c: "ng", src: "n" }, { t: "C", c: "g", src: "g" }); i += 2; continue; }
      if (two === "qu") { out.push({ t: "C", c: "k", src: "q" }, { t: "G", g: "w", src: "u" }); i += 2; continue; }
      // a doubled letter in front of its own digraph (Siddharth, Bhatt) is one sound
      if (prevTok && prevTok.t === "C" && prevTok.src === c && CONS[DIG[two]] === CONS[prevTok.c]) out.pop();
      out.push({ t: "C", c: DIG[two], src: (prevTok && out[out.length - 1] !== prevTok && prevTok.src === c ? c : "") + two }); i += 2;
      if (two === "ng" && w[i] === "h") i += 1; // Singh
      continue;
    }
    if (c === "c") { out.push({ t: "C", c: "eiy".includes(n) && n ? "s" : "k", src: "c" }); i += 1; continue; }
    if (c === "q") { out.push({ t: "C", c: "k", src: "q" }); i += 1; continue; }
    if (c === "x") { out.push({ t: "C", c: "k", src: "x" }, { t: "C", c: "s", src: "" }); i += 1; continue; }
    // doubled consonants collapse, except l, n, m which double in Korean too
    if (prevTok && prevTok.t === "C" && prevTok.src === c && !"lnm".includes(c)) { prevTok.src += c; i += 1; continue; }
    if (CONS[c]) { out.push({ t: "C", c, src: c }); i += 1; continue; }
    i += 1; // anything else is skipped
  }
  return out;
}

// Consonant that stands alone (no vowel after it): which vowel carries it.
function lone(c) {
  if (c === "sh" || c === "j" || c === "ch") return { l: CONS[c], v: c === "sh" ? "ㅣ" : "ㅣ" };
  return { l: CONS[c], v: "ㅡ" };
}

function syllabify(toks) {
  const blocks = []; // {l, v, t, src}
  const isV = (k) => toks[k] && toks[k].t === "V";
  const isC = (k) => toks[k] && toks[k].t === "C";
  const isG = (k) => toks[k] && toks[k].t === "G";
  let k = 0;
  let pendingSrc = "";
  const last = () => blocks[blocks.length - 1];
  while (k < toks.length) {
    const tk = toks[k];
    if (tk.t === "C") {
      const nextIsVowelish = isV(k + 1) || isG(k + 1);
      if (nextIsVowelish) {
        // onset with optional glide
        let l = CONS[tk.c];
        let src = pendingSrc + tk.src; pendingSrc = "";
        let j = k + 1;
        if (isG(j)) {
          const g = toks[j];
          if (!isV(j + 1)) { // glide with nothing after: treat as vowel
            blocks.push({ l, v: g.g === "y" ? "ㅣ" : "ㅜ", t: "", src: src + g.src });
            k = j + 1; continue;
          }
          const vv = toks[j + 1].v;
          if (g.g === "w" && "kgh".includes(tk.c)) { blocks.push({ l, v: WV[vv], t: "", src: src + g.src + toks[j + 1].src }); k = j + 2; continue; }
          if (g.g === "y" && tk.c === "n" && last() && !last().t) { last().t = "ㄴ"; last().src += tk.src; blocks.push({ l: "ㅇ", v: YV[vv], t: "", src: g.src + toks[j + 1].src }); k = j + 2; continue; }
          // C + glide: C carries its own vowel, glide starts the next block
          const own = tk.c === "sh" ? "ㅠ" : (g.g === "y" ? "ㅣ" : "ㅡ");
          if (g.g === "w" && tk.c === "sh") blocks.push({ l, v: "ㅠ", t: "", src });
          else blocks.push({ l, v: own, t: "", src });
          const gv = g.g === "y" ? YV[vv] : WV[vv];
          blocks.push({ l: "ㅇ", v: gv, t: "", src: g.src + toks[j + 1].src });
          k = j + 2; continue;
        }
        const vv = toks[j].v;
        let v = VOWEL[vv];
        if (tk.c === "sh") v = { a:"ㅑ", e:"ㅖ", i:"ㅣ", o:"ㅛ", u:"ㅠ" }[vv];
        // intervocalic l doubles: previous open block takes ㄹ as final
        if (tk.c === "l" && blocks.length && k > 0 && toks[k - 1].t === "V" && !last().t) { last().t = "ㄹ"; }
        // ng + vowel: previous open block takes ㅇ, handled by tokenizer split (ng then g)
        blocks.push({ l, v, t: "", src: src + toks[j].src });
        k = j + 1; continue;
      }
      // consonant not followed by a vowel: final of the previous block, or its own block
      const prevOpen = last() && !last().t && k > 0 && (toks[k - 1].t === "V" || toks[k - 1].t === "G");
      const atEnd = k === toks.length - 1;
      const nextC = toks[k + 1] && toks[k + 1].t === "C" ? toks[k + 1].c : "";
      if (prevOpen) {
        let fin = "";
        if (tk.c === "n") fin = "ㄴ";
        else if (tk.c === "m") fin = "ㅁ";
        else if (tk.c === "ng") fin = "ㅇ";
        else if (tk.c === "l") fin = "ㄹ";
        // final k closes a short vowel (Kartik), but after a long one it is spoken out (Abhishek, Ashok)
        else if (tk.c === "k" && !["e", "o", "aa", "ee", "oo"].includes(toks[k - 1].src) && (atEnd || "stpmnsh".includes(nextC) && nextC !== "")) fin = "ㄱ";
        else if (tk.c === "p" && (atEnd || ["t", "s", "k", "sh"].includes(nextC))) fin = "ㅂ";
        if (fin) { last().t = fin; last().src += tk.src; k += 1; continue; }
      }
      if (tk.c === "h" && atEnd) { if (last()) last().src += "h"; k += 1; continue; }
      if (tk.c === "h" && prevOpen) { last().src += "h"; k += 1; continue; }
      const lo = lone(tk.c);
      let v = lo.v;
      if (tk.c === "sh" && !atEnd) v = "ㅠ";
      blocks.push({ l: lo.l, v, t: "", src: pendingSrc + tk.src });
      pendingSrc = "";
      k += 1; continue;
    }
    if (tk.t === "G") {
      if (isV(k + 1)) {
        const vv = toks[k + 1].v;
        blocks.push({ l: "ㅇ", v: tk.g === "y" ? YV[vv] : WV[vv], t: "", src: tk.src + toks[k + 1].src });
        k += 2; continue;
      }
      blocks.push({ l: "ㅇ", v: tk.g === "y" ? "ㅣ" : "ㅜ", t: "", src: tk.src });
      k += 1; continue;
    }
    // bare vowel
    blocks.push({ l: "ㅇ", v: VOWEL[tk.v], t: "", src: tk.src });
    k += 1;
  }
  return blocks;
}

function wordToBlocks(word) {
  if (DICT[word]) {
    return [...DICT[word]].map((ch) => ({ ...decompose(ch), src: "" , dict: true }));
  }
  return syllabify(tokenize(word));
}

// Public: name -> { words: [{ latin, hangul, blocks: [{ch,l,v,t,src}] }], hangul, sound }
export function toHangul(name) {
  const clean = String(name || "").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z\s'-]/g, " ").replace(/['-]/g, "").trim().slice(0, 40);
  const words = clean.split(/\s+/).filter(Boolean).slice(0, 4).map((latin) => {
    const blocks = wordToBlocks(latin).map((b) => ({ ...b, ch: compose(b.l, b.v, b.t) }));
    const hangul = blocks.map((b) => b.ch).join("");
    return { latin, hangul, blocks, fromDictionary: !!DICT[latin] };
  }).filter((w) => w.hangul);
  return {
    words,
    hangul: words.map((w) => w.hangul).join(" "),
    sound: words.map((w) => romanize(w.hangul)).join(" "),
  };
}

// Dubeolsik keystrokes for one block (compound vowels are two keys).
const KEY_OF = {
  "ㅂ":"q","ㅈ":"w","ㄷ":"e","ㄱ":"r","ㅅ":"t","ㅛ":"y","ㅕ":"u","ㅑ":"i","ㅐ":"o","ㅔ":"p",
  "ㅁ":"a","ㄴ":"s","ㅇ":"d","ㄹ":"f","ㅎ":"g","ㅗ":"h","ㅓ":"j","ㅏ":"k","ㅣ":"l",
  "ㅋ":"z","ㅌ":"x","ㅊ":"c","ㅍ":"v","ㅠ":"b","ㅜ":"n","ㅡ":"m","ㅖ":"p","ㅒ":"o",
};
const SPLIT_V = { "ㅘ":["ㅗ","ㅏ"], "ㅝ":["ㅜ","ㅓ"], "ㅞ":["ㅜ","ㅔ"], "ㅟ":["ㅜ","ㅣ"], "ㅚ":["ㅗ","ㅣ"], "ㅙ":["ㅗ","ㅐ"], "ㅢ":["ㅡ","ㅣ"] };
export function keystrokes(block) {
  const seq = [block.l, ...(SPLIT_V[block.v] || [block.v])];
  if (block.t) seq.push(block.t);
  return seq.map((j) => ({ jamo: j, key: KEY_OF[j] || "" }));
}
export const KEY_ROWS = [
  [["q","ㅂ"],["w","ㅈ"],["e","ㄷ"],["r","ㄱ"],["t","ㅅ"],["y","ㅛ"],["u","ㅕ"],["i","ㅑ"],["o","ㅐ"],["p","ㅔ"]],
  [["a","ㅁ"],["s","ㄴ"],["d","ㅇ"],["f","ㄹ"],["g","ㅎ"],["h","ㅗ"],["j","ㅓ"],["k","ㅏ"],["l","ㅣ"]],
  [["z","ㅋ"],["x","ㅌ"],["c","ㅊ"],["v","ㅍ"],["b","ㅠ"],["n","ㅜ"],["m","ㅡ"]],
];

// Vowel position: beside (vertical vowels) or below (horizontal) or wrapping (compound).
export function vowelPlace(v) {
  if ("ㅏㅐㅑㅒㅓㅔㅕㅖㅣ".includes(v)) return "beside";
  if ("ㅗㅛㅜㅠㅡ".includes(v)) return "below";
  return "around";
}
