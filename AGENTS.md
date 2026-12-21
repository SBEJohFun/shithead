# Shithead – Hinweise für Coding-Agenten

## Einstieg

- `main` ist der gemeinsame Arbeitsstand. `feature/vertical-slice` enthält den frühen Prototyp und dessen Tests. Die Spiellogik aus `rene` ist in `main` integriert.
- [README.md](./README.md) beschreibt das Projekt und die Grundregeln. Aufgaben, Prioritäten und Schätzungen stehen im [Kanban-Board](https://github.com/users/SBEJohFun/projects/1).
- Laut Projektantrag laufen Oberfläche, Spielregeln und Bots in TypeScript im Browser. Regelmodul, Spielzustand und Bot-Entscheidungen bleiben getrennt von der Darstellung. Der Product Owner stimmt die Algorithmen der Bot-Stufen 2 und 3 vor der Umsetzung mit dem Team ab.

## Dateien

| Pfad | Inhalt |
| --- | --- |
| `index.html` | Hauptmenü, Bot-Auswahl und Kartentisch |
| `Spielserver.cmd`, `package.json`, `build.mjs` | Windows-Auswahl und plattformübergreifender Build. Wenn `scripts.cloudflare` vorhanden ist, erscheint der zusätzliche Startmodus automatisch. |
| `network.mjs`, `.env.example` | Host, Port und private IPv4-Adressen für Einladungen. `--lan` und `--local` sind von der externen Konfiguration getrennt. Ist `RENDER_EXTERNAL_URL` gesetzt, lauscht der Server auf 0.0.0.0 und lädt mit dieser HTTPS-Adresse ein. |
| `store.mjs` | Spielerdaten (#58): Accounts, Sitzungen, Inventar, Level und Kristalle. Ohne `DATA_REPO` und `DATA_TOKEN` nur im Arbeitsspeicher. Sonst lädt der Server `accounts.json` beim Start aus dem privaten Repo `SBERenFre/shithead-data` und schreibt Änderungen nach 5 Sekunden gesammelt als Commit zurück, beim Beenden (`SIGTERM`) sofort. Sind die Daten nicht lesbar, startet der Server nicht. Änderungen nur über `store.change`. Felder neuer Accounts liefert `accountDefaults`. |
| `accounts.mjs` | Accounts (#59) über POST `/api/account` mit `action`: `register` und `login` (`name`, `password`) setzen das Cookie `shithead_session` (HttpOnly, SameSite=Lax, über HTTPS Secure, 30 Tage) und liefern `{ account }`. `me` liefert `{ account }` oder `{ account: null }`, `logout` löscht die Sitzung. `select` (`kind`, `id`) setzt die aktive Auswahl am Account (#61) und nimmt nur freigeschaltete oder kostenlose Gegenstände der passenden Art aus `src/catalog.ts` an. Eingeloggte Spieler dürfen in Räumen nur eigene Avatare zeigen, ohne Angabe gilt `selection.avatar`. Bis zum Startavatar (#62) ist der Waldclub offen (`allowedAvatar`). Ein gesperrter Avatar im Raum liefert 400, nie 403, weil der Browser bei 403 den Raum verlässt. Partien gegen Bots (#63): `botStart` (`bots` 1–3, `strategy`) liefert `{ game }`, `botResult` (`game`, `place`) liefert `{ account, reward }`. Gewertet wird nur mit gültigem Ticket, nach 30 Sekunden bis 3 Stunden und höchstens 30 Partien pro Tag (`botLimits`). Online-Partien vergibt `rooms.mjs` über `setRewarder` direkt, `RoomView.reward` enthält die eigenen Punkte. Fehler kommen als `{ error }` mit Status 400, 401, 409 oder 429. Benutzername 3–16 Zeichen (Buchstaben, Ziffern, `._-`), eindeutig ohne Groß- und Kleinschreibung, Passwort 6–10 Zeichen. Passwörter als scrypt-Hash, Sitzungen nur als SHA-256-Hash im Store. Nach 5 Fehlversuchen pro Name oder Gerät 60 Sekunden Sperre, höchstens 5 Registrierungen pro Gerät und Stunde. `account` enthält nie Hash oder Sitzungen. |
| `render.yaml` | Render.com-Blueprint (Gratis-Tarif, Frankfurt) für https://shithead-sbe.onrender.com. Baut mit `npm run build`. Deploys löst `.github/workflows/render.yml` aus. |
| `server.mjs`, `rooms.mjs` | HTTP-Server und Räume für 2–4 Personen. POST `/api/room` verarbeitet create, join, avatar, state, leave, start, select und move. Nur vor dem Start darf ein Spieler seinen eigenen Avatar wechseln. Eingeloggte Spieler treten unter ihrem Benutzernamen an, `RoomView.accounts` markiert sie. Der Server verwaltet das Deck und ruft die kompilierte Spielregel-Logik auf. |
| `src/board.ts` | Gemeinsame Tischansicht, relativ zum eigenen Platz. `revealOrder` liefert die Reihenfolge der Siegerehrung für alle Sitzpositionen. Nur die eigene Hand und öffentliche Kartenwerte dürfen zum Client. |
| `src/online.ts` | Auf GitHub Pages erscheint unter `#raum` ein Hinweis mit Link zum Online-Server auf Render und zum eigenen LAN-Server. Auf dem Node-Server erfolgt die Einladung per `#raum/<id>`, Sitzplatz per Bearer-Token im sessionStorage. Neue Stände alle 850 ms abrufen. Bei direkt aufeinanderfolgenden Spielständen animiert der Tisch die vom Server bestätigten Karten aus `RoomView.played`. |
| `src/account.ts` | #72 – Anmeldung und Registrierung unter `#konto`, Sitzungsstatus und Abmeldung über `/api/account`. Auf GitHub Pages nur Links zu Render und zum lokalen Server. |
| `src/menu.ts` | Navigation und Bot-Auswahl. Alte Links wie `#normal` starten mit einem Bot. |
| `src/cosmetics.ts` | `#kosmetika` und `#avatare` speichern Deck, Avatar und Bewegung lokal unter `shithead.deck`, `shithead.avatar` und `shithead.avatarMotion`. Die Lobby nutzt dieselbe Deckwahl. Das persönliche Deck bleibt ab Spielstart im sessionStorage des Raums und wird nie an den Server geschickt. |
| `src/avatars.ts`, `avatars/` | Der Waldclub belegt A1–A10. Jede Pixelgruppe behält ihre ursprüngliche ID B1–B10 und ergänzt vier Figuren mit den Suffixen a–d (z. B. B6a für Arden). IDs und Reihenfolge innerhalb der Gruppen für gespeicherte Profile beibehalten. Die Gruppenauswahl in Kosmetika und Lobby lädt nur die aktuelle Gruppe. SVGs liegen direkt in `avatars/`, GIFs in `96/` für den Tisch und `240/` für die Auswahl. Node liefert sie direkt aus, der Pages-Workflow kopiert den Ordner. |
| `src/catalog.ts` | Kosmetik-Katalog (#60) für Server und Browser: `catalog`, `item(id)`, `owns(unlocked, id)`. Arten avatar, deck, table, icon. Seltenheiten gewöhnlich, selten, episch, legendär. Avatare 100–500 Kristalle (Waldclub gewöhnlich, Pixel-Varianten a/b selten, c/d episch, Originale B1–B10 legendär), Decks und Hintergründe 1000, `free` gehört allen (Deck classic, Tisch standard). IDs sind dauerhaft. Wird im Build mitkompiliert, damit der Server `dist/src/catalog.js` laden kann. |
| `src/progress.ts` | Level und Erfahrungspunkte (#63) für Server und Browser: `xpReward(mode, place, players)`, `xpForLevel(level)` (50, 75, 100 …), `addXp`. `xp` zählt innerhalb des aktuellen Levels, jeder Aufstieg erhöht `boxes` (#64). Werte sind ein Vorschlag für den Product Owner. Wird im Build mitkompiliert. |
| `src/level.ts` | Gemeinsame Levelanzeige für Profil und Siegerehrung (#78). Online wird `reward` nach dem Aufbau der Siegerehrung ausgelöst. Die EP erscheinen nach dem letzten Platz. |
| `src/reward.ts` | Meldet Partien gegen Bots an den Server (`rewardStart` beim Start, `rewardFinish` in der Siegerehrung) und löst nach jeder gewerteten Partie, auch online, das Ereignis `reward` am `document` aus (`detail`: gained, levelUp, level, xp, needed, limit). |
| `src/rules.ts` | `effectiveRank` überspringt Dreien. `canPlay` prüft den Wert gegen den wirksamen Rang. `playError` erklärt unzulässige Karten für Tisch und Server. `completesBomb` prüft die tatsächliche Kartenfolge. `sortHand` ordnet die Hand von schwach nach stark (4 … A, 2, 3, 10). |
| `src/game.ts` | `newGame(1–3)` verteilt sechs Handkarten und drei verdeckte Karten pro Platz. `placeOpen(game, selections)` bestätigt drei Indizes pro Platz, `openPile` deckt die Startkarte auf. Platz 0 ist der Mensch. `play` akzeptiert einen Index oder mehrere verschiedene Indizes gleichen Rangs aus `legalIndices`, `"take"` oder bei `pendingDraw` nur `"draw"`. Bei Achten meldet `play` die Anzahl übersprungener Gegner als `{ skips }`. `pendingDraw` speichert Rang und Anzahl bis zum letzten Nachziehen. `simulate` spielt einen Zug inklusive Nachziehen auf einer Simulationskopie ohne Eintrag ins Gedächtnis. `blockedOpen` erkennt, wann die gesamte offene Reihe mit der Ablage aufgenommen wird. Ohne Nachziehstapel darf ein Zug, der alle Handkarten gleichen Werts spielt, offene Karten desselben Werts mitnehmen. Diese stehen im Zug als Index `hand.length + offene Position`. `openExtras` liefert die erlaubten Zusatzindizes (auch als `Board.extras`), `moveCards` die Karten eines Zugs. Bei vier gleichen Karten in Folge meldet `play` den Wert `"bomb"` und führt den Effekt der 10 aus. `finished` enthält die Reihenfolge, `loser` den letzten Platz. Nach jeder Aufnahme ist die Hand mit `sortHand` sortiert, Indizes beziehen sich auf diese Reihenfolge. |
| `src/bot.ts` | `chooseMove(game, strategy)` wählt den Bot-Zug für `einfach`, `normal` oder `schwer`. |
| `src/memory.ts` | `Game.memory` speichert öffentlich sichtbare Karten, Reaktionsstatistiken und wiederholte Stellungen pro Partie. `placeOpen` merkt sich die offenen Karten, `openPile` die abgeräumte Start-Zehn und `play` die weiteren Züge. |
| `src/hard.ts` | `chooseHardMove(game)` vergleicht eigene Züge mit Stichproben und simulierten Antworten in Sitzreihenfolge. |
| `src/strategy.ts` | Startauswahl, situationsabhängiger Spielstil, Gewichte und reproduzierbare Zufallszahlen |
| `src/search.ts` | Legale Teilgruppen, Stichproben ohne geheime Werte, sichere Extrazüge und begrenzte Minimax-Suche mit Zufallszweigen |
| `src/tempo.ts` | Analytische Schätzung der Antwortmöglichkeiten und des Aufnahmerisikos im Duell |
| `tests/benchmark.mjs` | `node tests/benchmark.mjs 500 317 2 normal` spielt jede Austeilung mit rotierenden Plätzen. Parameter, Training und Grenzen stehen in [BOT.md](./BOT.md). |
| `src/hand.ts` | Große Hände seitenweise anzeigen. Alle Karten bleiben für Mehrfachauswahl und Pfeiltasten im DOM. `layoutHand` reagiert auf die Breite der Hand und den Fokus. |
| `src/keyboard.ts` | Karten per Pfeiltasten wechseln, mit Leertaste markieren und mit Enter spielen. `focusCards` setzt den Fokus nach der Startauswahl und dem Zugwechsel. |
| `src/opening.ts` | `showOpening(cards, ready)` zeigt die Vorschau und übergibt drei ausgewählte Indizes. `chooseOpen` in `bot.ts` wählt für die Bots. |
| `src/table.ts` | `startGame(strategy, count)` steuert die Partie, das automatische Nachziehen mit Animation und die Bot-Timer. Doppeltipp, Gruppenzug, Klick auf die Ablage und Spieltaste übergeben dieselbe Auswahl an `submit`. Beim Neustart bleiben Strategie und Anzahl erhalten. Bei Tischkarten bleiben die spielbaren Karten vor den freiliegenden Rückseiten, damit die Indizes für Eingabe und Animation stimmen. |
| `src/motion.ts` | Kartenanimationen, gemeinsames Ziehen markierter Karten mit Maus und Touch sowie Abbruch beim Seitenwechsel |
| `tests/*.test.mjs` | Regeltests mit Node.js 22.16 oder neuer nach dem TypeScript-Build |
| `src/cards.ts` | 52 Karten mit eindeutigen IDs wie `AS` (Pik Ass) und Darstellung der Vorderseiten |
| `src/style.css` | Der Tisch verwendet die verfügbare Höhe für Karten und Abstände. Die sechs Decks aus `src/cosmetics.ts` nutzen die gemeinsame Vorlage `#deck-option` und `data-deck` am HTML-Element und an den Vorschauen |
| `.github/workflows/pages.yml` | GitHub Pages für Frontend und Vertical Slice |
| `.github/workflows/render.yml` | Testet jeden Push auf `main`, löst über das Secret `RENDER_DEPLOY_HOOK` das Render-Deploy aus und zeigt den Spiellink als Environment „Online-Server“ oben im Run und unter Deployments. Es wartet vorher, bis `/api/version` keine laufende Partie (`games`) meldet (höchstens 30 Minuten), und danach, bis es den neuen Commit meldet (`RENDER_GIT_COMMIT`). Render selbst bemerkt Pushes nicht. |

## Lokal prüfen

```sh
npm ci
npm test
npm run lan
```

Node.js ab 22.16 verwenden. `npm test` baut vor den Tests neu. `npm run local` bindet nur an 127.0.0.1. `npm run lan` lauscht standardmäßig auf allen IPv4-Adaptern und akzeptiert HTTP nur aus privaten Netzen oder vom eigenen Gerät. Raum über `http://localhost:8000/#raum` erstellen. Bei mehreren Adaptern die Auswahl und den Link in einem zweiten Browser prüfen. Nur die Raum-ID teilen, nie das Sitzplatz-Token.

`npm start` startet den konfigurierbaren Server (Standard 127.0.0.1). Für externe HTTPS-Verbindungen siehe `.env.example`. Die optionale Cloudflare-Integration kann den lokalen Server nutzen und einen eigenen Startbefehl als `npm run cloudflare` anbieten. Keine Zugangsdaten einchecken. Nach Änderungen den jeweiligen Startbefehl erneut ausführen. Der Pages-Workflow kompiliert das statische Frontend separat.

## Änderungen weitergeben

Wenn du Projektstruktur, Assets, Build oder Schnittstellen änderst, aktualisiere die zugehörigen Hinweise hier im selben Commit. Halte Aufgabenstatus und vorübergehende Übergaben in den zugehörigen Issues fest.
