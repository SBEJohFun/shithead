import { player, selectItem } from "./inventory.js";
import { owns } from "./catalog.js";
import { deckPicker, avatarGroups, avatarImage, styledAvatar, myAvatar, myDeck, decorateItem } from "./cosmetics.js";
import { seatLevelsFor, type RoomView } from "./board.js";
import { livePlay } from "./play-effect.js";
import { showOpening } from "./opening.js";
import { showRemote, showRound } from "./table.js";
import { announceReward } from "./reward.js";

const get = (id: string) => document.getElementById(id)!;
const game = get("game");
const lobby = get("lobby");
const join = get("join") as HTMLFormElement;
const name = get("nickname") as HTMLInputElement;
const invite = get("invite") as HTMLInputElement;
const address = get("address") as HTMLSelectElement;
const start = get("start-online") as HTMLButtonElement;
const notice = get("network");
const look = get("lobby-look");
const choose = get("choose-avatar") as HTMLButtonElement;
const picker = get("avatar-picker") as HTMLDialogElement;

function pickAvatar(current: string, select: (id: string) => void) {
  const options = get("picker-options");
  avatarGroups(options, current, (id, name) => {
    const button = document.createElement("button");
    button.append(styledAvatar(id), name);
    button.setAttribute("aria-pressed", String(current === id));
    if (!decorateItem(button, id)) return button;
    button.onclick = () => {
      picker.close();
      select(id);
    };
    return button;
  });
  picker.showModal();
  options.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus();
}

picker.querySelector("header button")!.addEventListener("click", () => picker.close());
picker.onclose = () => get("picker-options").replaceChildren();
let cancel: (() => void) | undefined;

export function stopOnline() {
  deckPicker.close();
  picker.close();
  document.documentElement.dataset.deck = myDeck;
  cancel?.();
  cancel = undefined;
  lobby.hidden = notice.hidden = true;
  const last = sessionStorage.getItem("shithead.lastRoom");
  const resume = get("resume") as HTMLAnchorElement;
  resume.hidden = !last || !sessionStorage.getItem("shithead.room." + last);
  if (!resume.hidden) resume.href = "#raum/" + last;
}

export function enterRoom(id: string) {
  const help = get("server-help");
  function showServerHelp() {
    lobby.hidden = false;
    look.hidden = game.hidden = join.hidden = get("waiting").hidden = true;
    help.hidden = false;
    get("lobby-title").textContent = "Mit Freunden spielen";
  }

  // Die statische Vorschau hat keine Raum-API. Keine Namen oder Tokens dorthin senden.
  if (location.hostname.endsWith(".github.io")) return showServerHelp();
  help.hidden = true;
  const life = new AbortController();
  const storage = () => "shithead.room." + id;
  let token = id && sessionStorage.getItem(storage());
  let room: RoomView | undefined;
  let sending = false;
  let polling = false;
  let selecting = false;
  let refreshing = false;
  let generation = 0;
  let disconnected = false;
  const timer = window.setInterval(() => {
    if (token && !sending && !polling) void send("state");
  }, 850);
  cancel = () => {
    life.abort();
    clearInterval(timer);
  };

  function tell(text: string) {
    notice.hidden = !text;
    notice.textContent = text;
  }

  function showLobby() {
    lobby.hidden = false;
    game.hidden = true;
    join.hidden = !!token;
    look.hidden = !!token && !room;
    const avatar = room ? room.avatars[room.seat] : myAvatar;
    const canChoose = !!player && (!room || !!room.accounts?.[room.seat]);
    choose.hidden = !canChoose;
    get("guest-look").hidden = canChoose;
    if (canChoose) choose.replaceChildren(styledAvatar(avatar, room?.stars?.[room.seat]), "Avatar wählen");
    else get("guest-look").replaceChildren(avatarImage("A1"), "Fiete · Eigener Avatar mit Account");
    get("waiting").hidden = !room;
    get("lobby-title").textContent = room ? "Dein Spielraum" : id ? "Einladung annehmen" : "Mit Freunden spielen";
    get("join-button").textContent = id ? "Beitreten" : "Raum erstellen";
    if (!room) {
      if (token) tell("Verbindung zum Spielraum wird hergestellt …");
      return;
    }
    // Hinter einem HTTPS-Tunnel bleibt die öffentliche Adresse im Einladungslink.
    const options = room.inviteOrigins?.filter(url => location.protocol !== "https:" || url.startsWith("https://"));
    const origins = options?.length ? options : [location.origin];
    const previous = address.value;
    address.replaceChildren(...origins.map(url => new Option(url, url)));
    if (origins.includes(previous)) address.value = previous;
    address.hidden = get("address-label").hidden = origins.length < 2;
    const suffix = "/#raum/" + room.id;
    function updateInvite() {
      invite.value = address.value + suffix;
      get("copy").textContent = "Link kopieren";
      const url = new URL(address.value);
      const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
      get("invite-help").textContent = local
        ? "Nur auf diesem Gerät. Für weitere Geräte mit npm run lan starten und die WLAN-IP des Laptops verwenden."
        : url.protocol === "https:" ? "Teile den Link nur mit deinen Mitspielern."
        : "Teile den Link im selben Netzwerk. Lass den Laptop und den Spielserver laufen.";
    }
    address.onchange = updateInvite;
    updateInvite();
    get("members").replaceChildren(...room.names.map((n, i) => {
      const row = document.createElement("li");
      const label = document.createElement("span");
      label.textContent = label.title = n;
      const role = document.createElement("small");
      role.textContent = [i === 0 ? "Gastgeber" : "", i === room!.seat ? "Du" : ""].filter(Boolean).join(" · ");
      label.append(role);
      row.append(styledAvatar(room!.avatars[i], room!.stars?.[i] ?? 0), label);
      return row;
    }));
    start.hidden = room.seat !== 0;
    start.disabled = room.names.length < 2;
    get("room-info").textContent = room.names.length + " von 4 Plätzen belegt · " +
      (room.seat ? "Der Gastgeber startet die Partie." : "Ab zwei Personen könnt ihr starten.");
  }

  function display(next: RoomView) {
    const played = livePlay(room, next, disconnected || refreshing);
    disconnected = refreshing = false;
    room = next;
    sessionStorage.setItem("shithead.lastRoom", next.id);
    if (next.phase === "lobby") return showLobby();
    // Beim Wiederverbinden das lokale Deck dieser Partie beibehalten.
    const key = storage() + ".deck";
    const saved = sessionStorage.getItem(key);
    const deck = saved && (!player || owns(player.unlocked, saved)) ? saved : myDeck;
    sessionStorage.setItem(key, deck);
    document.documentElement.dataset.deck = deck;
    picker.close();
    deckPicker.close();
    lobby.hidden = true;
    game.hidden = false;
    get("bot-level").textContent = next.names[next.seat];
    const state = next.board!;
    if (next.phase === "select") {
      showRound(false);
      if (!next.ready[next.seat]) {
        if (!selecting) {
          selecting = true;
          showOpening(state.hand, indices => {
            selecting = false;
            void send("select", { indices });
          });
        }
      } else {
        selecting = false;
        get("opening").hidden = true;
        tell("Warte auf die Tischkarten von " + next.names.filter((_, i) => !next.ready[i]).join(", ") + " …");
      }
      return;
    }
    selecting = false;
    get("opening").hidden = true;
    return showRemote(state, next.seat === 0, next.message, move => {
      if (move === "restart") void send("start");
      else void send("move", { move });
    }, seatLevelsFor(next), played, next.mirrorBomb);
  }

  async function send(action: string, extra: object = {}) {
    const poll = action === "state";
    if (life.signal.aborted || sending || (poll && polling)) return;
    if (poll) polling = true;
    else {
      sending = true;
      choose.disabled = true;
      generation++;
      tell("");
    }
    const version = generation;
    try {
      const response = await fetch("./api/room", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) },
        body: JSON.stringify({ action, id, revision: room?.revision, ...extra }),
        signal: AbortSignal.any([life.signal, AbortSignal.timeout(8000)]),
      });
      if (life.signal.aborted || version !== generation) return;
      if (!token && !response.headers.get("content-type")?.includes("application/json") &&
          [200, 404, 405, 501].includes(response.status)) {
        return showServerHelp();
      }
      const data = await response.json();
      if (life.signal.aborted || version !== generation) return;
      if (!response.ok) {
        if (response.status === 403 || response.status === 404) {
          sessionStorage.removeItem(storage());
          token = null;
          room = undefined;
          showLobby();
        } else if (room && !poll) {
          refreshing = true;
        }
        tell(data.error);
        return;
      }
      if (action === "leave") {
        sessionStorage.removeItem(storage());
        location.hash = "menue";
        return;
      }
      const next: RoomView = data.room;
      const reward = room?.reward ? undefined : next.reward;
      if (data.token) {
        id = next.id;
        token = data.token;
        sessionStorage.setItem(storage(), data.token);
        history.replaceState(null, "", "#raum/" + id);
      }
      if (disconnected || refreshing || !poll || next.revision !== room?.revision) {
        tell("");
        await display(next);
        if (reward && !life.signal.aborted && version === generation) announceReward(reward);
      }
    } catch {
      if (life.signal.aborted || version !== generation) return;
      disconnected = true;
      tell(token ? "Verbindung unterbrochen. Versuche erneut zu verbinden …" :
        "Spielserver nicht erreichbar. Öffne das Spiel über den Node-Server.");
    } finally {
      if (poll) polling = false;
      else if (!life.signal.aborted) {
        sending = false;
        choose.disabled = false;
      }
    }
  }

  choose.disabled = false;
  choose.onclick = () => pickAvatar(room ? room.avatars[room.seat] : myAvatar, async avatar => {
    try {
      await selectItem(avatar);
      if (life.signal.aborted || (room && room.phase !== "lobby")) return;
      if (room) await send("avatar", { avatar });
      else showLobby();
    } catch (error) {
      if (!life.signal.aborted && error instanceof Error) tell(error.message);
    }
  });
  join.onsubmit = event => {
    event.preventDefault();
    void send(id ? "join" : "create", { name: name.value, avatar: myAvatar });
  };
  start.onclick = () => void send("start");
  get("leave-room").onclick = () => void send("leave");
  get("copy").onclick = async () => {
    try {
      await navigator.clipboard.writeText(invite.value);
      get("copy").textContent = "Kopiert!";
    } catch {
      // Ohne HTTPS (z. B. http://192.168… im LAN) sperrt der Browser die Clipboard-API.
      invite.focus();
      invite.select();
      if (document.execCommand("copy")) get("copy").textContent = "Kopiert!";
      else tell("Der Link ist markiert. Kopiere ihn mit Strg+C oder über das Kontextmenü.");
    }
  };
  showLobby();
  if (token) void send("state");
}
