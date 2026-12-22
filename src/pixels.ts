// Kleine Pixel-Formen für die Bomben. Nur ganzzahlige Rechtecke, keine Kantenglättung.
type Context = CanvasRenderingContext2D;

export function box(g: Context, x: number, y: number, w: number, h: number, color: string) {
  g.fillStyle = color;
  g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function line(g: Context, x: number, y: number, endX: number, endY: number, thickness: number, color: string) {
  const dx = endX - x, dy = endY - y;
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))));
  const offset = Math.floor(thickness / 2);
  for (let i = 0; i <= steps; i++) {
    box(g, x + dx * i / steps - offset, y + dy * i / steps - offset, thickness, thickness, color);
  }
}

export function disk(g: Context, x: number, y: number, radius: number, color: string) {
  const r = Math.round(radius);
  if (r <= 0) return;
  for (let j = -r; j <= r; j++) {
    const w = Math.round(Math.sqrt(r * r - j * j));
    box(g, x - w, y + j, 2 * w + 1, 1, color);
  }
}
