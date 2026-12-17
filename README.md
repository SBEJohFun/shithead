# Shithead

Ein Browser-Kartenspiel als Schulprojekt der Staatlichen Berufsschule Erlangen. Das Frontend entsteht mit HTML, CSS und TypeScript.

- [Shithead spielen · aktuelle Version aus `main`](https://sbejohfun.github.io/shithead/frontend-test/)
- [Originaler Vertical Slice für Lehrkräfte](https://sbejohfun.github.io/shithead/). Die Demo startet mit 4♣, 6♥ und 8♠ auf der Hand und prüft beim Ausspielen den Kartenwert.
- [Video zum Vertical Slice](./Shithead_Vertical_Slice%20Johannes_Rene_Max.mp4)
- [Kanban-Board für das Team](https://github.com/users/SBEJohFun/projects/1)

## Mit Freunden spielen

Starte den Node-Server gemäß [Lokale Einrichtung](./AGENTS.md#lokal-prüfen) und öffne im Browser `http://localhost:8000/#raum`. Gib deinen Namen ein, erstelle den Raum und kopiere den Link. Für einen Test am selben Rechner öffnet die zweite Person den Link in einem neuen Tab oder einem anderen Browser. Alle brauchen einen eigenen Namen. Der Gastgeber startet die Partie mit zwei bis vier Personen. Nach der letzten bestätigten Tischkartenauswahl geht es los. Nach Spielende kann der Gastgeber eine Revanche starten.

Der Link verwendet die Adresse des aufrufenden Browsers. `localhost` funktioniert nur auf demselben Rechner. Für einen Test im eigenen vertrauenswürdigen Heimnetz kannst du vor dem Serverstart in PowerShell `$env:HOST = "0.0.0.0"` setzen und das Spiel über die lokale IP des Rechners öffnen. Kopiere erst dann den Link. Für einen Betrieb im Internet braucht der Node-Server eine erreichbare HTTPS-Adresse. Auf GitHub Pages bleibt „Mit Freunden spielen“ sichtbar. Dort führt der Menüpunkt zu einem Hinweis und einem Link zum lokalen Server auf Port 8000. Gemeinsame Räume laufen auf dem Node-Server. Gäste öffnen den vollständigen Einladungslink dieses Servers.

Der Sitzplatz bleibt beim Neuladen im selben Tab erhalten. Eine laufende Partie wartet auf abwesende Spieler. Räume liegen im Arbeitsspeicher und verfallen nach zwei Stunden ohne Anfragen oder beim Serverneustart. Teile den Link nur mit den gewünschten Mitspielern.

## Ablauf und Grundregeln

Wähle unter **Gegen Bots** ein bis drei Bots und eine gemeinsame Schwierigkeit. Mit **Partie starten** kommst du an den Tisch. **Neue Partie** behält die Auswahl bei.

- **Einfach** spielt zufällig eine erlaubte Karte.
- **Normal** bevorzugt niedrige Karten. Hat der nächste Gegner höchstens sechs Karten übrig, versucht der Bot, dessen Antworten einzuschränken.
- **Schwer** vergleicht alle 20 Startaufteilungen. Er merkt sich sichtbare Karten und Aufnahmen pro Platz. Im Endspiel plant er Extrazüge und prüft, ob eine niedrige Vorlage dem nächsten Spieler hilft, jemanden kurz vor dem Sieg zu blockieren.

Einfach und Normal legen gleiche Werte gemeinsam ab und können freiwillig ein einzelnes Ass aufnehmen. Schwer prüft zusätzlich Teilgruppen und die Aufnahme des gesamten Stapels. Er kann zum Beispiel eine 10 für den Übergang zu den verdeckten Karten behalten. Wie die Zugplanung funktioniert und wie du sie misst, steht in [Bot-Strategie und Tests](./BOT.md).

Werde alle deine Karten los. Wer als Letztes noch Karten hat, verliert.

1. **Vorbereitung** – Jede Person erhält drei verdeckte Tischkarten und sechs Karten zur Auswahl. Klicke drei beliebige Karten an oder ziehe sie in die Vorschau. Bis zur Bestätigung kannst du Karten zurücknehmen. Die übrigen drei bleiben auf deiner Hand. Einfach legt drei zufällige Karten bereit, Normal und Schwer bevorzugen starke Karten für das Endspiel. Sobald du bestätigst, werden alle offenen Reihen sichtbar. Die erste Karte vom Nachziehstapel eröffnet die Ablage. Eine 10 räumt sofort ab, eine 8 gibt nur den Wert vor. Du beginnst.
2. **Karten ablegen** – Ziehe pro Zug eine Karte auf die Ablage oder wähle sie aus und drücke **Karte spielen**. Für mehrere Karten wähle gleiche Werte aus und ziehe eine markierte Karte auf die Ablage oder drücke die Spieltaste. Jede gespielte 8 überspringt einen weiteren aktiven Gegner. Eine Bombe hat Vorrang. Verdeckte Karten spielst du einzeln. Auf eine leere Ablage passt jeder Wert. Sonst muss der Kartenwert gleich hoch oder höher sein. Auf eine 9 passt zum Beispiel eine 9 oder ein Bube, aber keine 8. Sonderkarten können diese Regel ändern.
3. **Zug beenden** – Nach dem Ablegen ziehst du automatisch nach, bis du wieder mindestens drei Handkarten hast oder der Stapel leer ist. Statt zu spielen darfst du in deinem Zug jederzeit die gesamte nicht leere Ablage aufnehmen. Ohne passende Karte musst du aufnehmen. Danach ist die nächste Person am Zug.
4. **Tischkarten spielen** – Sobald der Nachziehstapel leer ist, spielst du deine restlichen Handkarten, danach die offenen und zuletzt die verdeckten Tischkarten. Decke eine verdeckte Karte erst beim Spielen auf. Passt sie nicht, nimmst du diese Karte und den Ablagestapel auf die Hand.

### Sonderkarten

- **2** passt immer und gibt den Wert frei. Die Ablage bleibt liegen.
- **3 – durchsichtig** – Du kannst die 3 auf jede Karte legen. Für den nächsten Zug zählt die letzte Karte unter den Dreien. Liegt dort eine 9, gilt weiter die 9. Liegen nur Dreien auf dem Stapel, darfst du jede Karte legen. Eine 8 lässt niemanden erneut aussetzen.
- **7** darf auf kleinere Werte und auf eine weitere 7. Danach gilt höchstens 7, auch nach einer oder mehreren Dreien. Die Folge 7 → 3 → 7 ist erlaubt.
- **8** passt auf kleinere Werte außer 7 und auf eine weitere 8. Jede neu gespielte 8 lässt einen weiteren aktiven Gegner aussetzen. Im Duell kannst du also eine nachgezogene 8 direkt ausspielen. Eine 3 behält den Wert 8 bei und löst selbst kein Aussetzen aus.
- **Bombe** – Vier direkt aufeinanderfolgende Karten desselben Werts räumen die gesamte Ablage ab. Ob du alle vier auf einmal spielst oder etwa drei Sechsen auf eine einzelne 6 legst, ist egal. Du ziehst wie bei einer 10 nach und bist erneut am Zug, sofern du noch Karten hast. Ein anderer Wert, auch eine 3, unterbricht die Serie.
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
