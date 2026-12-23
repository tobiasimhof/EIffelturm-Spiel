# Spielkonzept

Hier steht, was aktuell gilt. Der Verlauf steht in `archiv/`. Was noch nicht entschieden ist, ist als **Vorschlag** oder **offen** gekennzeichnet. Alle Zahlen sind Startwerte zum Ausprobieren.

## Kern

- 3D-Incremental-Game mit Factory-Elementen: Man baut den Eiffelturm.
- Es lebt davon, dass es sehr einfach ist. Man muss nichts ausrechnen.
- PC im Querformat, Maus und Tastatur. Erst im Browser, später auf Steam. Es läuft auch auf dem Tablet mit Tastatur und Stift.
- Klassische Third-Person-Ansicht. Man läuft mit einer Figur selbst über die Baustelle.
- Solange das Spiel geschlossen ist, wird nicht weitergebaut.

## Steuerung

| Eingabe | Wirkung |
|---|---|
| **W A S D** | laufen |
| **Maus** | umsehen. Ein Klick ins Bild fängt den Mauszeiger. |
| **Stift oder Finger ziehen**, Pfeiltasten | umsehen ohne Maus |
| **Mausrad**, + und − | Abstand der Kamera |
| **E gedrückt halten** | arbeiten. Lässt man los, läuft der Balken langsam zurück. |
| **Esc**, P oder der Knopf oben rechts | Menü: Pause, Ton, Bild, Tempo beim Umsehen, Vollbild, Speichern, von vorn beginnen |

Oben steht immer der nächste sinnvolle Schritt, und ein Pfeil zeigt, wohin man muss.

## Die Herstellungskette

Erz und Kohle holen → im Ofen rühren → in eine Form gießen → abkühlen → walzen → *später polieren* → zum Turm bringen → platzieren und nieten → Geld

- **Menge:** 1 kg Erz + 1 kg Kohle = 1 Träger. Das Verhältnis ist immer gleich.
- **Erz und Kohle:** zwei Haufen, die nie leer werden. Mit der Hand nimmt man 1 kg, mit der Schaufel 3 kg, mit dem Eimer 5 kg. Man trägt immer nur eine Sorte.
- **Ein Ofen**, in den Erz und Kohle direkt hineinkommen. Es gibt keinen Hochofen.
- **Handgriffe:** Keine Geschicklichkeitsprüfung. Ab v0.3.0 genügt für fast alles ein kurzer Druck auf E. Gedrückt halten muss man nur noch, wenn man das Eisen aus dem Ofen lässt und wenn man es durch die Walze zieht. (In v0.2.0 hält man E noch überall.)
- **Abkühlen:** läuft in der Form als Countdown, 12 Sekunden. Mehr Formen heißt mehr Träger gleichzeitig.
- **Träger:** nur eine Sorte. Fertige Träger stapeln sich am Walzwerk, bis man sie abholt. Am Anfang trägt man nur einen.
- **Platzieren:** Das Nieten gehört dazu, Nieten muss man nicht herstellen. Danach gibt es sofort Geld. Das nächste Bauteil leuchtet als Umriss am Turm.
- **Geld** gibt es nur für platzierte Träger. Eisen kann man nicht extra verkaufen.

## Automatisieren

Am Anfang stehen alle grundlegenden Stationen schon da, und man startet jeden Schritt von Hand.

- **Maschinen** nehmen das Starten ab, der Schritt läuft von allein. Auch für das Aufsammeln von Erz und Kohle gibt es eine.
- **Arbeiter** besetzen eine Maschine und machen sie schneller. An jede Maschine passt einer.
- **Förderbänder** transportieren nur, auch nach oben zum Turm. Einmal freischalten, danach günstig kaufen und einzeln platzieren.
- **Mehr davon:** Weitere Öfen, Formen und Walzwerke kauft und platziert man selbst.

## Die drei Händler

Auf der Baustelle stehen drei Händler. Spricht man sie an, öffnet sich ihr Menü.

| Händler | Was es dort gibt |
|---|---|
| **Arbeiter** | 3 Arbeiter im Angebot, das alle paar Minuten wechselt. Jeder hat andere Stärken, gute sind teurer. Einmaliger Preis, kein Lohn. |
| **Werkzeuge und Maschinen** | Schaufel, Eimer, Öfen, Formen, Walzwerke, Förderbänder und andere Maschinen als einzelne Stücke |
| **Upgrades** | der Techbaum: Hier schaltet man frei und verbessert |

**Beispiel:** „Formen“ beim Upgrade-Händler für 50 Geld freischalten, danach jede weitere Form beim Maschinen-Händler für 10 Geld kaufen.

## Techbaum

- Jeder Arbeitsschritt hat seinen eigenen Bereich. Man entscheidet selbst, wofür man sein Geld zuerst ausgibt.
- Es gibt 3 bis 4 Richtungen für den Anfang. Zum Ausprobieren: **Werkzeuge** (mehr holen), **Ofen** (schneller, größer), **Formen** (mehr gleichzeitig abkühlen), **Walzwerk** (schneller).
- Später kommen Förderbänder, Arbeiter, Poliermaschine und Turm dazu. Wann, regelt allein der Preis und was man vorher freigeschaltet hat, nicht die Höhe des Turms.
- Wie der Techbaum im Menü aussieht, ist **offen**.

## Trainingspark

Ein kleiner Fitnesspark auf der Baustelle bringt Abwechslung. Hier zählt XP statt Geld.

- Jeder Wert hat sein eigenes Level: zum Beispiel **Stärke** (mehr Träger tragen), **Ausdauer** (schneller laufen), **Geschick** (schneller arbeiten und platzieren).
- Man geht an ein Gerät, zum Beispiel die Hanteln, und trifft einen grünen Bereich, der immer kleiner wird. Dafür gibt es XP.
- Jedes Level braucht mehr XP als das vorige. Die genaue Aufteilung klären wir beim Spielen.

## Streik

- Erst streikt ein Arbeiter, dann stecken sich mehrere an, am Ende alle. Ihre Maschinen laufen normal weiter, nur ohne den Vorteil durch den Arbeiter.
- Man holt an einer festen Stelle den Wasserschlauch und spritzt die Arbeiter nass. Danach arbeiten sie 30 Sekunden schneller und dann wieder normal.
- Eine **Kantine** aus dem Techbaum macht Streiks seltener.
- Das hat ein echtes Vorbild: 1888 wurde am Eiffelturm gestreikt, und Eiffel bot den Arbeitern unter anderem eine günstige Kantine an.

## Polieren, Glück und der zweite Turm

| Träger | Wie er entsteht | Wozu |
|---|---|---|
| **Normal** | aus dem Walzwerk | erster Turm |
| **Poliert** | jeder Träger, der durch die Poliermaschine läuft | bringt mehr Geld (im Vergleichsspiel doppelt so viel) |
| **Glanzstück** | zufällig beim Polieren, sobald Glück freigeschaltet ist | spiegelblank, bringt sehr viel mehr Geld (im Vergleichsspiel 30-fach), einziges Material für den zweiten Turm |

- Die Poliermaschine kommt erst nach einiger Spielzeit. Sind die ersten Träger durchgelaufen, kann man **Glück** freischalten. Vorher gibt es keine Glanzstücke.
- Glück startet bei etwa 1 % und lässt sich mit Geld bis auf 100 % steigern. Es gilt für alle Träger, egal ob von Hand oder von Maschinen gemacht.
- Nach dem ersten Turm behält man seine Produktion und baut einen **deutlich größeren Turm aus spiegelblankem Eisen**, ähnlich gesteigert wie im Vergleichsspiel (dort etwa 4,5-mal so viele Teile, bei uns wären das rund 80.000). Was kein Glanzstück ist, wird dort wieder eingeschmolzen.

## Der Turm

- Er wächst sichtbar Teil für Teil und hat am Ende **18.038 Teile**, so viele wie der echte Turm.
- **Stand v0.2.0:** Es gibt nur den ersten Fuß als Probestück mit 64 Trägern. Der Bauplan für den ganzen Turm folgt.
- Nach oben führt zuerst eine **Treppe**, später Förderbänder.
- Ob ein Aufzug oder Kran dazukommt und wie das Platzieren automatisiert wird, ist **offen**.

## Balance

- Wichtig ist das Verhältnis, nicht die einzelne Zahl. Beispiel: 1 Träger bringt 1 Geld. Nach etwa 10 Durchläufen, also rund 5 Minuten, reicht es für die kleine Schaufel. Wer noch einmal 5 Minuten wartet, kauft für 20 Geld stattdessen eine zweite Form.
- Man soll am Anfang nicht schon nach einer Minute durchstarten.
- Es gibt keine feste Spielzeit. Sie ergibt sich aus Turmgröße und Tempo.
- **Geld hängt nicht von der Höhe ab.** Mehr verdient man später über polierte Träger und über Glück: Glanzstücke bringen deutlich mehr. Darauf soll sich der Fokus verschieben.
- **Gemessen in v0.2.0:** Ohne jede Pause schafft man 10 Träger in knapp 5 Minuten.

## Vergleichsspiel

„How They Built the Pyramids“ (Pattez Games, erschienen am 13.11.2026) ist unserem Konzept ähnlich und kommt sehr gut an. Es dient nur als Vergleich für Zahlen und Tempo. Namen, Texte und Grafik sind bei uns eigene. Stand der Zahlen: Dezember 2026, teils von Fans gesammelt.

- **Größe:** 23.426 Blöcke in 26 Schichten, 65 m hoch. Danach gibt es eine große Pyramide mit 105.995 Blöcken, also etwa 4,5-mal so viele.
- **Spielzeit:** In den Steam-Bewertungen stehen etwa 4 bis 35 Stunden, ein Speedrun auf YouTube liegt bei gut 2 Stunden.
- **Geld:** Jede Schicht hat einen eigenen Wert je Block. Poliert zählt doppelt, Gold 30-fach.
- **Lehren für uns:** Die Wartezeit in den Formen ist am Anfang der wichtigste Engpass. Training per Timing gefällt nicht jedem, deshalb soll es bei uns freiwillig bleiben.
- **Was uns unterscheidet:** glühendes Eisen mit Ofen und Walzwerk, ein offener Turm mit Etagen, auf den man hinaufsteigt, der ansteckende Streik mit Wasserschlauch, ein ganzer Turm aus spiegelblankem Eisen.

Quellen: [Steam](https://store.steampowered.com/app/5458210/How_They_Built_the_Pyramids/), [Fan-Wiki](https://howtheybuiltpyramids.com/guide/first-hours/)

## Rangliste

Zuerst wird nur die eigene Bestzeit gespeichert. Eine echte Bestenliste kommt mit Steam.

## Aussehen

- Modelle von Kenney (CC0). Sie dürfen zerlegt und neu zusammengesetzt werden.
- Träger und Turm baut Claude selbst.
- Der Turm wird nur bei Tag gezeigt, ohne nächtliche Beleuchtung.
- Haufen, Ofen, Form, Walzwerk, Häuser und Seine sind selbst gebaut.
- **Fehlt noch:** Poliermaschine, Schaufel, Eimer, Trainingsgeräte, Wasserschlauch, Händlerstände und Musik. Vieles davon lässt sich aus Kenney-Teilen zusammensetzen.
- Einige Kenney-Modelle wirken modern, zum Beispiel Solardächer und Roboter. Ausgewählt wird nur, was zur Baustelle passt.

## Geschichte dahinter

Der echte Turm besteht aus Puddeleisen. Es wurde im Ofen gerührt, unter dem Dampfhammer geschlagen und dann gewalzt, nicht gegossen. Im Spiel gießen wir trotzdem, weil das Abkühlen in Formen eine einfache und gute Spielentscheidung ist. Es heißt überall „Eisen“, nicht „Stahl“.

- [Der Turm und sein Eisen (toureiffel.paris)](https://www.toureiffel.paris/en/news/130-years/what-eiffel-tower-made)
- [Bau des Turms (toureiffel.paris)](https://toureiffel.paris/en/the-monument/history)
- [Die Nieten des Turms (toureiffel.paris)](https://www.toureiffel.paris/en/news/130-years/eiffel-towers-historic-rivets-true-collectors-item-offer)
- [Puddelverfahren (Wikipedia, englisch)](https://en.wikipedia.org/wiki/Puddling_(metallurgy))
- [Streik und Kantine (Zeitungsbericht von 1888, englisch)](https://paperspast.natlib.govt.nz/newspapers/AG18881123.2.14)
