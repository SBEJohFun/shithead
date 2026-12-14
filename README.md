# Shithead

Ein Browser-Kartenspiel als Schulprojekt der Staatlichen Berufsschule Erlangen. Das Frontend entsteht mit HTML, CSS und TypeScript.

- [Hauptprodukt · aktuelle Vorschau aus `main`](https://sbejohfun.github.io/shithead/frontend-test/)
- [Originaler Vertical Slice für Lehrkräfte](https://sbejohfun.github.io/shithead/). Die Demo startet mit 4♣, 6♥ und 8♠ auf der Hand und prüft beim Ausspielen den Kartenwert.
- [Video zum Vertical Slice](./Shithead_Vertical_Slice%20Johannes_Rene_Max.mp4)
- [Kanban-Board](https://github.com/users/SBEJohFun/projects/1)

## Ablauf und Grundregeln

Öffne **Spielen** und wähle **Einfach**, **Normal** oder **Schwer**. Am Tisch findest du die Übersicht oben rechts unter **Spielregeln**.

Werde alle deine Karten los. Wer als Letztes noch Karten hat, verliert.

1. **Vorbereitung** – Jede Person erhält drei Handkarten, drei offene und drei verdeckte Tischkarten. Die übrigen Karten bilden den Nachziehstapel.
2. **Karten ablegen** – Auf den leeren Ablagestapel darfst du eine beliebige Karte legen. Sonst muss der Kartenwert gleich hoch oder höher sein. Auf eine 9 passt zum Beispiel eine 9 oder ein Bube, aber keine 8. Sonderkarten können diese Regel ändern.
3. **Zug beenden** – Nach dem Ablegen ziehst du vom Nachziehstapel nach, bis du wieder mindestens drei Handkarten hast oder der Stapel leer ist. Kannst du keine passende Karte legen, nimmst du den gesamten Ablagestapel auf die Hand. Danach ist die nächste Person am Zug.
4. **Tischkarten spielen** – Sobald der Nachziehstapel leer ist, spielst du deine restlichen Handkarten, danach die offenen und zuletzt die verdeckten Tischkarten. Decke eine verdeckte Karte erst beim Spielen auf. Passt sie nicht, nimmst du diese Karte und den Ablagestapel auf die Hand.

### Sonderkarten

- **3 – durchsichtig** – Du kannst die 3 auf jede Karte legen. Für den nächsten Zug zählt die letzte Karte unter den Dreien. Liegt dort eine 9, gilt weiter die 9. Liegen nur Dreien auf dem Stapel, darfst du jede Karte legen.
- **7 – höchstens 7** – Nach einer 7 darf die nächste normale Karte höchstens den Wert 7 haben. Eine 6 oder 7 passt, eine 8 nicht. Eine durchsichtige 3 lässt die Regel der 7 bestehen.

Die Vorschau erklärt den Ablauf. Die Bot- und Spiellogik ist noch in Arbeit.

## Kartenassets

Das [Kartendeck](./src/cards.ts) enthält 52 Karten in Pik, Herz, Karo und Kreuz. Die Vorderseiten werden aus Rang und Farbsymbol gerendert. Das [Stylesheet](./src/style.css) enthält das Kartendesign inklusive Rückseite.

## Team

| Name | Aufgaben |
| --- | --- |
| Rene Freund | Product Owner, Backend-Entwicklung für Spiellogik und Bots |
| Johannes Funk | Frontend-Entwicklung, UI/UX und Integration der Spiellogik in die Oberfläche |
| Maximilian Arnold | Testen, Debugging und Entwicklung automatisierter Regeltests |

`main` ist der gemeinsame Arbeitsstand. Der Branch [`feature/vertical-slice`](https://github.com/SBEJohFun/shithead/tree/feature/vertical-slice) enthält den frühen Prototyp. Hinweise für die Zusammenarbeit stehen in [`AGENTS.md`](./AGENTS.md).
