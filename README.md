# Shithead

Ein Browser-Kartenspiel als Schulprojekt der Staatlichen Berufsschule Erlangen. Das Frontend entsteht mit HTML, CSS und TypeScript.

- [Hauptprodukt · aktuelle Vorschau aus `main`](https://sbejohfun.github.io/shithead/frontend-test/)
- [Alter grüner Kartentisch · direkte Vorschau](https://sbejohfun.github.io/shithead/kartentisch-demo/)
- [Vertical Slice für Lehrkräfte · Ablage-Demo](https://sbejohfun.github.io/shithead/)
- [Video zum Vertical Slice](./Shithead_Vertical_Slice%20Johannes_Rene_Max.mp4)
- [Kanban-Board](https://github.com/users/SBEJohFun/projects/1)

## Ablauf und Grundregeln

Öffne **Spielen** und wähle **Einfach**, **Normal** oder **Schwer**. Am Kartentisch kannst du Karten auswählen und die Spielregeln öffnen. Die Anbindung der Bot- und Spiellogik ist noch in Arbeit.

1. Werde alle Karten los. Wer zuletzt noch Karten hat, verliert.
2. Lege in deinem Zug eine gleich hohe oder höhere Karte auf den Ablagestapel. Sonderkarten können diese Grundregel ändern.
3. Kannst du keine passende Karte legen, nimmst du den Ablagestapel auf die Hand.
4. Ist der Nachziehstapel leer, spielst du zuerst deine Handkarten, dann die offenen und zuletzt die verdeckten Tischkarten.

## Kartenassets

Das [Kartendeck](./src/cards.ts) enthält 52 Karten in Pik, Herz, Karo und Kreuz. Die Vorderseiten werden aus Rang und Farbsymbol gerendert. Das [Stylesheet](./src/style.css) enthält das Kartendesign inklusive Rückseite.

## Team

| Name | Aufgaben |
| --- | --- |
| Rene Freund | Product Owner, Backend-Entwicklung für Spiellogik und Bots |
| Johannes Funk | Frontend-Entwicklung, UI/UX und Integration der Spiellogik in die Oberfläche |
| Maximilian Arnold | Testen, Debugging und Entwicklung automatisierter Regeltests |

`main` ist der gemeinsame Arbeitsstand. Der Branch [`feature/vertical-slice`](https://github.com/SBEJohFun/shithead/tree/feature/vertical-slice) enthält den frühen Prototyp. Hinweise für die Zusammenarbeit stehen in [`AGENTS.md`](./AGENTS.md).
