import { sets } from "./avatars.js";
import { avatarImage } from "./cosmetics.js";
import { player, setStarter } from "./inventory.js";

let pending: Promise<void> | undefined;

// Die Wahl bleibt auch beim Wechsel der URL offen, bis der Server sie bestätigt.
export function chooseStarter(): Promise<void> {
  if (pending) return pending;
  if (player?.starter !== null) return Promise.resolve();

  const dialog = document.createElement("dialog");
  dialog.id = "starter";
  dialog.setAttribute("aria-labelledby", "starter-title");
  dialog.setAttribute("aria-describedby", "starter-note");
  dialog.innerHTML = `
    <p class="starter-badge">Waldclub</p>
    <h2 id="starter-title">Wähle deinen Startavatar</h2>
    <p id="starter-note">Einen Avatar bekommst du gratis. Weitere findest du in Lootboxen oder im Shop.</p>
    <fieldset aria-labelledby="starter-title"></fieldset>
    <p id="starter-warning">Diese Wahl kannst du nicht ändern.</p>
    <p role="alert"></p>
    <button class="primary" aria-describedby="starter-warning" disabled>Auswahl bestätigen</button>`;
  const grid = dialog.querySelector("fieldset")!;
  const confirm = dialog.querySelector("button")!;
  const error = dialog.querySelector<HTMLElement>('[role="alert"]')!;
  let selected = "";
  for (const { id, name } of sets[0].avatars) {
    const label = document.createElement("label");
    const input = document.createElement("input");
    input.type = "radio";
    input.name = "starter";
    input.value = id;
    const tile = document.createElement("span");
    tile.append(avatarImage(id, true), name);
    label.append(input, tile);
    grid.append(label);
    input.onchange = () => {
      selected = id;
      error.textContent = "";
      confirm.disabled = false;
      confirm.textContent = name + " als Startavatar wählen";
    };
  }

  dialog.oncancel = event => event.preventDefault();
  pending = new Promise<void>(resolve => {
    function finish() {
      if (player?.starter === null) return;
      document.removeEventListener("inventory", finish);
      dialog.close();
      dialog.remove();
      pending = undefined;
      resolve();
    }
    document.addEventListener("inventory", finish);
    confirm.onclick = async () => {
      if (!selected || confirm.disabled) return;
      grid.disabled = confirm.disabled = true;
      error.textContent = "";
      try {
        await setStarter(selected);
        finish();
      } catch (reason) {
        error.textContent = reason instanceof Error ? reason.message : "Speichern fehlgeschlagen. Versuche es erneut.";
      } finally {
        grid.disabled = confirm.disabled = false;
      }
    };
  });
  document.body.append(dialog);
  dialog.showModal();
  return pending;
}
