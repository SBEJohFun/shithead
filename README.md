# Shithead

Ein Browser-Kartenspiel als Schulprojekt der Staatlichen Berufsschule Erlangen. Das Frontend entsteht mit HTML, CSS und TypeScript.

- [Hauptprodukt · aktuelle Vorschau aus `main`](https://sbejohfun.github.io/shithead/frontend-test/)
- [Originaler Vertical Slice für Lehrkräfte](https://sbejohfun.github.io/shithead/). Die Demo startet mit 4♣, 6♥ und 8♠ auf der Hand und prüft beim Ausspielen den Kartenwert.
- [Video zum Vertical Slice](./Shithead_Vertical_Slice%20Johannes_Rene_Max.mp4)
- [Kanban-Board](https://github.com/users/SBEJohFun/projects/1)

## Ablauf und Grundregeln

Öffne **Spielen** und wähle **Einfach**, **Normal** oder **Schwer**. Die Regeln findest du oben rechts unter **Spielregeln**. Du beginnst. Alle Bots können gleichrangige Karten gemeinsam ablegen. Solange noch Karten zum Nachziehen da sind und du mehr als sechs Karten hast, nehmen die Bots auf Einfach und Normal ein einzelnes Ass freiwillig auf, wenn sie sonst eine Sonderkarte einsetzen müssten. Auf **Einfach** wählt der Bot den spielbaren Wert zufällig.

Auf **Normal** spielt der Bot zuerst niedrige Karten. Sobald du insgesamt höchstens sechs Hand- und Tischkarten hast, versucht er, dir möglichst wenige Antworten zu lassen. Er berücksichtigt spielbare offene Tischkarten und plant bei 8 und 10 eine Folgekarte ein. Bei unbekannten Karten vergleicht er die erlaubten Ränge, ohne gespielte Karten mitzuzählen.

Auf **Schwer** merkt sich der Bot alle ausgespielten Karten, Aufnahmen und abgeräumten Stapel. Er kennt nur seine Hand und bereits sichtbare Karten. Aus dem unbekannten Bestand schätzt er, wie wahrscheinlich du antworten kannst. Er plant Extrazüge ein und prüft bei leerem Nachziehstapel und bekannten Gegenkarten bis zu vier weitere Züge. Für verdeckte Karten nimmt er eine zufällige Verteilung an. Mit jeder neuen Partie beginnt die Zählung von vorn.

Werde alle deine Karten los. Wer als Letztes noch Karten hat, verliert.

1. **Vorbereitung** – Jede Person erhält drei Handkarten, drei offene und drei verdeckte Tischkarten. Die übrigen Karten bilden den Nachziehstapel.
2. **Karten ablegen** – Wähle eine oder mehrere gleichwertige Handkarten oder offene Tischkarten. Verdeckte Karten spielst du einzeln. Sonderkarten wirken einmal pro Zug. Auf eine leere Ablage passt jeder Wert. Sonst muss der Kartenwert gleich hoch oder höher sein. Auf eine 9 passt zum Beispiel eine 9 oder ein Bube, aber keine 8. Sonderkarten können diese Regel ändern.
3. **Zug beenden** – Nach dem Ablegen ziehst du vom Nachziehstapel nach, bis du wieder mindestens drei Handkarten hast oder der Stapel leer ist. Statt zu spielen darfst du in deinem Zug jederzeit die gesamte nicht leere Ablage aufnehmen. Ohne passende Karte musst du aufnehmen. Danach ist die nächste Person am Zug.
4. **Tischkarten spielen** – Sobald der Nachziehstapel leer ist, spielst du deine restlichen Handkarten, danach die offenen und zuletzt die verdeckten Tischkarten. Decke eine verdeckte Karte erst beim Spielen auf. Passt sie nicht, nimmst du diese Karte und den Ablagestapel auf die Hand.

### Sonderkarten

- **2** passt immer und gibt den Wert frei. Die Ablage bleibt liegen.
- **3 – durchsichtig** – Du kannst die 3 auf jede Karte legen. Für den nächsten Zug zählt die letzte Karte unter den Dreien. Liegt dort eine 9, gilt weiter die 9. Liegen nur Dreien auf dem Stapel, darfst du jede Karte legen. Eine 8 lässt niemanden erneut aussetzen.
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
