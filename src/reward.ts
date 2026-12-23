// Erfahrungspunkte für Partien gegen Bots (#63). Der Server vergibt die Punkte und prüft Plausibilität.
// Erfolg und Fehlerstatus werden nach der Siegerehrung angezeigt.
import type { Mode } from "./progress.js";

// crystals: in dieser Partie gewonnen, balance: neuer Kristallstand.
export type Reward = {
  gained: number; crystals?: number; balance?: number; levelUp: number; level: number; xp: number; needed: number; limit?: boolean;
};

type Reply = { game?: string; reward?: Reward; error?: string };
let ticket: Promise<Reply> | undefined;
const unavailable = "Wertung unbestätigt. Bitte prüfe deinen Kontostand im Menü.";

async function send(body: object, retry = false): Promise<Reply> {
  try {
    const response = await fetch("./api/account", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(retry ? { ...body, retry } : body),
      signal: AbortSignal.timeout(12000),
    });
    if (response.ok) return await response.json();
    if (response.status === 401) return { error: "Ohne Anmeldung gibt es keine EP." };
    if (response.status === 409) return { error: "Partie nicht mehr gültig. Bitte starte eine neue Runde." };
    if (response.status === 422) return { error: "Keine Wertung. Eine Partie muss 30 Sekunden bis 3 Stunden dauern." };
    if (response.status < 500) return { error: (await response.json()).error || unavailable };
  } catch {
    // Ein verlorener Antworttext bedeutet nicht, dass die Buchung fehlgeschlagen ist.
  }
  if (retry) return { error: unavailable };
  await new Promise(resolve => setTimeout(resolve, 750));
  return send(body, true);
}

export function announceReward(reward: Reward) {
  document.dispatchEvent(new CustomEvent<Reward>("reward", { detail: reward }));
}

export function rewardStart(strategy: Exclude<Mode, "online">, bots: number) {
  ticket = location.hostname.endsWith(".github.io")
    ? Promise.resolve({ error: "Auf GitHub Pages gibt es keine EP." })
    : send({ action: "botStart", strategy, bots });
}

export async function rewardFinish(place: number): Promise<Reward | string> {
  const pending = ticket;
  ticket = undefined;
  const start = await pending;
  if (!start?.game) return start?.error ?? unavailable;
  const data = await send({ action: "botResult", game: start.game, place });
  return data.reward ?? data.error ?? unavailable;
}
