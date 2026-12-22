<h1 align="center">♠ Shithead ♥</h1>

<p align="center">
  Werde alle Karten los, bevor du als Letzter am Tisch sitzt.<br>
  Ein Browser-Kartenspiel der Staatlichen Berufsschule Erlangen.
</p>

<p align="center">
  <strong><a href="https://sbejohfun.github.io/shithead/frontend-test/">Spiel öffnen</a></strong> ·
  <a href="https://sbejohfun.github.io/shithead/frontend-test/#bot">Direkt zur Bot-Auswahl</a> ·
  <a href="#spielregeln">Spielregeln</a> ·
  <a href="#für-lehrkräfte">Für Lehrkräfte</a>
</p>

## Schnellstart

**[Gegen Bots spielen](https://sbejohfun.github.io/shithead/frontend-test/#bot)** geht direkt im Browser. Wähle ein bis drei Bots und eine gemeinsame Schwierigkeit. Mit **Partie starten** kommst du zur Kartenauswahl. **Neue Partie** behält deine Einstellungen bei.

| Stufe | So spielt der Bot |
| --- | --- |
| Einfach | Wählt zufällig eine erlaubte Karte. |
| Normal | Spielt niedrige Karten zuerst und schränkt im Endspiel die Antworten des nächsten Gegners ein. |
| Schwer | Vergleicht alle 20 Startaufteilungen, merkt sich sichtbare Karten und simuliert mögliche Antworten. |

**[Mit Freunden spielen](#mit-freunden-spielen)** geht zu zweit, zu dritt oder zu viert, [online ohne Installation](https://shithead-sbe.onrender.com/#raum) oder über einen eigenen Spielserver im WLAN.

**[Anmelden oder registrieren](https://shithead-sbe.onrender.com/#konto)** kannst du dich auf Render oder auf dem [lokalen Spielserver](http://localhost:8000/#konto). Im Spielraum verwendest du dann deinen Benutzernamen. Auf GitHub Pages kannst du direkt als Gast spielen. Ohne Konto wird kein Spielfortschritt gespeichert.

Nach der Registrierung wählst du einmalig einen der zehn Waldclub-Avatare. Als Gast spielst du mit Fiete. Unter **[Kosmetika](https://shithead-sbe.onrender.com/#kosmetika)** wechselst du Avatar, Kartendeck, Boden und Tisch unabhängig voneinander. Unter **Sets** kannst du dir passende Kombinationen aus allen drei Gegenständen ansehen. Sie lassen sich frei mischen und werden einzeln gekauft beziehungsweise freigeschaltet. Tippe auf ein Schloss oder fahre mit der Maus darüber, um den Gegenstand anzusehen.

Bei jedem Levelaufstieg bekommst du eine kostenlose Lootbox. Unter **Shop → Boxen** oder im Profil kannst du für 125 erspielte Kristalle eine weitere Box kaufen. Der Kauf legt sie ungeöffnet in dein Inventar. Die Chancen sind bei beiden Wegen gleich. Öffne oben rechts dein Profil und tippe auf **Lootboxen**. Dort siehst du deine persönlichen Chancen, öffnest die Box und kannst neue Gegenstände direkt ausrüsten. Deine Sammlung enthält keine Duplikate.

Der grüne Ring zeigt, wer am Zug ist. Du kannst die Animationen unter **Avatare** ausschalten. Bei reduzierter Bewegung im System sind sie zunächst aus. Kartendeck und Animationseinstellung gelten nur für deine Ansicht.

## Spielregeln

1. **Vorbereiten.** Du bekommst drei verdeckte Tischkarten und sechs Handkarten. Wähle drei davon für die offene Reihe. Bis zur Bestätigung kannst du die Auswahl ändern. Die übrigen drei bleiben auf deiner Hand. Die erste Karte vom Nachziehstapel eröffnet die Ablage. Eine 10 räumt sofort ab, eine 8 gibt nur den Wert vor.
2. **Ablegen.** Lege den gleichen oder einen höheren Wert. Auf eine 9 passen zum Beispiel eine 9 oder ein Bube. Ziehe die Karte auf die Ablage oder spiele sie mit Doppelklick oder Doppeltipp. Du kannst auch Karten markieren und dann die Ablage oder **Karte spielen** antippen. Markierte Karten gleichen Werts spielst du so gemeinsam. Bei vielen Handkarten kannst du mit den Pfeilen blättern. Deine Auswahl bleibt erhalten.
3. **Nachziehen oder aufnehmen.** Nach dem Ablegen füllt sich deine Hand automatisch auf drei Karten auf, solange der Nachziehstapel reicht. Statt auszuspielen darfst du die gesamte Ablage aufnehmen. Ohne passende Karte fordert dich **Jetzt aufnehmen** dazu auf. Dann ist die nächste Person am Zug.
4. **Tischkarten spielen.** Ist der Nachziehstapel leer, spielst du zuerst deine Hand leer, dann die offenen und zuletzt die verdeckten Karten. Haben deine letzten Handkarten alle denselben Wert, darfst du offene Karten dieses Werts gleich mitlegen. Beispiel: Mit Bube und König auf der Hand und zwei offenen Königen spielst du zuerst den Buben und danach alle drei Könige zusammen. Tippe dazu die grün umrandete offene Karte an. Passt keine offene Karte, nimmst du alle übrigen offenen Karten zusammen mit der Ablage auf die Hand. Bei freiwilliger Aufnahme bleiben spielbare und unspielbare offene Karten liegen. Verdeckte Karten deckst du einzeln beim Spielen auf. Passt eine nicht, nimmst du sie zusammen mit der Ablage auf die Hand.

Wer als Letztes noch Karten hat, verliert.

### Mit der Tastatur spielen

Mit **←** und **→** wechselst du zwischen Karten. Wähle zu Beginn drei Karten mit **Enter** und bestätige mit **↓** und **Enter**. Im Spiel legst du mit **Enter** die fokussierte Karte ab. Für mehrere Karten gleichen Werts markiere sie vorher mit der **Leertaste**. Mit **↓** und **Enter** nimmst du den Stapel auf. **?** öffnet die Regeln, **Esc** schließt sie.

### Sonderkarten

Auf eine leere Ablage passt jede Karte. **2, 3 und 10 sind immer erlaubt**, auch nach einer 7.

| Karte | Wirkung |
| --- | --- |
| **2** | Der nächste Wert ist frei. Die Ablage bleibt liegen. |
| **3** | Die 3 ist durchsichtig. Es zählt der letzte Wert unter allen Dreien. Liegen nur Dreien da, ist die Wahl frei. Eine darunterliegende 8 lässt niemanden erneut aussetzen. |
| **7** | Danach gilt höchstens 7. Auch **7 → 3 → 7** ist erlaubt. |
| **8** | Passt auf kleinere Werte außer 7 und auf eine weitere 8. Jede neu gespielte 8 überspringt einen weiteren aktiven Gegner. Im Duell bist du gleich wieder dran. |
| **10** | Entfernt die Ablage. Nach dem Nachziehen bist du erneut am Zug, sofern du noch Karten hast. |
| **Bombe** | Vier gleiche Werte direkt hintereinander wirken wie eine 10, auch bei vier Achten. Drei Sechsen auf einer 6 reichen aus. Ein anderer Wert, auch eine 3, unterbricht die Serie. |

## Mit Freunden spielen

Auch mit einem Einladungslink kannst du beim Beitreten und im Warteraum deinen Avatar und dein Kartendeck wählen. Alle sehen deinen Avatar. Kartendeck, Boden und Tisch gelten nur für deine eigene Ansicht. Zur Auswahl stehen **Klassik**, **Nordlicht**, **Obsidian**, **Emerald**, **Ancient**, **Sakura**, **Glühwürmchennacht** und **Midnight Shrine**. Der Browser merkt sich beides für die nächste Partie. Ab der Startkartenauswahl bleibt die Auswahl für die laufende Partie fest.

### Online

[Online-Spielraum öffnen](https://shithead-sbe.onrender.com/#raum), Namen eingeben, Raum erstellen und den Einladungslink an die Mitspieler schicken. Niemand muss etwas installieren. Der Server läuft im Gratis-Tarif von Render.com und schläft nach etwa 15 Minuten ohne Besucher ein. Der erste Aufruf dauert dann bis zu einer Minute. Bei jedem Neustart oder neuen Deploy verschwinden offene Räume.

### Im eigenen WLAN

**Ein Laptop hostet, alle anderen brauchen nur einen Browser.** Im eigenen WLAN oder LAN ist keine Portfreigabe am Router nötig. GitHub Pages selbst führt keinen Spielserver aus.

1. Auf dem Laptop [Node.js ab 22.16](https://nodejs.org/) installieren, [das Projekt als ZIP](https://github.com/SBEJohFun/shithead/archive/refs/heads/main.zip) herunterladen und entpacken.
2. Unter Windows **Spielserver.cmd** doppelklicken und **1 für LAN / WLAN** wählen. Beim ersten Start lädt npm TypeScript herunter. Falls die Firewall fragt, erlaube den Zugriff nur im vertrauenswürdigen privaten Netz.
3. Auf dem Laptop [den Spielraum öffnen](http://localhost:8000/#raum), Namen eingeben und einen Raum erstellen. Bei mehreren Adressen die WLAN- oder LAN-IP des Laptops auswählen. Den vollständigen Link nur mit den Mitspielern teilen.
4. Alle öffnen den Link im selben Netz und wählen unterschiedliche Namen. Der Gastgeber startet die Partie für 2–4 Personen. Sobald alle drei Tischkarten pro Person bestätigt sind, geht es los.

Lass den Laptop wach und das Fenster offen. Nach dem Neuladen im selben Tab bleibt dein Platz erhalten. **Strg+C** beendet den Server. Räume verschwinden beim Neustart oder nach zwei Stunden ohne Anfragen.

<details>
<summary>Terminal, lokaler Test und Verbindungsprobleme</summary>

Im Projektordner einmal `npm ci` ausführen. Danach startet `npm run lan` den Netzwerkmodus. Für zwei Browser auf demselben Rechner wähle **2** oder `npm run local`. Beide Befehle bauen das Spiel vor dem Start.

`localhost` und `127.0.0.1` zeigen immer auf das eigene Gerät. Fehlt die LAN-Adresse, prüfe unter Windows mit `ipconfig` die IPv4-Adresse des aktiven Adapters. Öffne z. B. `http://192.168.1.23:8000/#raum` mit der tatsächlichen IP des Laptops und erstelle dort den Raum. Ein Gast-WLAN kann Verbindungen zwischen Geräten blockieren.

Für einen anderen TCP-Port oder einen bestimmten Adapter kopiere [.env.example](./.env.example) als `.env`, passe `PORT` oder `LAN_HOST` an und starte neu. Nutze dann die im Terminal angezeigte Adresse.

</details>

<details>
<summary>Optionale externe Verbindungen</summary>

Der LAN-Modus verwendet HTTP im privaten Netz. Gib diesen Modus nicht im Internet frei. Für eine separate HTTPS-Konfiguration unterstützt `npm start` die Einstellungen in [.env.example](./.env.example). Hinter einem lokalen HTTPS-Proxy genügt die externe `PUBLIC_URL` bei lokal gebundenem Server. Bei direktem HTTPS werden zusätzlich das Zertifikat und der private Schlüssel außerhalb des Projekts benötigt. Eine echte externe Runde mit Portweiterleitung ist noch [offen](https://github.com/SBEJohFun/shithead/issues/48).

</details>

---

## Für Lehrkräfte

| Projektstand | Was lässt sich ausprobieren? |
| --- | --- |
| [Aktuelles Spiel aus `main`](https://sbejohfun.github.io/shithead/frontend-test/) | Eine vollständige Partie mit Bot-Auswahl, Sonderkarten und Endspiel. |
| [Originaler Vertical Slice](https://sbejohfun.github.io/shithead/) | Auf der Ablage liegt die 5♦. Probiere zunächst die 4♣ und danach die 6♥ aus. Der Prototyp zeigt, wie die Grundregel einen Zug ablehnt oder annimmt. |
| [Erklärvideo zum Vertical Slice (MP4)](./Shithead_Vertical_Slice%20Johannes_Rene_Max.mp4) | Video zur ersten spielbaren Version. |

[Quellcode des Prototyps](https://github.com/SBEJohFun/shithead/tree/feature/vertical-slice) · [Veröffentlichungen auf GitHub Pages](https://github.com/SBEJohFun/shithead/actions/workflows/pages.yml)

## Team

| Name | Aufgaben |
| --- | --- |
| René Freund | Product Owner, Backend-Entwicklung für Spiellogik und Bots |
| Johannes Funk | Frontend-Entwicklung, UI/UX und Integration der Spiellogik in die Oberfläche |
| Maximilian Arnold | Testen, Debugging und Entwicklung automatisierter Regeltests |

### Entwicklung

Das [Kartendeck](./src/cards.ts) enthält 52 Karten in Pik, Herz, Karo und Kreuz. Die Vorderseiten entstehen aus Rang und Farbsymbol. Das [Stylesheet](./src/style.css) gestaltet die Vorder- und Rückseiten.

[Kanban-Board](https://github.com/users/SBEJohFun/projects/1) · [Offene Aufgaben](https://github.com/SBEJohFun/shithead/issues) · [Pull Requests](https://github.com/SBEJohFun/shithead/pulls) · [Bot-Strategie und Tests](./BOT.md) · [Lokale Einrichtung und Projektstruktur](./AGENTS.md)
