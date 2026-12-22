import test from "node:test";
import assert from "node:assert/strict";
import { themes } from "../dist/src/palettes.js";
import { skinSets } from "../dist/src/catalog.js";

function luminance(hex) {
  const [r,g,b] = hex.match(/../g).map(pair => parseInt(pair,16)/255)
    .map(c => c <= .04045 ? c/12.92 : ((c+.055)/1.055)**2.4);
  return .2126*r + .7152*g + .0722*b;
}

for (const {deck} of skinSets) test(deck + " – Kontrast der UI-Flächen und Beschriftungen", () => {
  const [ink,plate,,accent,paper,detail] = themes[deck];
  for (const [light,dark] of [[paper,plate],[accent,ink],[detail,plate],[paper,ink]]) {
    const contrast = (luminance(light)+.05)/(luminance(dark)+.05);
    assert.ok(contrast >= 7, light + " auf " + dark + " ergibt " + contrast);
  }
});
