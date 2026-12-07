import { test } from "node:test";
import assert from "node:assert/strict";
import { toHangul, keystrokes, compose, decompose, romanize } from "../site/translit.js";

// Expected spellings follow the usual Korean way of writing these names (by sound).
const CASES = {
  rohan: "로한", priya: "프리야", ananya: "아난야", aarav: "아라브", rahul: "라훌", arjun: "아르준",
  sneha: "스네하", krishna: "크리슈나", lakshmi: "락슈미", deepika: "디피카", vihaan: "비한",
  shreya: "슈레야", gupta: "굽타", amit: "아미트", rohit: "로히트", ganesh: "가네시", raj: "라지",
  dhruv: "드루브", gaurav: "가우라브", ajay: "아자이", vijay: "비자이", akshay: "악샤이",
  swati: "스와티", pooja: "푸자", neha: "네하", sharma: "샤르마", kumar: "쿠마르", singh: "싱",
  anand: "아난드", pallavi: "팔라비", kamala: "카말라", shiva: "시바", divya: "디비야",
  aditya: "아디티야", ishaan: "이샨", sai: "사이", vikram: "비크람", anna: "안나",
  john: "존", michael: "마이클", ranga: "랑가", deep: "딥", shweta: "슈웨타", abhishek: "아비셰크",
};

test("known names", () => {
  const bad = [];
  for (const [latin, want] of Object.entries(CASES)) {
    const got = toHangul(latin).hangul;
    if (got !== want) bad.push(`${latin}: got ${got}, want ${want}`);
  }
  assert.deepEqual(bad, []);
});

test("multi-word, accents, junk", () => {
  assert.equal(toHangul("  Priya   Sharma ").hangul, "프리야 샤르마");
  assert.equal(toHangul("Zoë").hangul, toHangul("zoe").hangul);
  assert.equal(toHangul("1234 !!").hangul, "");
  assert.equal(toHangul("").words.length, 0);
});

test("never throws on odd input", () => {
  for (const s of ["x", "q", "y", "w", "hhh", "aeiou", "bcdfg", "nnnn", "ngng", "yyy", "www", "shsh", "chch", "a".repeat(60), "o'brien", "jean-luc", "xyzzy", "tsch", "qwerty"]) {
    const r = toHangul(s);
    for (const w of r.words) for (const b of w.blocks) assert.ok(decompose(b.ch), `${s} -> ${b.ch}`);
  }
});

test("compose/decompose/keys", () => {
  assert.equal(compose("ㄹ", "ㅗ"), "로");
  assert.equal(compose("ㅎ", "ㅏ", "ㄴ"), "한");
  assert.deepEqual(decompose("한"), { l: "ㅎ", v: "ㅏ", t: "ㄴ" });
  assert.deepEqual(keystrokes({ l: "ㅎ", v: "ㅏ", t: "ㄴ" }).map((k) => k.key), ["g", "k", "s"]);
  assert.deepEqual(keystrokes({ l: "ㅇ", v: "ㅘ", t: "" }).map((k) => k.key), ["d", "h", "k"]);
  assert.equal(romanize("로한"), "ro-han");
});
