import type { Card } from "./cards.js";
import { afterSkips, moveCards, nextSeat, simulate, zone, type Game, type Move } from "./game.js";
import { position } from "./memory.js";
import { canPlay, completesBomb, effectiveRank } from "./rules.js";
import { actions, branch, information, left, solve, winningChain, type Action } from "./search.js";
import { groups, randomFor, style, value, weights } from "./strategy.js";

import { missChance, tempoMove } from "./tempo.js";

type Rank = Card["rank"];
export { missChance };

// In den simulierten Antworten kennt jeder nur seine eigenen aktiven Karten.
// Bei Gefahr wird blockiert. Eine 10 mit direktem Anschluss oder eine Bombe
// ist stärker als eine gewöhnliche hohe Karte.
function reply(g: Game): Action {
  const p = g.players[g.turn];
  const area = zone(p);
  if (area === "blind") return [0];
  const cards = p[area];
  const danger = left(g.players[nextSeat(g)]) <= 3;
  let best = -Infinity;
  let result: Action = "take";
  for (const move of actions(g)) {
    if (move === "take") continue;
    if (move.length === left(p) && !g.draw.length) return move;
    const rank = cards[move[0]].rank;
    const clears = rank === "10" || completesBomb(g.pile, rank, move.length);
    const extra = clears || (rank === "8" && afterSkips(g, move.length) === g.turn);
    const limit = rank === "3" ? effectiveRank(g.pile) : rank;
    const cost = value[rank];
    let score = move.length * 5 - cost;
    if (danger) score += rank === "7" ? 27 : rank === "2" ? 0 : Math.min(cost, 8) * 3;
    if (extra) {
      const remaining = cards.filter((_, i) => !move.includes(i));
      const follow = remaining.length ? remaining : area === "hand" ? p.open : [];
      const safe = clears || follow.some(c => canPlay(c.rank, limit));
      if (safe && !g.draw.length && follow.length && groups(follow) === 1) score += 100;
      else if (safe || g.draw.length || !follow.length) score += 20;
      else score -= 40;
      if (rank === "10" && move.length > 1) score -= 15 * (move.length - 1);
    }
    if (score > best) {
      best = score;
      result = move;
    }
  }
  return result;
}

// Eine Runde bis zum nächsten eigenen regulären Zug, inklusive Extrazügen.
// Bei mehreren Gegnern zählt auch, wem nach einer Aufnahme freie Wahl bleibt.
function rollout(world: Game, move: Action) {
  const me = world.turn;
  const g = branch(world, move);
  // branch kopiert nur die spielende Person. Für weitere Züge die übrigen entkoppeln.
  g.players.forEach((p, i) => {
    if (i !== me) g.players[i] = { hand: p.hand.slice(), open: p.open.slice(), blind: p.blind.slice() };
  });
  let score = 0;
  let passed = false;
  for (let step = 0; step < 8; step++) {
    if (g.finished.length > world.finished.length) {
      const winner = g.finished.at(-1);
      return winner === me ? 1000 - step : -900 + step;
    }
    const mine = g.turn === me;
    if (mine && passed) {
      const p = g.players[me];
      if (!g.pile.length) score += 8;
      else if (zone(p) !== "blind" && actions(g).length === 1) score -= 25 + g.pile.length;
      break;
    }
    if (!mine) passed = true;
    const p = g.players[g.turn];
    const action = reply(g);
    const sign = mine ? 1 : -1;
    if (action === "take") {
      score -= sign * (18 + 5 * groups(g.pile) + (left(p) <= 3 ? 25 : 0));
    } else {
      const area = zone(p);
      if (area === "blind") {
        // Erst nach Festlegung der Aktion die simulierte Blindkarte auswerten.
        const fits = canPlay(p.blind[0].rank, effectiveRank(g.pile));
        score += sign * (fits ? 24 : -28);
      } else {
        const rank = p[area][action[0]].rank;
        if (rank === "10" && g.draw.length) score -= sign * 10;
        if (completesBomb(g.pile, rank, action.length)) score += sign * 28;
      }
      score += sign * (5 + action.length * 2);
    }
    simulate(g, action);
  }
  return score;
}

export function chooseHardMove(g: Game): Move {
  const { turn, players, pile, draw, memory } = g;
  const p = players[turn];
  const area = zone(p);
  const cards = p[area];
  const moves = actions(g);
  if (area === "blind") {
    // Alle verdeckten Plätze sind gleich wahrscheinlich. Nur den Index wählen.
    const index = Math.floor(randomFor(position(g) + memory.plays.size)() * cards.length);
    moves[0] = [index];
  }
  const output = (m: Action): Move => m !== "take" && m.length === 1 ? m[0] : m;
  if (moves.length === 1) return output(moves[0]);
  const finish = moves.find(m => m !== "take" && area !== "blind" && !draw.length && m.length === left(p));
  if (finish) return output(finish);

  // Im Duell führt die einzelne 8 mit anschließender Pflichtaufnahme
  // zur gleichen Hand wie sofortiges Aufnehmen. Erst die 8 ausspielen.
  if (area === "hand" && !draw.length && moves.length === 2 && moves[1] === "take" &&
      moves[0] !== "take" && cards[moves[0][0]].rank === "8" && afterSkips(g, 1) === turn &&
      cards.every(c => c.rank === "8" || !canPlay(c.rank, "8"))) return output(moves[0]);

  const info = information(g);
  const key = position(g);
  const repeats = memory.visits.get(key);
  const random = randomFor(key + p.hand.map(c => c.id).sort().join() + memory.plays.size);
  const active = players.length - g.finished.length;
  const threat = Math.min(...players.map((other, i) => i === turn || !left(other) ? Infinity : left(other)));
  const mode = style(p.hand, draw.length, threat);
  const samples = info.known ? 1 : draw.length && threat > 6 ? 3 : 6;
  const worlds = Array.from({ length: samples }, () => info.sample(random));
  const endgame = active === 2 && !draw.length && players.reduce((n, other) => n + left(other), 0) <= 10;
  const forced = winningChain(worlds[0]);
  if (forced) return output(forced);
  const blindOnly = players.every((other, seat) => other.hand.length === info.hands[seat].length)
    && players.reduce((n, other) => n + other.blind.length, 0) === info.pool.length;
  const forecast = endgame && (info.known || blindOnly) ?
    solve(worlds[0], moves, info.known ? [] : info.pool) : undefined;
  const on = effectiveRank(pile);
  const next = nextSeat(g);
  const late = threat <= 6;
  const preferred = active === 2 && area !== "blind" && threat > 1 && !(forecast && info.known) ?
    tempoMove(g, info.pool) : undefined;
  const tempo = typeof preferred === "number" ? [preferred] : preferred;

  function pressure(seat: number, limit: Rank | undefined, rest: Card[], size: number, openLeft = p.open) {
    const target = players[seat];
    const known = target.hand.length ? info.hands[seat] : target.open;
    const count = zone(target) === "blind" ? 1 : target.hand.length - info.hands[seat].length;
    const hits = info.pool.filter(c => canPlay(c.rank, limit)).length;
    const blocked = known.some(c => canPlay(c.rank, limit)) ? 0 : missChance(info.pool.length, hits, count);
    const reaction = limit && memory.responses.get(seat)?.get(limit);
    // Aufnehmen ist freiwillig. Beobachtungen sind nur ein schwaches Signal.
    const signal = reaction && count ? (reaction.takes + reaction.tens * 0.5) /
      (4 + reaction.plays + reaction.takes) : 0;
    const danger = left(target);
    if (danger === 1) return -1200 * (1 - blocked);
    const replies = rest.length || draw.length || area !== "hand" ? rest : openLeft;
    const vulnerable = (c: Card) => {
      if (!canPlay(c.rank, limit)) return false;
      if (c.rank === "10" || c.rank === "8") return true;
      return !replies.some(r => canPlay(r.rank, c.rank === "3" ? limit : c.rank));
    };
    const exposed = known.some(vulnerable) ? 1 :
      1 - missChance(info.pool.length, info.pool.filter(vulnerable).length, count);
    const refill = Math.min(draw.length, Math.max(0, 3 - rest.length));
    const risk = exposed * (8 + 2 * Math.min(10, size)) / (1 + refill);
    return weights.pressure * (blocked * ((danger <= 6 ? 55 : 8) + 2 * Math.min(10, size))
      + signal * 9 - (active === 2 ? risk : 0));
  }

  function evaluate(move: Action, i: number) {
    const projected = forecast?.[i] ?? 0;
    if (Math.abs(projected) >= 10000) return projected;
    let score = info.known ? projected * 0.6 : projected * 0.25;
    // Tempo kennt nur Handkarten. Mitgespielte offene Karten (#54) ändern den Anschluss nicht.
    const own = move === "take" || area !== "hand" ? move : move.filter(j => j < p.hand.length);
    const match = tempo === move || (Array.isArray(tempo) && own !== "take" &&
      tempo.length === own.length && own[0] === tempo[0]);
    // Mit unvollständigen Informationen wiegt ein verlässlicher Anschluss
    // schwerer als kleine Vorteile in den wenigen Stichproben.
    if (match) score += late ? 65 : 28;
    let action = "take";
    if (move === "take") {
      const after = p.hand.concat(pile);
      const added = groups(after) - groups(p.hand);
      const gain = pile.reduce((s, c) => s + value[c.rank], 0);
      const bomb = pile.some(c => after.filter(a => a.rank === c.rank).length === 4);
      const time = Math.min(1, draw.length / (active * 4));
      score += weights.pickup * (gain * 0.65 + (bomb ? 32 : 0) + (mode === "collect" ? 6 : 0));
      score -= 13 + added * (14 - 8 * time) + pile.length * 3 + (area === "hand" ? 0 : 20);
      score += pressure(next, undefined, after, 0);
    } else if (area === "blind") {
      action = "blind";
      const good = info.pool.filter(c => canPlay(c.rank, on)).length;
      score += 40 + 40 * good / Math.max(1, info.pool.length);
    } else {
      const rank = cards[move[0]].rank;
      const n = move.length;
      action = rank + ":" + n;
      const bomb = completesBomb(pile, rank, n);
      const clear = rank === "10" || bomb;
      const limit = clear ? undefined : rank === "3" ? on : rank;
      const responder = clear ? turn : rank === "8" ? afterSkips(g, n) : next;
      const rest = cards.filter((_, j) => !move.includes(j));
      const openLeft = area === "hand" ? p.open.filter((_, k) => !move.includes(p.hand.length + k)) : [];
      const cost = value[rank];
      const saved = groups(cards) - groups(rest);
      score += saved * 7 + (n - 1) * (mode === "combine" ? 8 : 5);
      score -= weights.reserve * cost * (late ? 0.4 : 1.7);
      if (mode === "attack" && cost >= 6 && cost < 10) score += 4;
      if (mode === "probe" && (rank === "9" || rank === "J")) score += 3;
      if (mode === "low" && cost < 3) score += 4;
      if (bomb) score += 95;
      if (rank === "10" && n > 1 && !bomb) score -= 70 * (n - 1);
      if (rank === "10" && area === "open" && rest.length) score -= 35 * weights.transition;
      if (responder !== turn) {
        score += pressure(responder, limit, rest, pile.length + n, openLeft);
        if (responder !== next && left(players[next]) <= 2) score += 60;
        const known = players[responder].hand.length ? info.hands[responder] : players[responder].open;
        if (known.some(c => c.rank === "10") && !known.some(c => c.rank !== "10" && canPlay(c.rank, limit))
            && left(players[responder]) > 2) score += 12 - cost;
      } else {
        if (rank === "8" && !bomb && next !== turn && active > 2 && threat <= 2) score += 120;
        const follow = rest.length ? rest : openLeft;
        if (!draw.length && !follow.length && p.blind.length && clear) score += 70 * weights.transition;
        else if (!draw.length && follow.length && !follow.some(c => canPlay(c.rank, limit))) score -= 35;
        else if (follow.length && !draw.length) {
          // Ein Extrazug lohnt sich besonders, wenn er in eine sichere Blockade mündet.
          let best = -Infinity;
          for (const card of follow) {
            if (!canPlay(card.rank, limit)) continue;
            const on = card.rank === "3" ? limit : card.rank;
            const reply = follow.filter(c => c.rank !== card.rank);
            const block = card.rank === "10" || card.rank === "8" ? 7 :
              pressure(next, on, reply, clear ? 1 : pile.length + n + 1);
            best = Math.max(best, block + 5 * (follow.length - reply.length - 1)
              - value[card.rank] * (late ? 0.25 : 1));
          }
          score += 4 + Math.max(-35, best);
        } else score += 9;
      }
      // Chance auf die vierte Karte in den eigenen Nachziehkarten. Bereits offene
      // oder entfernte Exemplare sind nicht im Pool. Eine 3 bricht die Serie.
      if (!clear && draw.length && completesBomb(pile, rank, n + 1)) {
        const refill = Math.min(draw.length, Math.max(0, 3 - rest.length));
        const hits = info.pool.filter(c => c.rank === rank).length;
        score += (responder === turn ? 45 : 8) * (1 - missChance(info.pool.length, hits, refill));
      }
    }
    const avg = worlds.reduce((sum, world) => sum + rollout(world, move), 0) / samples;
    const danger = active > 2 || threat <= 2 || Math.abs(avg) >= 300;
    score += danger ? avg : avg * (late ? 0.3 : 0.1);
    const visits = repeats?.get(action) ?? 0;
    if (visits && Math.abs(avg) < 800) score -= Math.min(500, visits * 55);
    if (!draw.length && move !== "take" && area !== "blind" && threat > 1) {
      const times = Math.max(...moveCards(p, move).map(c => memory.plays.get(c.id) ?? 0));
      score -= Math.min(36, Math.max(0, times - 1) * 5);
    }
    // Nur fast gleichwertige Züge variieren, keine erkannten Gewinne aufgeben.
    return score + random() * (late ? 0.2 : 2);
  }

  let best = -Infinity;
  let chosen = moves[0];
  moves.forEach((move, i) => {
    const score = evaluate(move, i);
    if (score > best) {
      best = score;
      chosen = move;
    }
  });
  return output(chosen);
}
