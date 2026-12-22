// SVG auf einem 80 × 60-Pixelraster. Die Beschläge sind auf beiden Seiten gleich.
function mirrored(parts: string) {
  return parts + `<g transform="translate(80 0) scale(-1 1)">${parts}</g>`;
}

export function chest(): HTMLElement {
  const box = document.createElement("div");
  box.className = "loot-chest";
  box.setAttribute("aria-hidden", "true");
  box.innerHTML = `<svg viewBox="0 0 80 60" shape-rendering="crispEdges">
    <path fill="var(--ui-ink)" opacity=".58" d="M10 52h60v3h-5v1H15v-1h-5z"/>
    <g class="chest-shell">
      <path fill="var(--ui-ink)" d="M14 31h52v20h-2v3H16v-3h-2z"/>
      <path fill="var(--ui-edge)" d="M16 33h48v17H16z"/>
      <path fill="var(--ui-plate)" d="M16 38h48v3H16zm0 8h48v4H16z"/>
      <path fill="var(--wood-light)" d="M16 39h48v1H16zm0 3h48v2H16z"/>
      <path fill="var(--primary)" d="M16 42h17v1H16zm31 0h9v1h-9z"/>
      <path fill="#b34f2b" d="M16 48h48v4H16z"/>
      <path fill="#ffb132" d="M16 48h48v2H16z"/>
      <path fill="#fff49c" d="M18 48h16v1H18zm30 0h8v1h-8z"/>
      ${mirrored(`
        <path fill="var(--ui-ink)" d="M19 36h9v9h2v7H17v-6h2z"/>
        <path fill="#a94a28" d="M20 36h7v10h2v5H18v-4h2z"/>
        <path fill="#ffb839" d="M20 37h5v9h2v3h-9v-2h2z"/>
        <path fill="#fff09f" d="M20 39h2v7h-2zm-2 8h7v1h-7z"/>
        <path fill="#5b2435" d="M22 41h2v3h-2zm1 6h2v2h-2z"/>
        <path fill="#ffe490" d="M22 41h2v1h-2z"/>
      `)}
      <path fill="var(--ui-ink)" d="M13 31h54v8H13z"/>
      <path fill="#d67031" d="M15 34h50v4H15z"/>
      <path fill="#ffcc58" d="M15 34h50v2H15z"/>
      <path fill="#fff6ca" d="M16 34h14v1H16zm34 0h11v1H50z"/>
      <g class="chest-lid">
        <path fill="var(--ui-ink)" d="M13 34V24h2v-3h3v-3h4v-2h36v2h4v3h3v3h2v10z"/>
        <path fill="var(--ui-edge)" d="M15 32v-8h2v-2h3v-2h4v-2h32v2h4v2h3v2h2v8z"/>
        <path fill="var(--wood-light)" d="M16 26v-2h3v-3h4v-2h34v2h4v3h3v2z"/>
        <path fill="var(--ui-paper)" d="M22 20h36v1H22zm-3 2h13v1H19zm15 0h4v1h-4z"/>
        <path fill="var(--ui-plate)" d="M15 28h50v3H15z"/>
        <path fill="#974029" d="M15 30h50v3H15z"/>
        <path fill="#ffc04c" d="M15 30h50v2H15z"/>
        ${mirrored(`
          <path fill="var(--ui-ink)" d="M19 33V24h2v-3h2v-2h3v-2h8v2h-2v2h-2v3h-2v9z"/>
          <path fill="#b14e28" d="M20 32v-8h2v-3h2v-2h3v-1h5v1h-2v2h-2v3h-1v8z"/>
          <path fill="#ffb431" d="M20 30v-6h2v-3h2v-2h3v-1h4v1h-3v2h-2v3h-1v6z"/>
          <path fill="#fff7a4" d="M20 27v-3h2v-3h2v-2h4v1h-2v2h-2v3h-2v2z"/>
          <path fill="#fff8d8" d="M21 25v-2h4v2z"/>
          <path fill="#723026" d="M22 28h2v2h-2z"/>
        `)}
      </g>
      <g class="chest-flare">
        <path fill="currentColor" d="M15 33v-3h3v-3h44v3h3v3z"/>
        <path fill="#fff" d="M18 33v-2h4v-1h36v1h4v2z"/>
        <path opacity=".6" fill="currentColor" d="M22 32 7 11 31 25 27 3 39 22 47 0 49 23 73 9 58 32Z"/>
        <g transform="translate(40 30)" shape-rendering="geometricPrecision">
          <g transform="rotate(-32) translate(-14 -19)">
            <path fill="var(--ui-paper)" d="M0 0h12v17H0z"/>
            <path fill="#ef3272" d="M2 5h3v2h2V5h3v5H8v2H7v1H5v-1H4v-2H2z"/>
          </g>
          <g transform="rotate(32) translate(2 -19)">
            <path fill="#fff3d4" d="M0 0h12v17H0z"/>
            <path fill="#ed2b55" d="M5 4h2v2h2v2h1v2H9v2H7v2H5v-2H3v-2H2V8h1V6h2z"/>
          </g>
          <path fill="#fff" d="M-7 -24H7v20H-7z"/>
          <path fill="var(--ui-ink)" d="M-1 -21h2v2h2v2h2v5H2v-1H1v2h2v2h-6v-2h2v-2h-1v1h-3v-5h2v-2h2z"/>
        </g>
      </g>
      <path fill="var(--ui-ink)" d="M31 30h3v-3h3v-2h6v2h3v3h3v10h-3v3h-3v3h-6v-3h-3v-3h-3z"/>
      <path fill="#e07b2a" d="M33 31h3v-3h3v-1h2v1h3v3h3v8h-3v3h-3v2h-2v-2h-3v-3h-3z"/>
      <path fill="#ffe179" d="M33 31h3v-3h3v-1h2v1h3v3h3v5H33z"/>
      <path fill="#fffde3" d="M33 32h3v-3h3v-2h2v3h-3v3h-5z"/>
      <path fill="var(--ui-ink)" d="M35 32h3v-2h4v2h3v6h-3v3h-4v-3h-3z"/>
      <g class="chest-gem">
        <path fill="currentColor" d="M36 33h2v-2h4v2h2v4h-2v2h-4v-2h-2z"/>
        <path fill="var(--ui-ink)" opacity=".45" d="M40 35h4v2h-2v2h-4z"/>
        <path fill="white" d="M36 33h2v-2h2v3h-2v1h-2z"/>
      </g>
    </g>
    ${[[9,26],[28,11],[61,12],[72,32],[68,47],[10,43]].map(([x,y]) =>
      `<g transform="translate(${x} ${y})"><path class="chest-star" fill="currentColor" d="M-1 -4h2v3h3v2H1v3h-2V1h-3v-2h3z"/></g>`
    ).join("")}
    <g class="chest-sparks" transform="translate(40 31)">
      ${Array.from({ length: 18 }, (_, i) => {
        const angle = 20 * i + 5;
        const distance = 20 + i % 4 * 3;
        return `<g transform="rotate(${angle})">
          <path style="--flight:-${distance}px;--delay:${290 + i % 3 * 40}ms"
            fill="${["var(--accent)", "var(--ui-paper)", "var(--prize)"][i % 3]}"
            d="${i % 2 ? "M-1 -2h2v4h-2z" : "M-1 -2h2v1h1v2h-1v1h-2v-1h-1v-2h1z"}"/>
        </g>`;
      }).join("")}
    </g>
  </svg>`;
  return box;
}
