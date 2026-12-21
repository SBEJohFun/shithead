// Erfahrungspunkte für Partien gegen Bots (#63). Der Server vergibt die Punkte und prüft Plausibilität.
// Ohne Anmeldung oder auf GitHub Pages passiert nichts. Ergebnisse kommen als Ereignis "reward".
import type { Mode } from "./progress.js";

// crystals: in dieser Partie gewonnen, balance: neuer Kristallstand.
export type Reward = {
  gained: number; crystals?: number; balance?: number; levelUp: number; level: number; xp: number; needed: number; limit?: boolean;
};

let ticket: Promise<string | undefined> | undefined;

async function send(body: object) {
  const response = await fetch("./api/account", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    signal: AbortSignal.timeout(12000),
  });
  return response.ok ? response.json() : undefined;
}

export function announceReward(reward: Reward) {
  document.dispatchEvent(new CustomEvent<Reward>("reward", { detail: reward }));
}

export function rewardStart(strategy: Exclude<Mode, "online">, bots: number) {
  ticket = location.hostname.endsWith(".github.io") ? undefined
    : send({ action: "botStart", strategy, bots }).then(data => data?.game, () => undefined);
}

export async function rewardFinish(place: number) {
  // Erst lösen, dann warten: Eine Revanche während des Wartens bekommt ihr eigenes Ticket.
  const pending = ticket;
  ticket = undefined;
  const game = await pending;
  if (!game) return;
  const data = await send({ action: "botResult", game, place }).catch(() => undefined);
  if (data?.reward) announceReward(data.reward);
}
