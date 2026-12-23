import test from "node:test";
import assert from "node:assert/strict";
import { addXp, crystalReward, xpForLevel, xpReward } from "../dist/src/progress.js";
import { createAccounts, botLimits } from "../accounts.mjs";
import { createStore } from "../store.mjs";
import { handle, setRewarder } from "../rooms.mjs";

test("Bessere Plätze und schwerere Bots bringen mehr Punkte", () => {
  assert.equal(xpReward("einfach", 2, 2), 10);
  assert.equal(xpReward("einfach", 1, 2), 20);
  assert.ok(xpReward("schwer", 1, 4) > xpReward("normal", 1, 4));
  assert.ok(xpReward("normal", 1, 4) > xpReward("normal", 2, 4));
  assert.ok(xpReward("online", 1, 2) > xpReward("einfach", 1, 2));
});

test("Der Bedarf steigt mit dem Level und Überschuss wird mitgenommen", () => {
  assert.equal(xpForLevel(1), 50);
  assert.equal(xpForLevel(2), 75);
  assert.equal(xpReward("online", 2, 2), 50);
  assert.ok(xpForLevel(5) > xpForLevel(4));
  assert.deepEqual(addXp({ level: 1, xp: 40 }, 20), { level: 2, xp: 10, ups: 1 });
  assert.deepEqual(addXp({ level: 1, xp: 0 }, 260), { level: 4, xp: 35, ups: 3 });
  assert.deepEqual(addXp({ level: 100, xp: 0 }, 500), { level: 100, xp: 0, ups: 0 });
});

async function setup() {
  let time = Date.UTC(2026, 11, 21, 12);
  const store = createStore({ env: {} });
  const accounts = createAccounts(store, { now: () => time });
  const { session } = await accounts.register({ name: "Spieler", password: "geheim1" });
  return { store, accounts, session, tick: ms => { time += ms; } };
}

test("Partien gegen Bots zählen nur mit Ticket, plausibler Dauer und gültigem Platz", async () => {
  const { store, accounts, session, tick } = await setup();
  assert.throws(() => accounts.botStart("fremd", { bots: 1, strategy: "einfach" }), { status: 401 });
  assert.throws(() => accounts.botStart(session, { bots: 4, strategy: "einfach" }), /Ungültige/);
  assert.throws(() => accounts.botResult(session, { game: "erfunden", place: 1 }), { status: 409 });

  let { game } = accounts.botStart(session, { bots: 1, strategy: "einfach" });
  tick(5000);
  assert.throws(() => accounts.botResult(session, { game, place: 1 }), { status: 422 });
  // Ein Ticket gilt nur einmal.
  assert.throws(() => accounts.botResult(session, { game, place: 1 }), { status: 409 });

  ({ game } = accounts.botStart(session, { bots: 3, strategy: "schwer" }));
  tick(botLimits.minMs);
  assert.throws(() => accounts.botResult(session, { game, place: 5 }), /Platz/);

  ({ game } = accounts.botStart(session, { bots: 3, strategy: "schwer" }));
  tick(botLimits.minMs);
  const { reward, account } = accounts.botResult(session, { game, place: 1 });
  assert.equal(reward.gained, xpReward("schwer", 1, 4));
  const expected = addXp({ level: 1, xp: 0 }, reward.gained);
  assert.equal(reward.levelUp, expected.ups);
  assert.equal(account.level, expected.level);
  assert.equal(account.xp, expected.xp);
  assert.equal(store.data.accounts.spieler.xp, expected.xp);
  assert.equal(reward.crystals, 25);
  assert.equal(account.crystals, 25);
  assert.equal(reward.balance, 25);
});

test("Einfach bringt 5 Kristalle je Platzierungsstufe", () => {
  assert.deepEqual([1, 2, 3, 4].map(place => crystalReward(place, 4)), [20, 15, 10, 5]);
  assert.deepEqual([1, 2].map(place => crystalReward(place, 2)), [10, 5]);
});

test("Ein Levelaufstieg schreibt eine Lootbox gut, das Tageslimit bremst", async () => {
  const { store, accounts, session, tick } = await setup();
  store.change(data => { data.accounts.spieler.xp = 45; });
  let { game } = accounts.botStart(session, { bots: 1, strategy: "einfach" });
  tick(botLimits.minMs);
  const first = accounts.botResult(session, { game, place: 1 });
  assert.equal(first.reward.levelUp, 1);
  assert.equal(first.account.level, 2);
  assert.equal(first.account.boxes, 1);
  store.change(data => { data.accounts.spieler.botGames.count = botLimits.daily; });
  ({ game } = accounts.botStart(session, { bots: 1, strategy: "einfach" }));
  tick(botLimits.minMs);
  const capped = accounts.botResult(session, { game, place: 1 });
  assert.equal(capped.reward.gained, 0);
  assert.equal(capped.reward.limit, true);
  // Am nächsten Tag zählt es wieder.
  tick(24 * 60 * 60 * 1000);
  ({ game } = accounts.botStart(session, { bots: 1, strategy: "einfach" }));
  tick(botLimits.minMs);
  assert.ok(accounts.botResult(session, { game, place: 1 }).reward.gained > 0);
});

test("Online-Partien vergeben Punkte an eingeloggte Spieler nach Platz", async t => {
  const { accounts, session } = await setup();
  setRewarder((user, place, players) => accounts.reward(user, "online", place, players));
  t.after(() => setRewarder(undefined));
  accounts.chooseStarter(session, { avatar: "A1" });
  const user = accounts.user(session);
  const host = handle({ action: "create" }, undefined, user);
  const id = host.room.id;
  const guest = handle({ action: "join", id, name: "Gast" });
  let state = handle({ action: "start", id, revision: guest.room.revision }, host.token);
  handle({ action: "select", id, indices: [0, 1, 2] }, host.token);
  handle({ action: "select", id, indices: [0, 1, 2] }, guest.token);
  const tokens = [host.token, guest.token];
  // Beide nehmen auf oder spielen die erste legale Karte, bis die Partie endet.
  for (let i = 0; i < 2000; i++) {
    state = handle({ action: "state", id }, host.token).room;
    if (state.phase === "end") break;
    const seat = state.board.turn;
    const mine = handle({ action: "state", id }, tokens[seat]).room;
    const legal = mine.board.choices;
    const move = legal.length ? [legal[0]] : "take";
    handle({ action: "move", id, revision: mine.revision, move }, tokens[seat]);
  }
  assert.equal(state.phase, "end");
  const mine = handle({ action: "state", id }, host.token).room;
  assert.ok(mine.reward.gained === xpReward("online", 1, 2) || mine.reward.gained === xpReward("online", 2, 2));
  const expected = addXp({ level: 1, xp: 0 }, mine.reward.gained);
  assert.equal(accounts.me(session).xp, expected.xp);
  assert.equal(accounts.me(session).level, expected.level);
  assert.equal(handle({ action: "state", id }, guest.token).room.reward, undefined);
});

test("Botbonus skaliert mit besiegten Gegnern, Online bleibt unverändert", () => {
  for (const [mode, xp] of [
    ["einfach", 10], ["normal", 15], ["schwer", 25], ["online", 50]
  ]) {
    for (let players = 2; players <= 4; players++) {
      for (let place = 1; place <= players; place++) {
        const beaten = players - place;
        assert.equal(crystalReward(place, players, mode), 5 + 5 * beaten + (mode === "schwer" && beaten ? 5 : 0));
        assert.equal(xpReward(mode, place, players), xp + beaten * (mode === "online" ? 20 : xp));
      }
    }
  }
});

test("Platz zwei gegen drei schwere Bots übersteht Neustart und verlorene Antwort", async () => {
  const { store, accounts, session, tick } = await setup();
  const { game } = accounts.botStart(session, { bots: 3, strategy: "schwer" });
  assert.equal(accounts.me(session).botTicket, undefined);
  tick(botLimits.minMs);
  const restarted = createAccounts(store, { now: () => Date.UTC(2026, 11, 21, 12, 1) });
  const result = restarted.botResult(session, { game, place: 2 });
  assert.equal(result.reward.gained, 75);
  assert.equal(result.reward.crystals, 20);
  assert.equal(result.account.level, 2);
  assert.equal(result.account.xp, 25);
  assert.equal(result.account.botReceipt, undefined);
  assert.deepEqual(restarted.botResult(session, { game, place: 2, retry: true }), result);
  assert.equal(store.data.accounts.spieler.botGames.count, 1);
  assert.throws(() => restarted.botResult(session, { game, place: 1, retry: true }), { status: 409 });
});

test("Siegerehrung erhält nach Antwortverlust den Beleg und bei Ablehnung eine Erklärung", async () => {
  const { rewardStart, rewardFinish } = await import("../dist/src/reward.js");
  const original = globalThis.fetch;
  globalThis.location = { hostname: "localhost" };
  const expected = { gained: 75, crystals: 20, levelUp: 1, level: 2, xp: 25, needed: 75 };
  const calls = [];
  try {
    globalThis.fetch = async (_, options) => {
      const body = JSON.parse(options.body);
      calls.push(body);
      if (body.action === "botStart") return Response.json({ game: "test" });
      if (!body.retry) throw new Error("offline");
      return Response.json({ reward: expected });
    };
    rewardStart("schwer", 3);
    assert.deepEqual(await rewardFinish(2), expected);
    assert.deepEqual(calls[2], { ...calls[1], retry: true });
    globalThis.fetch = async () => Response.json({}, { status: 401 });
    rewardStart("schwer", 3);
    assert.match(await rewardFinish(2), /Anmeldung/);
  } finally {
    globalThis.fetch = original;
    delete globalThis.location;
  }
});
