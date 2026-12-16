# Schwer – Entscheidungen und Vergleichsläufe

## Welche Informationen der Bot nutzt

Der Bot kennt seine Hand, die offenen Reihen, die Ablage, die Anzahl der verdeckten Karten und die Größe des Nachziehstapels. Er merkt sich pro Platz öffentlich aufgenommene Karten, bis sie gespielt werden. Eine freiwillige Aufnahme liefert nur einen schwachen Hinweis auf fehlende Antworten. Eine weitere Handkarte kann beim Nachziehen immer hinzukommen.

In der Vorausschau ersetzt der Bot unbekannte Karten durch Stichproben ohne Zurücklegen. Alle eigenen Alternativen werden mit denselben Verteilungen verglichen. Eine unveränderte sichtbare Lage samt Beobachtungen ergibt dieselben Stichproben. Kein Bot bekommt die tatsächliche fremde Hand, die Ziehreihenfolge oder die Werte der verdeckten Tischkarten.

## Entscheidungsablauf

- **Start und Spielstil (KI-09, 10, 15)** – Alle 20 Aufteilungen bewerten. Eine flexible Hand, passende Gruppen und Extrazüge am Tisch zählen. Der Bot entscheidet in jedem Zug neu, ob er kleine Werte loswird, Druck aufbaut, mit einer hohen Karte testet, sammelt, Gruppen vorbereitet oder blockiert. Ein kleiner reproduzierbarer Zufallsanteil variiert knappe Bewertungen.
- **Zugauswahl (KI-01, 04, 05, 06, 08)** – Für drei Neunen kommen eine, zwei und drei Neunen infrage. Gleichwertige Kombinationen unterscheiden sich nur in der Farbe. Die Suche prüft die tatsächliche Ablagefolge, zählt zusätzliche Ranggruppen und berücksichtigt offene Karten nach dem Wechsel von der Hand. Eine letzte offene 10 erlaubt einen sicheren ersten Blindabwurf.
- **Aufnahme und Nachziehen (KI-03, 13)** – Der gesamte Stapel zählt. Wertvolle Karten, passende Gruppen und eine mögliche Vierergruppe können Zugverlust und freie Ablage für den Gegner ausgleichen. Eine Chance auf die vierte Karte wird nur für tatsächlich nachzuziehende Karten geschätzt.
- **Antworten und Mehrspieler (KI-11, 12, 14, 19–21)** – Bekannte Antworten, Aufnahmen und gespielte Zehnen fließen in die Bewertung ein. Die Simulation läuft in Sitzreihenfolge bis zum eigenen nächsten regulären Zug oder maximal acht Folgeaktionen. Sie berücksichtigt übersprungene Plätze und Extrazüge. Eine niedrige Vorlage kann dem nächsten Platz eine Blockade ermöglichen. Gegner reagieren nach einer vereinfachten Strategie und können am echten Tisch anders entscheiden.
- **Schleifen (KI-07)** – Bei leerem Nachziehstapel merkt sich das Spiel öffentliche Stellungen und tatsächlich gespielte Aktionen. Wiederholungen senken deren Bewertung. Sichere Siege haben Vorrang. Schleifen bleiben insbesondere zwischen anderen Bots möglich.
- **Suche (KI-02, 16)** – Eigene Extrazüge werden bei leerem Nachziehstapel zuerst auf einen sicheren Abschluss geprüft. Im Duell mit bekannten Händen und höchstens zehn verbleibenden Spielerkarten verwendet der Bot bei leerem Nachziehstapel Minimax mit Alpha-Beta-Schnitt. Sind nur verdeckte Tischkarten unbekannt, mittelt die Suche über deren mögliche Werte. Sie übernimmt nur abgeschlossene Suchtiefen mit einem Budget von 600 Bewertungen. In sonstigen Situationen kombiniert sie die analytische Bewertung mit drei oder sechs Monte-Carlo-Stichproben. Diese Grenzen erlauben schnelle Browserzüge, aber keine Garantie für optimales Spiel.

## Reproduzierbar testen (KI-17, 18)

Nach dem [lokalen Build](AGENTS.md#lokal-prüfen) läuft der Vergleich mit Node.js 22.16 oder neuer.

```sh
node --test tests/*.test.mjs
node tests/benchmark.mjs 2500 87017 2 normal
node tests/benchmark.mjs 2500 87017 2 ../alter-build/src/bot.js
node tests/benchmark.mjs 200 87017 3 normal
node tests/benchmark.mjs 150 87017 4 normal
node tests/benchmark.mjs 500 12245 2 normal tune
```

Die Argumente bestimmen Austeilungen, Zufallsstartwert, Plätze und Gegner. Als Gegner sind einfach, normal, schwer oder ein Pfad zur kompilierten bot.js samt ihren Nachbarmodulen möglich. Für den Vergleich mit dem früheren Schwer wurde der Build von `7e5d60a` separat gespeichert. Beide Seiten nutzen die gleichen Spielregeln. Der getestete Bot sitzt pro Austeilung einmal auf jedem Platz und wählt seine eigenen Tischkarten.

Mit `tune` prüft das Programm vier Kombinationen der Gewichte für Reserve, Druck, Aufnahme und Übergang. Es wählt nach ersten Plätzen abzüglich letzter Plätze und abgebrochener Partien. Der Vorschlag wird ausgegeben. Die Browserwerte bleiben stabil, bis eine Änderung auf unabhängigen Austeilungen bestätigt und in `src/strategy.ts` übernommen wurde.

## Messung mit Startwert 87017

| Gegner | Plätze | Partien | Erster | Letzter | Zuglimit | Beim Limit noch im Spiel |
|---|---:|---:|---:|---:|---:|---:|
| Einfach | 2 | 1.000 | 870 | 130 | 0 | 0 |
| Normal | 2 | 5.000 | 3.263 | 1.713 | 24 | 24 |
| Schwer aus 7e5d60a | 2 | 5.000 | 2.527 | 2.471 | 2 | 2 |
| Normal | 3 | 600 | 208 | 107 | 39 | 7 |
| Normal | 4 | 600 | 147 | 65 | 63 | 4 |

Nach 500 Zügen endet nur der Testlauf. Am Mehrspielertisch kann der erste Platz schon feststehen, obwohl die übrigen Bots das Limit erreichen. Der direkte Vergleich mit dem bisherigen Schwer ist nahezu ausgeglichen. Die Messung belegt keinen deutlichen Stärkegewinn gegen diese Version oder gegen menschliche Spieler.
