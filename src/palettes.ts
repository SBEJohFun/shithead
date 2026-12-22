// Dark ink, plate, bevel, lit edge, lettering, complementary detail, stepped corner.
export type Palette = [string,string,string,string,string,string,number[]];
export const themes: Record<string, Palette> = {
  classic:  ["101621","202b42","624ca4","c3a5ff","fffbed","d4fa83",[4,2,1,1]],
  aurora:   ["090f2b","182c51","40559d","83f3ff","fff9ea","e0afff",[8,6,4,2,2,0]],
  obsidian: ["100e19","282433","795638","f8ce78","fff7de","ffeab6",[5,3,3,1,1]],
  emerald:  ["051d1b","103934","287564","79efbb","f7ffe6","ffdc95",[9,7,5,3,2,1,0]],
  ancient:  ["21151b","462921","975738","ffbf72","fff4d9","a8edee",[1,0,0,0,0]],
  sakura:   ["230f25","452039","9e4771","ffaccb","fff6ee","a8ffdf",[7,4,2,2,1,1]],
  firefly:  ["1d0e20","411c2b","9b423b","ffa659","fff5d5","ffed80",[10,7,4,4,2,2,1]],
  coast:    ["091328","182d50","526c97","afceff","f2f6ff","ffb585",[7,7,3,3,1,1]],
  heimweg:  ["190f26","36203d","a55264","ffd27c","fff4d8","ffac9a",[7,5,3,2,1,1]],
  sommerbrise: ["071927","103141","327b88","78efde","fff5d8","ffbf89",[6,6,3,2,2,1]]
};

// WCAG relative luminance of an opaque sRGB colour.
function luminance(hex: string) {
  const [r,g,b] = [0,2,4].map(offset => {
    const c = parseInt(hex.slice(offset,offset+2),16)/255;
    return c <= .04045 ? c/12.92 : ((c+.055)/1.055)**2.4;
  });
  return .2126*r + .7152*g + .0722*b;
}

// Keep the original shade whenever possible. Otherwise blend towards black
// or white until the rounded 8-bit colour meets the requested luminance.
function shade(hex: string, target: number, lighten: boolean) {
  const channels = [0,2,4].map(offset => parseInt(hex.slice(offset,offset+2),16));
  for (let step=0; step<100; step++) {
    const color = step===0 ? hex : channels.map(c =>
      Math.round(c + ((lighten ? 255 : 0)-c)*step/100).toString(16).padStart(2,"0")
    ).join("");
    if (lighten ? luminance(color)>=target : luminance(color)<=target) return color;
  }
  return lighten ? "ffffff" : "000000";
}

export function readablePalette(source: Palette): Palette {
  const [ink,plate,edge,primary,paper,accent,steps] = source;
  const darkInk = shade(ink,.015,false);
  const darkPlate = shade(plate,.04,false);
  // 7:1 against both surfaces, including reversed text on selected buttons.
  const minimum = 7*(Math.max(luminance(darkInk),luminance(darkPlate))+.05)-.05;
  return [darkInk,darkPlate,edge,shade(primary,minimum,true),
    shade(paper,minimum,true),shade(accent,minimum,true),steps];
}

export function resolveTheme(id: string) {
  const deck = Object.hasOwn(themes,id) ? id : "classic";
  const source = themes[deck];
  const valid = source.slice(0,6).every(c => typeof c==="string" && /^[0-9a-f]{6}$/i.test(c));
  return {deck, values: readablePalette(valid ? source : themes.classic)};
}
