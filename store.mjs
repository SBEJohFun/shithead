// Spielerdaten (#58): Accounts, Sitzungen, Inventar und Fortschritt.
// Ohne DATA_REPO und DATA_TOKEN bleiben die Daten im Arbeitsspeicher (lokal, LAN, Tests).
// Mit beiden lädt der Server beim Start eine JSON-Datei aus einem privaten GitHub-Repo,
// hält sie im Speicher und schreibt Änderungen gesammelt als Commit zurück.

export const emptyData = () => ({ version: 1, accounts: {}, sessions: {} });

// Felder, die jeder Account hat. Spätere Tickets lesen und schreiben nur diese Werte.
export function accountDefaults() {
  return {
    level: 1, xp: 0, crystals: 0, boxes: 0,
    starter: null, // Startavatar aus dem Waldclub, einmalig wählbar (#62)
    unlocked: [], // freigeschaltete Kosmetik-IDs (#61)
    selection: {}, // aktive Auswahl: avatar, deck, table, icon (#61)
    stars: {}, // Avatar-ID -> erreichte Sternstufe 0–3 (#65)
    looks: {}, // Avatar-ID -> gezeigtes Design 0 bis zur erreichten Stufe (#65)
  };
}

export class StoreError extends Error {}

export function createStore({ env = process.env, fetch = globalThis.fetch, delay = 5000, log = console } = {}) {
  const repo = env.DATA_REPO;
  const token = env.DATA_TOKEN;
  const path = env.DATA_PATH || "accounts.json";
  const remote = Boolean(repo && token);
  if (Boolean(repo) !== Boolean(token)) throw new StoreError("DATA_REPO und DATA_TOKEN nur zusammen setzen.");

  const url = `https://api.github.com/repos/${repo}/contents/${path}`;
  const headers = {
    Authorization: "Bearer " + token,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "shithead-server",
  };
  let data = emptyData();
  let sha;
  let dirty = false;
  let timer;
  let writing = Promise.resolve();

  async function read() {
    const response = await fetch(url, { headers });
    if (response.status === 404) return { data: emptyData(), sha: undefined };
    if (!response.ok) throw new StoreError("Spielerdaten nicht lesbar (" + response.status + ").");
    const file = await response.json();
    let text = Buffer.from(file.content ?? "", "base64").toString("utf8");
    // Ab 1 MB liefert die API den Inhalt nur noch roh.
    if (!text && file.size) {
      const raw = await fetch(url, { headers: { ...headers, Accept: "application/vnd.github.raw" } });
      if (!raw.ok) throw new StoreError("Spielerdaten nicht lesbar (" + raw.status + ").");
      text = await raw.text();
    }
    return { data: JSON.parse(text), sha: file.sha };
  }

  async function write() {
    const body = (current) => JSON.stringify({
      message: "Spielerdaten aktualisieren",
      content: Buffer.from(JSON.stringify(data, null, 1) + "\n").toString("base64"),
      ...(current ? { sha: current } : {}),
    });
    let response = await fetch(url, { method: "PUT", headers, body: body(sha) });
    // Der Server ist der einzige Schreiber. Bei veraltetem sha den aktuellen holen und erneut schreiben.
    if (response.status === 409 || response.status === 422) {
      sha = (await read()).sha;
      response = await fetch(url, { method: "PUT", headers, body: body(sha) });
    }
    if (!response.ok) throw new StoreError("Spielerdaten nicht speicherbar (" + response.status + ").");
    sha = (await response.json()).content.sha;
  }

  function schedule(wait = delay) {
    clearTimeout(timer);
    timer = setTimeout(() => { void flush(); }, wait);
    timer.unref?.();
  }

  // Alle Schreibvorgänge laufen nacheinander. Ein Fehler behält die Änderungen und versucht es später erneut.
  function flush() {
    clearTimeout(timer);
    writing = writing.then(async () => {
      if (!remote || !dirty) return;
      dirty = false;
      try {
        await write();
      } catch (error) {
        dirty = true;
        log.error(error.message + " Neuer Versuch in 30 Sekunden.");
        schedule(30000);
      }
    });
    return writing;
  }

  return {
    remote,
    get data() { return data; },
    // Beim Start: Ohne lesbare Daten nicht starten, sonst würden leere Daten alles überschreiben.
    async load() {
      if (!remote) return;
      ({ data, sha } = await read());
      if (!data || typeof data !== "object" || !data.accounts || !data.sessions) {
        throw new StoreError("Spielerdaten haben ein unbekanntes Format.");
      }
      // Ältere Accounts bekommen neu eingeführte Felder mit Standardwert (z. B. starter: null aus #62).
      for (const account of Object.values(data.accounts)) {
        for (const [field, value] of Object.entries(accountDefaults())) {
          if (!(field in account)) account[field] = value;
        }
      }
    },
    // Änderungen nur über change, damit sie gespeichert werden.
    change(update) {
      const result = update(data);
      dirty = true;
      if (remote) schedule();
      return result;
    },
    flush,
    get pending() { return dirty; },
  };
}
