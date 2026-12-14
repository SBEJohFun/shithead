# Shithead

Ein Browser-Kartenspiel als Schulprojekt der Staatlichen Berufsschule Erlangen. Das Frontend entsteht mit HTML, CSS und TypeScript.

- [Shithead spielen · aktuelle Version aus `main`](https://sbejohfun.github.io/shithead/frontend-test/)
- [Originaler Vertical Slice für Lehrkräfte](https://sbejohfun.github.io/shithead/). Die Demo startet mit 4♣, 6♥ und 8♠ auf der Hand und prüft beim Ausspielen den Kartenwert.
- [Video zum Vertical Slice](./Shithead_Vertical_Slice%20Johannes_Rene_Max.mp4)
- [Kanban-Board für das Team](https://github.com/users/SBEJohFun/projects/1)

## Ablauf und Grundregeln

Wähle unter **Spielen** ein bis drei Bots und eine gemeinsame Schwierigkeit. Mit **Partie starten** kommst du an den Tisch. **Neue Partie** behält die Auswahl bei.

- **Einfach** spielt zufällig eine erlaubte Karte.
- **Normal** bevorzugt niedrige Karten. Hat der nächste Gegner höchstens sechs Karten übrig, versucht der Bot, dessen Antworten einzuschränken.
- **Schwer** spielt bis zur Abstimmung der Strategie wie **Einfach**.

Werde alle deine Karten los. Wer als Letztes noch Karten hat, verliert.

1. **Vorbereitung** – Jede Person erhält drei Handkarten, drei offene und drei verdeckte Tischkarten. Die erste Karte vom Nachziehstapel eröffnet die Ablage. Eine 10 räumt sofort ab, eine 8 gibt nur den Wert vor. Du beginnst.
2. **Karten ablegen** – Ziehe pro Zug eine Karte auf die Ablage oder wähle sie aus und drücke **Karte spielen**. Auf den leeren Ablagestapel darfst du eine beliebige Karte legen. Sonst muss der Kartenwert gleich hoch oder höher sein. Auf eine 9 passt zum Beispiel eine 9 oder ein Bube, aber keine 8. Sonderkarten können diese Regel ändern.
3. **Zug beenden** – Ziehe vom Nachziehstapel auf deine Hand oder tippe den Stapel an, bis du wieder mindestens drei Handkarten hast oder der Stapel leer ist. Kannst du keine passende Karte legen, nimmst du den gesamten Ablagestapel auf die Hand. Danach ist die nächste Person am Zug.
4. **Tischkarten spielen** – Sobald der Nachziehstapel leer ist, spielst du deine restlichen Handkarten, danach die offenen und zuletzt die verdeckten Tischkarten. Decke eine verdeckte Karte erst beim Spielen auf. Passt sie nicht, nimmst du diese Karte und den Ablagestapel auf die Hand.

### Sonderkarten

- **2** passt immer und gibt den Wert frei. Die Ablage bleibt liegen.
- **3 – durchsichtig** – Du kannst die 3 auf jede Karte legen. Für den nächsten Zug zählt die letzte Karte unter den Dreien. Liegt dort eine 9, gilt weiter die 9. Liegen nur Dreien auf dem Stapel, darfst du jede Karte legen. Eine 8 lässt niemanden erneut aussetzen.
- **7** darf nur auf kleinere Werte. Danach muss eine kleinere Karte folgen.
- **8** darf nur auf kleinere Werte und nie auf eine wirksame 7. Die nächste Person setzt einmal aus. Anschließend gilt höher als 8.
- **10** passt immer, entfernt die Ablage und gibt dir nach dem Nachziehen einen weiteren Zug.

Bei freier Wahl darf jede Karte beginnen. Die 2, 3 und 10 bleiben bei jeder Einschränkung erlaubt.

## Kartenassets

Das [Kartendeck](./src/cards.ts) enthält 52 Karten in Pik, Herz, Karo und Kreuz. Die Vorderseiten werden aus Rang und Farbsymbol gerendert. Das [Stylesheet](./src/style.css) enthält das Kartendesign inklusive Rückseite.

## Team

| Name | Aufgaben |
| --- | --- |
| Rene Freund | Product Owner, Backend-Entwicklung für Spiellogik und Bots |
| Johannes Funk | Frontend-Entwicklung, UI/UX und Integration der Spiellogik in die Oberfläche |
| Maximilian Arnold | Testen, Debugging und Entwicklung automatisierter Regeltests |

`main` ist der gemeinsame Arbeitsstand. Der Branch [`feature/vertical-slice`](https://github.com/SBEJohFun/shithead/tree/feature/vertical-slice) enthält den frühen Prototyp. Hinweise für die Zusammenarbeit stehen in [`AGENTS.md`](./AGENTS.md).
