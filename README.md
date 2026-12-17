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

**[Mit Freunden spielen](#mit-freunden-spielen)** geht zu zweit, zu dritt oder zu viert auf einem gemeinsamen Node-Server. GitHub Pages bietet dafür einen [Hinweis zum Spielserver](https://sbejohfun.github.io/shithead/frontend-test/#raum).

Unter **[Kosmetika](https://sbejohfun.github.io/shithead/frontend-test/#kosmetika)** wählst du dein Kartendeck und einen von **[20 Avataren](https://sbejohfun.github.io/shithead/frontend-test/#avatare)** aus Waldclub und Pixel-Arkade. Der Browser merkt sich deine Auswahl. Bots bekommen verschiedene Figuren. Im Spielraum sehen alle den Avatar, mit dem du beitrittst.

Der grüne Ring zeigt, wer am Zug ist. Du kannst die Animationen unter **Avatare** ausschalten. Bei reduzierter Bewegung im System sind sie zunächst aus. Kartendeck und Animationseinstellung gelten nur für deine Ansicht.

## Spielregeln

1. **Vorbereiten.** Du bekommst drei verdeckte Tischkarten und sechs Handkarten. Wähle drei davon für die offene Reihe. Bis zur Bestätigung kannst du die Auswahl ändern. Die übrigen drei bleiben auf deiner Hand. Die erste Karte vom Nachziehstapel eröffnet die Ablage. Eine 10 räumt sofort ab, eine 8 gibt nur den Wert vor.
2. **Ablegen.** Lege den gleichen oder einen höheren Wert. Auf eine 9 passen zum Beispiel eine 9 oder ein Bube. Ziehe die Karte auf die Ablage oder wähle sie aus und drücke **Karte spielen**. Mehrere Karten desselben Werts kannst du gemeinsam ablegen.
3. **Nachziehen oder aufnehmen.** Nach dem Ablegen füllt sich deine Hand automatisch auf drei Karten auf, solange der Nachziehstapel reicht. Statt auszuspielen darfst du die gesamte Ablage aufnehmen. Ohne passende Karte musst du sie aufnehmen. Dann ist die nächste Person am Zug.
4. **Tischkarten spielen.** Ist der Nachziehstapel leer, spielst du zuerst deine Hand leer, dann die offenen und zuletzt die verdeckten Karten. Passt keine offene Karte, nimmst du alle übrigen offenen Karten zusammen mit der Ablage auf die Hand. Bei freiwilliger Aufnahme bleiben spielbare und unspielbare offene Karten liegen. Verdeckte Karten deckst du einzeln beim Spielen auf. Passt eine nicht, nimmst du sie zusammen mit der Ablage auf die Hand.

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

1. [Node-Server einrichten und starten](./AGENTS.md#lokal-prüfen). Für einen Test am selben Rechner öffne [den lokalen Spielraum](http://127.0.0.1:8000/#raum).
2. Gib deinen Namen ein, erstelle den Raum und teile den Einladungslink nur mit deinen Mitspielern. Jeder braucht einen eigenen Namen. Am selben Rechner genügt ein zweiter Browser oder ein neuer Tab.
3. Der Gastgeber startet die Partie. Sobald alle ihre drei Tischkarten bestätigt haben, geht es los. Nach Spielende kann der Gastgeber eine Revanche starten.

<details>
<summary>Andere Geräte einladen und eine Partie fortsetzen</summary>

Für andere Geräte im eigenen vertrauenswürdigen Heimnetz setze in PowerShell vor dem Serverstart `$env:HOST = "0.0.0.0"`. Öffne das Spiel über die lokale IP des Rechners und kopiere erst dann den Einladungslink. `127.0.0.1` und `localhost` zeigen immer auf das eigene Gerät. Für eine Partie über das Internet braucht der Server eine erreichbare HTTPS-Adresse.

Dein Platz bleibt beim Neuladen im selben Tab erhalten. Eine laufende Partie wartet auf abwesende Spieler. Räume verfallen nach zwei Stunden ohne Anfragen oder beim Serverneustart.

</details>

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
