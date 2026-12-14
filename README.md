# Shithead

Ein Browser-Kartenspiel als Schulprojekt der Staatlichen Berufsschule Erlangen. Das Frontend entsteht mit HTML, CSS und TypeScript.

- [Hauptprodukt · aktuelle Vorschau aus `main`](https://sbejohfun.github.io/shithead/frontend-test/)
- [Originaler Vertical Slice für Lehrkräfte](https://sbejohfun.github.io/shithead/). Die Demo startet mit 4♣, 6♥ und 8♠ auf der Hand und prüft beim Ausspielen den Kartenwert.
- [Video zum Vertical Slice](./Shithead_Vertical_Slice%20Johannes_Rene_Max.mp4)
- [Kanban-Board](https://github.com/users/SBEJohFun/projects/1)

## Ablauf und Grundregeln

Öffne **Spielen** und wähle **Einfach**, **Normal** oder **Schwer**. Du beginnst und spielst pro Zug eine Karte. Auf **Einfach** wählt der Bot zufällig einen erlaubten Zug. **Schwer** nutzt bis zur Abstimmung seiner Strategie ebenfalls diesen Bot.

Auf **Normal** spielt der Bot zuerst niedrige Karten. Sobald du insgesamt höchstens sechs Hand- und Tischkarten hast, versucht er, dir möglichst wenige Antworten zu lassen. Er berücksichtigt spielbare offene Tischkarten und plant bei 8 und 10 eine Folgekarte ein. Bei unbekannten Karten vergleicht er die erlaubten Ränge, ohne gespielte Karten mitzuzählen.

1. Werde alle Karten los. Wer zuletzt noch Karten hat, verliert.
2. Lege in deinem Zug eine gleich hohe oder höhere Karte auf den Ablagestapel. Sonderkarten können diese Grundregel ändern.
3. Kannst du keine passende Karte legen, nimmst du den Ablagestapel auf die Hand.
4. Ist der Nachziehstapel leer, spielst du zuerst deine Handkarten, dann die offenen und zuletzt die verdeckten Tischkarten.

5. Ziehe nach jedem erfolgreichen Zug nach Möglichkeit auf drei Handkarten nach. Passt eine verdeckte Karte nicht, nimm sie zusammen mit der Ablage auf.

### Sonderkarten

- **2** passt immer und gibt den Wert frei. Die Ablage bleibt liegen.
- **3** passt immer. Der letzte Wert vor allen Dreien gilt weiter, ohne einen Aussetzer zu wiederholen.
- **7** darf nur auf kleinere Werte. Danach muss eine kleinere Karte folgen.
- **8** darf nur auf kleinere Werte und nie auf eine wirksame 7. Der Gegner setzt einmal aus. Anschließend gilt höher als 8.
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
