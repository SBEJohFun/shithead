import { maxLevel, xpForLevel } from "./progress.js";
import type { Reward } from "./reward.js";

export function levelMeter(level: number, xp: number, needed = xpForLevel(level)) {
  const meter = document.createElement("span");
  meter.className = "level-meter";
  meter.textContent = level >= maxLevel ? `Level ${level} · Maximallevel` : `Level ${level} · ${xp} / ${needed} EP`;
  const track = document.createElement("span");
  const fill = document.createElement("span");
  fill.style.transform = `scaleX(${level >= maxLevel ? 1 : xp / needed})`;
  track.append(fill);
  meter.append(track);
  return meter;
}

// Der Server meldet den Endstand. Für die Animation den alten Füllstand rekonstruieren.
export function showReward(box: HTMLElement, reward: Reward) {
  const { gained, crystals, levelUp, level, xp, needed, limit } = reward;
  const title = document.createElement("strong");
  title.textContent = limit ? "Tageslimit erreicht – morgen gibt’s wieder EP!"
    : `+${gained} EP` + (crystals ? ` · +${crystals} Kristalle` : "");
  const meter = levelMeter(level, xp, needed);
  box.replaceChildren(title, meter);
  if (levelUp) {
    const notice = document.createElement("span");
    const boxes = levelUp === 1 ? "Eine Lootbox wartet." : `${levelUp} Lootboxen warten.`;
    notice.textContent = `Level ${level} erreicht! ${boxes}`;
    box.append(notice);
  }
  box.hidden = false;
  if (limit || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const fill = meter.querySelector<HTMLElement>(".level-meter > span > span")!;
  const frames: Keyframe[] = [];
  if (levelUp) {
    if (level < maxLevel) {
      let previous = xp - gained;
      for (let i = level - levelUp; i < level; i++) previous += xpForLevel(i);
      frames.push({ transform: `scaleX(${previous / xpForLevel(level - levelUp)})` });
      frames.push({ transform: "scaleX(1)", offset: .55 }, { transform: "scaleX(0)", offset: .56 });
    } else {
      frames.push({ transform: "scaleX(0)" });
    }
    box.animate([{ filter: "brightness(1.6)" }, { filter: "brightness(1)" }], 900);
  } else if (level < maxLevel) {
    frames.push({ transform: `scaleX(${(xp - gained) / needed})` });
  }
  frames.push({ transform: fill.style.transform });
  fill.animate(frames, { duration: levelUp ? 1300 : 850, easing: "ease-out" });
}
