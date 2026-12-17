import { deck, type Card } from "./cards.js";
import { afterSkips, nextSeat, zone, type Game, type Move } from "./game.js";
import { unseenCards } from "./memory.js";
import { canPlay, effectiveRank } from "./rules.js";

type Rank = Card["rank"];
type Limit = Rank | undefined;

// Ziehen ohne Zurücklegen: Wahrscheinlichkeit, unter n Karten keinen Treffer zu haben.
export function missChance(total: number, hits: number, n: number): number {
  if (n > total - hits) return 0;
  let p = 1;
  for (let i = 0; i < n; i++) p *= (total - hits - i) / (total - i);
  return p;
}

function groups(cards: readonly Card[], on: Limit) {
  const result = new Map<Rank, number[]>();
  cards.forEach(({ rank }, i) => {
    if (!canPlay(rank, on)) return;
    if (!result.has(rank)) result.set(rank, []);
    result.get(rank)!.push(i);
  });
  return result;
}

// Hohe und flexible Karten sind besonders wertvoll, solange noch nachgezogen wird.
const reserve: Partial<Record<Rank, number>> = {
  "7": 4, "8": 5, "9": 1, J: 2, Q: 3, K: 4, A: 6, "2": 8, "3": 9, "10": 12,
};

// In späten Partien liegen nach Aufnahmen oft beide aktiven Hände offen.
// Für diese Phase minimieren wir den Schaden durch die beste Gegenantwort.
function plan(ours: Card[], theirs: Card[], on: Limit, theirTurn: boolean,
              depth: number, alpha: number, beta: number): number {
  const active = theirTurn ? theirs : ours;
  const sign = theirTurn ? -1 : 1;
  const moves = groups(active, on);
  if (!moves.size) return -sign * (48 + depth);
  const value = (hand: Card[]) => new Set(hand.map(c => c.rank)).size * 6 + hand.length;
  if (!depth) return value(theirs) - value(ours);
  let best = -sign * Infinity;
  for (const rank of moves.keys()) {
    const rest = active.filter(c => c.rank !== rank);
    const next = rank === "10" ? undefined : rank === "3" ? on : rank;
    const again = rank === "8" || rank === "10";
    const score = rest.length ? plan(theirTurn ? ours : rest, theirTurn ? rest : theirs,
      next, again ? theirTurn : !theirTurn, depth - 1, alpha, beta) : sign * (80 + depth);
    if (theirTurn) {
      best = Math.min(best, score);
      beta = Math.min(beta, best);
    } else {
      best = Math.max(best, score);
      alpha = Math.max(alpha, best);
    }
    if (beta <= alpha) break;
  }
  return best;
}

export function chooseHardMove(game: Game, options: number[]): Move {
  const { players, turn, pile, memory } = game;
  const bot = players[turn];
  const nextPlayer = nextSeat(game);
  const duel = nextSeat(game, nextPlayer) === turn;
  const opponent = players[nextPlayer];
  const area = zone(bot);
  if (area === "blind") return options[Math.floor(Math.random() * options.length)];
  const pool = unseenCards(memory, game);
  const on = effectiveRank(pile);
  const opponentLeft = opponent.hand.length + opponent.open.length + opponent.blind.length;
  const late = opponentLeft <= 6;
  function target(seat: number) {
    const player = players[seat];
    const hand = memory.knownHands.get(seat);
    const known = player.hand.length ? deck.filter(c => hand?.has(c.id)) : player.open;
    const unknown = zone(player) === "blind" ? 1 : Math.max(0, player.hand.length - known.length);
    const left = player.hand.length + player.open.length + player.blind.length;
    return { known, unknown, left };
  }
  const nextTarget = target(nextPlayer);
  const { known, unknown } = nextTarget;

  const playedCount = [...memory.plays.values()].reduce((sum, n) => sum + n, 0);

  function misses(limit: Limit, count: number) {
    return missChance(pool.length, pool.filter(c => canPlay(c.rank, limit)).length, count);
  }

  function pressure(limit: Limit, remaining: Card[], size: number, refill: number, responder = nextTarget) {
    const { known, unknown, left } = responder;
    const legal = (c: Card) => canPlay(c.rank, limit);
    const blocked = known.some(legal) ? 0 : misses(limit, unknown);
    // Ein Gegner mit nur einer Karte gewinnt mit jeder gültigen Antwort.
    if (left === 1) return 100 - 1100 * (1 - blocked);

    // Risiko einer Antwort, die uns selbst zum Aufnehmen zwingt.
    const danger = (c: Card) => {
      if (!legal(c)) return false;
      if (c.rank === "8" || c.rank === "10") return true;
      const next = c.rank === "3" ? limit : c.rank;
      return !remaining.some(other => canPlay(other.rank, next));
    };
    const exposed = known.some(danger) ? 1 :
      1 - missChance(pool.length, pool.filter(danger).length, unknown);
    const weight = Math.min(size, 10);
    const risk = exposed * (8 + 2 * weight) / (1 + refill);
    return blocked * ((left <= 6 ? 50 : 8) + 2 * weight) - risk;
  }

  // Suche über eigene Extrazüge. Unbekannte Nachzieh- und Tischkarten
  // werden als Chancen bewertet und nach dem Aufdecken neu eingeplant.
  function search(cards: Card[], limit: Limit, pileSize: number, depth: number) {
    let best = -Infinity;
    let move: Move = "take";
    for (const [rank, indices] of groups(cards, limit)) {
      const remaining = cards.filter(c => c.rank !== rank);
      const n = indices.length;
      const draw = Math.min(game.draw.length, Math.max(0, 3 - remaining.length));
      const later = (area === "hand" ? bot.open.length : 0) + bot.blind.length;
      const play: Move = n === 1 ? indices[0] : indices;
      if (!remaining.length && !draw && !later) return { score: 10000, move: play };

      const next = rank === "10" ? undefined : rank === "3" ? limit : rank;
      const size = rank === "10" ? 0 : pileSize + n;
      const cost = (reserve[rank] ?? 0) * (late ? 0.5 : 2.5);
      let score = (n - 1) * (late ? 9 : 5) - cost;
      const afterSkip = rank === "8" ? afterSkips(game, n) : nextPlayer;
      if (rank === "8" && afterSkip !== turn) {
        score += pressure("8", remaining, size, draw, target(afterSkip));
        if (afterSkip !== nextPlayer && opponentLeft === 1) score += 100;
      } else if (rank === "8" || rank === "10") {
        const follow = remaining.some(c => canPlay(c.rank, next));
        if (follow && depth < 3) {
          score += 4 + search(remaining, next, size, depth + 1).score * 0.95;
        } else {
          const samples = draw || (remaining.length ? 0 : area === "hand" && bot.open.length ? bot.open.length : 1);
          const failure = follow ? 0 : misses(next, samples);
          score += 10 - failure * (40 + 3 * size);
        }
      } else {
        score += pressure(next, remaining, size, draw);
      }
      if (duel && !depth && !game.draw.length && !unknown && known.length && remaining.length && opponentLeft > 1) {
        const again = rank === "8" || rank === "10";
        const forecast = plan(remaining, known, next, !again, 4, -Infinity, Infinity);
        score += forecast * 0.6;
      }
      // Nach mehr als einem Deck an Spielzügen können dieselben Karten
      // zwischen beiden Händen pendeln. Seltener gespielte Alternativen bevorzugen.
      if (!depth && playedCount > deck.length && opponentLeft > 1 && score < 1000) {
        const times = indices.map(i => memory.plays.get(cards[i].id) ?? 0);
        score -= Math.min(24, (playedCount - deck.length) / 3) * Math.max(...times);
      }
      if (score > best) {
        best = score;
        move = play;
      }
    }
    return { score: best, move };
  }

  const result = search(bot[area], on, pile.length, 0);
  // Ein einzelnes Ass ist früh gelegentlich günstiger als eine wertvolle Sonderkarte.
  if (!late && game.draw.length && pile.length === 1 && on === "A" && result.score < -8 &&
      !bot.hand.some(c => c.rank === "A")) return "take";
  return result.move;
}
