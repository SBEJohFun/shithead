import test from "node:test";
import assert from "node:assert/strict";
import { themes, readablePalette, resolveTheme } from "../dist/src/palettes.js";
import { catalog } from "../dist/src/catalog.js";

function luminance(hex) {
  const [r,g,b] = hex.match(/../g).map(pair => parseInt(pair,16)/255)
    .map(c => c <= .04045 ? c/12.92 : ((c+.055)/1.055)**2.4);
  return .2126*r + .7152*g + .0722*b;
}

for (const {id: deck} of catalog.filter(entry => entry.kind === "deck")) test(deck + " – Kontrast der UI-Flächen und Beschriftungen", () => {
  const [ink,plate,,accent,paper,detail] = themes[deck];
  for (const [light,dark] of [[paper,plate],[accent,ink],[detail,plate],[paper,ink]]) {
    const contrast = (luminance(light)+.05)/(luminance(dark)+.05);
    assert.ok(contrast >= 7, light + " auf " + dark + " ergibt " + contrast);
  }
});

function checkSurfaces([ink,plate,,primary,paper,accent]) {
  for (const dark of [ink,plate]) {
    assert.ok(luminance(dark) <= .04);
    for (const light of [primary,paper,accent]) {
      const ratio = (luminance(light)+.05)/(luminance(dark)+.05);
      assert.ok(ratio >= 7, light + " auf " + dark + " ergibt " + ratio);
    }
  }
}

test("Auch Rosa auf Rosa wird lesbar, ohne die Vorlage zu ändern", () => {
  const pink = [...Array(6).fill("ff99dd"),[2,1]];
  const original = structuredClone(pink);
  const corrected = readablePalette(pink);
  checkSurfaces(corrected);
  assert.deepEqual(pink, original);
  assert.deepEqual(readablePalette(corrected), corrected);
  assert.deepEqual(corrected[6], pink[6]);
});

test("Alle aktiven Paletten sichern auch die Primärfarbe auf beiden Flächen ab", () => {
  for (const deck of Object.keys(themes)) checkSurfaces(resolveTheme(deck).values);
  assert.deepEqual(resolveTheme("sakura").values, themes.sakura);
});

test("Unbekannte Decks verwenden die klassische Palette und das klassische Symbol", () => {
  for (const id of ["", "unknown", "__proto__", "constructor"]) {
    assert.deepEqual(resolveTheme(id), resolveTheme("classic"));
  }
});
