// Accounts (#59): Registrieren, Anmelden, Abmelden. Daten liegen im Store aus #58.
// Passwörter nur als scrypt-Hash mit Salt. Das Cookie enthält nur einen zufälligen Sitzungsschlüssel,
// im Store steht davon nur der SHA-256-Hash.
import { createHash, randomBytes, randomInt, scrypt, timingSafeEqual } from "node:crypto";
import { accountDefaults } from "./store.mjs";
import { avatarLook, starCost, maxStars } from "./dist/src/avatars.js";
import { item, owns } from "./dist/src/catalog.js";
import { addXp, crystalReward, xpForLevel, xpReward } from "./dist/src/progress.js";
import { boxPrice, rollLoot } from "./dist/src/loot.js";

const secureRandom = () => randomInt(2 ** 47) / 2 ** 47;

// Partien gegen Bots laufen im Browser. Der Server prüft nur Plausibilität (#63):
// Ticket vom Start, Mindest- und Höchstdauer, Platz im gültigen Bereich, Tageslimit.
const strategies = ["einfach", "normal", "schwer"];
export const botLimits = { minMs: 30 * 1000, maxMs: 3 * 60 * 60 * 1000, daily: 30 };

export { avatarLook, starCost, maxStars };


export const starterAvatars = ["A1", "A2", "A3", "A4", "A5", "A6", "A7", "A8", "A9", "A10"];

// Darf der Account diesen Avatar zeigen? Nur freigeschaltete (#62). Vor der Wahl des Startavatars keiner.
export function allowedAvatar(account, id) {
  return item(id)?.kind === "avatar" && owns(account.unlocked, id);
}

// Aktive Auswahl (#61): nur bekannte und freigeschaltete Gegenstände der passenden Art.
export function checkSelection(account, kind, id) {
  const entry = item(id);
  if (!entry || entry.kind !== kind) throw new AccountError("Unbekannter Gegenstand.");
  if (kind === "avatar" ? !allowedAvatar(account, id) : !owns(account.unlocked, id)) {
    throw new AccountError("Dieser Gegenstand ist noch nicht freigeschaltet.", 403);
  }
  return id;
}

export class AccountError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

export const sessionDays = 30;
const day = 24 * 60 * 60 * 1000;
const maxSessions = 10; // pro Account, älteste fliegen raus
const maxFailures = 5; // danach wird gebremst
const lockMs = 60 * 1000;
const maxRegistrations = 5; // pro Adresse und Stunde

const hashSession = key => createHash("sha256").update(key).digest("base64url");

function derive(password, salt) {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, 32, { N: 16384, r: 8, p: 1 }, (error, key) => error ? reject(error) : resolve(key));
  });
}

export async function hashPassword(password) {
  const salt = randomBytes(16);
  return "scrypt$" + salt.toString("base64url") + "$" + (await derive(password, salt)).toString("base64url");
}

export async function checkPassword(password, stored) {
  const [kind, salt, hash] = String(stored).split("$");
  if (kind !== "scrypt" || !salt || !hash) return false;
  const expected = Buffer.from(hash, "base64url");
  const actual = await derive(password, Buffer.from(salt, "base64url"));
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function checkName(value) {
  const name = typeof value === "string" ? value.trim() : "";
  if (!/^[A-Za-z0-9ÄÖÜäöüß_.-]{3,16}$/.test(name)) {
    throw new AccountError("Benutzername: 3 bis 16 Zeichen aus Buchstaben, Ziffern, Punkt, Unterstrich oder Bindestrich.");
  }
  return name;
}

export function checkPasswordRules(value) {
  if (typeof value !== "string" || value.length < 6 || value.length > 10 || /[\x00-\x1f]/.test(value)) {
    throw new AccountError("Das Passwort muss 6 bis 10 Zeichen haben.");
  }
  return value;
}

// Öffentliche Sicht auf den eigenen Account. Hash und Sitzungen verlassen den Server nie.
function publicAccount(account) {
  const { hash, created, botTicket, botReceipt, ...rest } = account;
  return rest;
}

export function createAccounts(store, { now = Date.now } = {}) {
  const failures = new Map(); // Benutzername oder Adresse -> { count, until }
  const registrations = new Map(); // Adresse -> Zeitpunkte
  const dummy = hashPassword("dummy-password");


  // Punkte und Kristalle gutschreiben. Jeder Levelaufstieg bringt eine ungeöffnete Lootbox (#64).
  function reward(account, mode, place, players) {
    const gained = xpReward(mode, place, players);
    const crystals = crystalReward(place, players, mode);
    const next = addXp(account, gained);
    store.change(() => {
      account.level = next.level;
      account.xp = next.xp;
      account.boxes += next.ups;
      account.crystals += crystals;
    });
    return { gained, crystals, balance: account.crystals, levelUp: next.ups, level: next.level, xp: next.xp,
      needed: xpForLevel(next.level) };
  }

  function signedIn(key) {
    const id = sessionAccount(key);
    if (!id) throw new AccountError("Bitte melde dich an.", 401);
    return id;
  } // gleiche Rechenzeit für unbekannte Namen

  function locked(keys) {
    const t = now();
    for (const key of keys) {
      const entry = failures.get(key);
      if (entry?.until > t) {
        throw new AccountError("Zu viele Fehlversuche. Bitte warte " + Math.ceil((entry.until - t) / 1000) + " Sekunden.", 429);
      }
    }
  }

  function fail(keys) {
    const t = now();
    for (const key of keys) {
      const entry = failures.get(key) ?? { count: 0, until: 0 };
      entry.count++;
      if (entry.count >= maxFailures) {
        entry.until = t + lockMs;
        entry.count = 0;
      }
      failures.set(key, entry);
    }
    if (failures.size > 10000) failures.clear();
  }

  function startSession(data, id) {
    const key = randomBytes(32).toString("base64url");
    const t = now();
    // Abgelaufene Sitzungen aufräumen und pro Account begrenzen.
    const own = [];
    for (const [hash, session] of Object.entries(data.sessions)) {
      if (t - session.seen > sessionDays * day) delete data.sessions[hash];
      else if (session.account === id) own.push([hash, session.seen]);
    }
    own.sort((a, b) => a[1] - b[1]);
    while (own.length >= maxSessions) delete data.sessions[own.shift()[0]];
    data.sessions[hashSession(key)] = { account: id, created: t, seen: t };
    return key;
  }

  // Liefert den Account-Schlüssel zu einem Cookie oder undefined.
  function sessionAccount(key) {
    if (typeof key !== "string" || !key) return undefined;
    const hash = hashSession(key);
    const session = store.data.sessions[hash];
    if (!session) return undefined;
    const t = now();
    if (t - session.seen > sessionDays * day || !store.data.accounts[session.account]) {
      store.change(data => { delete data.sessions[hash]; });
      return undefined;
    }
    // Höchstens einmal am Tag speichern, damit nicht jede Anfrage einen Commit auslöst.
    if (t - session.seen > day) store.change(() => { session.seen = t; });
    return session.account;
  }

  return {
    sessionAccount,
    reward,

    botStart(key, request) {
      const id = signedIn(key);
      const { bots, strategy } = request;
      if (!Number.isInteger(bots) || bots < 1 || bots > 3 || !strategies.includes(strategy)) {
        throw new AccountError("Ungültige Partie.");
      }
      const game = randomBytes(12).toString("base64url");
      // Das Ticket muss einen Neustart zwischen Ausgabe und Abrechnung überstehen.
      store.change(() => {
        store.data.accounts[id].botTicket = { game, bots, strategy, started: now() };
      });
      return { game };
    },

    botResult(key, request) {
      const id = signedIn(key);
      const account = store.data.accounts[id];
      const receipt = account.botReceipt;
      if (request.retry === true && receipt && receipt.game === request.game && receipt.place === request.place) {
        return { account: publicAccount(account), reward: receipt.reward };
      }
      const ticket = account.botTicket;
      if (!ticket || ticket.game !== request.game) throw new AccountError("Diese Partie ist nicht bekannt.", 409);
      store.change(() => { delete account.botTicket; });
      const elapsed = now() - ticket.started;
      if (elapsed < botLimits.minMs || elapsed > botLimits.maxMs) {
        throw new AccountError("Diese Partie wird nicht gewertet.", 422);
      }
      const players = ticket.bots + 1;
      if (!Number.isInteger(request.place) || request.place < 1 || request.place > players) {
        throw new AccountError("Ungültiger Platz.");
      }
      const today = new Date(now()).toISOString().slice(0, 10);
      const count = account.botGames?.day === today ? account.botGames.count : 0;
      if (count >= botLimits.daily) {
        return { account: publicAccount(account), reward: { gained: 0, crystals: 0, balance: account.crystals, levelUp: 0, limit: true,
          level: account.level, xp: account.xp, needed: xpForLevel(account.level) } };
      }
      store.change(() => { account.botGames = { day: today, count: count + 1 }; });
      const result = reward(account, ticket.strategy, request.place, players);
      store.change(() => {
        account.botReceipt = { game: ticket.game, place: request.place, reward: result };
      });
      return { account: publicAccount(account), reward: result };
    },

    user(key) {
      const id = sessionAccount(key);
      return id ? store.data.accounts[id] : undefined;
    },

    async register(request, address = "") {
      const name = checkName(request.name);
      const password = checkPasswordRules(request.password);
      const id = name.toLowerCase();
      const t = now();
      const recent = (registrations.get(address) ?? []).filter(time => t - time < 60 * 60 * 1000);
      if (recent.length >= maxRegistrations) {
        throw new AccountError("Zu viele neue Accounts von diesem Gerät. Bitte später erneut versuchen.", 429);
      }
      if (store.data.accounts[id]) throw new AccountError("Dieser Benutzername ist bereits vergeben.", 409);
      const hash = await hashPassword(password);
      // Während des Hashens könnte derselbe Name angelegt worden sein.
      if (store.data.accounts[id]) throw new AccountError("Dieser Benutzername ist bereits vergeben.", 409);
      recent.push(t);
      registrations.set(address, recent);
      const session = store.change(data => {
        data.accounts[id] = { name, hash, created: t, ...accountDefaults() };
        return startSession(data, id);
      });
      return { session, account: publicAccount(store.data.accounts[id]) };
    },

    async login(request, address = "") {
      const name = typeof request.name === "string" ? request.name.trim() : "";
      const password = typeof request.password === "string" ? request.password : "";
      const id = name.toLowerCase();
      const keys = ["name:" + id, "address:" + address];
      locked(keys);
      const account = store.data.accounts[id];
      const ok = await checkPassword(password, account ? account.hash : await dummy) && Boolean(account);
      if (!ok) {
        fail(keys);
        throw new AccountError("Benutzername oder Passwort ist falsch.", 401);
      }
      for (const key of keys) failures.delete(key);
      const session = store.change(data => startSession(data, id));
      return { session, account: publicAccount(account) };
    },

    logout(key) {
      if (typeof key !== "string" || !key) return;
      const hash = hashSession(key);
      if (store.data.sessions[hash]) store.change(data => { delete data.sessions[hash]; });
    },

    // Avatar um einen Stern aufwerten (#65). Der Server prüft Besitz und Kristalle und bucht sofort.
    upgrade(key, request) {
      const account = store.data.accounts[signedIn(key)];
      const id = request.avatar;
      if (item(id)?.kind !== "avatar") throw new AccountError("Unbekannter Avatar.");
      if (!allowedAvatar(account, id)) throw new AccountError("Dieser Avatar ist noch nicht freigeschaltet.", 403);
      account.stars ??= {};
      const stars = account.stars[id] ?? 0;
      if (stars >= maxStars) throw new AccountError("Dieser Avatar hat schon " + maxStars + " Sterne.", 409);
      if (account.crystals < starCost) throw new AccountError("Dafür brauchst du " + starCost + " Kristalle.", 409);
      store.change(() => {
        account.crystals -= starCost;
        account.stars[id] = stars + 1;
        // Wer aufwertet, sieht das neue Design sofort. Zurückwechseln geht mit look.
        (account.looks ??= {})[id] = stars + 1;
      });
      void store.flush();
      return publicAccount(account);
    },

    // Design eines Avatars wählen (#65): jede Stufe von 0 bis zur erreichten Sternstufe, wie in TFT.
    look(key, request) {
      const account = store.data.accounts[signedIn(key)];
      const id = request.avatar;
      if (item(id)?.kind !== "avatar") throw new AccountError("Unbekannter Avatar.");
      if (!allowedAvatar(account, id)) throw new AccountError("Dieser Avatar ist noch nicht freigeschaltet.", 403);
      const stars = account.stars?.[id] ?? 0;
      if (!Number.isInteger(request.stars) || request.stars < 0 || request.stars > stars) {
        throw new AccountError("Diese Stufe hast du für diesen Avatar noch nicht erreicht.", 403);
      }
      if (avatarLook(account, id) !== request.stars) store.change(() => { (account.looks ??= {})[id] = request.stars; });
      return publicAccount(account);
    },

    // Shop (#67): Gegenstand zum Katalogpreis kaufen. Nur Spielwährung, der Server prüft und bucht sofort.
    buy(key, request) {
      const account = store.data.accounts[signedIn(key)];
      const entry = item(request.id);
      if (!entry || entry.free || !(entry.price > 0)) throw new AccountError("Diesen Gegenstand gibt es nicht im Shop.");
      if (!account.starter) throw new AccountError("Wähle zuerst deinen Startavatar.", 409);
      if (owns(account.unlocked, entry.id)) throw new AccountError("Das gehört dir schon.", 409);
      if (account.crystals < entry.price) throw new AccountError("Dafür brauchst du " + entry.price + " Kristalle.", 409);
      store.change(() => {
        account.crystals -= entry.price;
        account.unlocked.push(entry.id);
      });
      void store.flush();
      return publicAccount(account);
    },

    // Eine Bestätigung bezieht sich auf den angezeigten Preis und Kontostand.
    buyBox(key, request) {
      const account = store.data.accounts[signedIn(key)];
      if (!account.starter) throw new AccountError("Wähle zuerst deinen Startavatar.", 409);
      if (request.price !== boxPrice) throw new AccountError("Der Preis hat sich geändert. Bitte lade die Seite neu.", 409);
      if (request.balance !== account.crystals) throw new AccountError("Guthaben geändert. Bitte prüfe deinen Bestand.", 409);
      if (account.crystals < boxPrice) throw new AccountError("Dafür brauchst du " + boxPrice + " Kristalle.", 409);
      store.change(() => {
        account.crystals -= boxPrice;
        account.boxes++;
      });
      void store.flush();
      return publicAccount(account);
    },

    // Lootbox öffnen (#64): Der Server würfelt und speichert sofort, der Browser zeigt nur an.
    openBox(key, random = secureRandom) {
      const account = store.data.accounts[signedIn(key)];
      if (!(account.boxes > 0)) throw new AccountError("Du hast keine ungeöffnete Lootbox.", 409);
      const loot = rollLoot(account.unlocked, random);
      store.change(() => {
        account.boxes--;
        if (loot.crystals) account.crystals += loot.crystals;
        if (loot.item) account.unlocked.push(loot.item.id);
      });
      void store.flush();
      return { account: publicAccount(account), loot };
    },

    // Startavatar (#62): einmalig einer aus dem Waldclub, danach endgültig.
    chooseStarter(key, request) {
      const account = store.data.accounts[signedIn(key)];
      if (account.starter) throw new AccountError("Dein Startavatar steht bereits fest.", 409);
      if (!starterAvatars.includes(request.avatar)) throw new AccountError("Wähle einen Avatar aus dem Waldclub.");
      store.change(() => {
        account.starter = request.avatar;
        if (!account.unlocked.includes(request.avatar)) account.unlocked.push(request.avatar);
        // Eine Auswahl, die jetzt gesperrt wäre, durch den Startavatar ersetzen.
        if (!allowedAvatar(account, account.selection.avatar)) account.selection.avatar = request.avatar;
      });
      return publicAccount(account);
    },

    select(key, request) {
      const id = sessionAccount(key);
      if (!id) throw new AccountError("Bitte melde dich an.", 401);
      const account = store.data.accounts[id];
      const choice = checkSelection(account, request.kind, request.id);
      if (account.selection[request.kind] !== choice) store.change(() => { account.selection[request.kind] = choice; });
      return publicAccount(account);
    },

    me(key) {
      const id = sessionAccount(key);
      return id ? publicAccount(store.data.accounts[id]) : null;
    },
  };
}
