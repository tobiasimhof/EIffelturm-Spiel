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
| **Mausrad**, + und − | Abstand der Kamera. Schaut man nach oben, sieht man den ganzen Pfeiler. |
| **E**, linke Maustaste oder Antippen | ein Handgriff: nehmen, einwerfen, gießen, abgeben, Händler ansprechen, hinstellen |
| **E gedrückt halten** (auch Maustaste oder Stift) | nur zum Walzen. Lässt man los, läuft der Balken langsam zurück. |
| **B** | Förderband verlegen: drücken, wo es anfängt, bis zum Ziel ziehen, loslassen. Zwei kurze Klicks gehen auch. Der Stift zeichnet direkt auf den Boden. |
| **Q** | Form, Maschine oder Greifarm umstellen, ein Förderband aufheben, aus dem Lager aufstellen oder abbrechen |
| **R** | beim Hinstellen drehen |
| **Esc**, P oder der Knopf oben rechts | Menü: Pause, Ton, Bild, Tempo beim Umsehen, Vollbild, Speichern, von vorn beginnen |

Die Hinweise mit E, Q, R und B unten im Bild sind auch Knöpfe, die man antippen kann.

Oben steht immer der nächste sinnvolle Arbeitsschritt, und ein Pfeil zeigt, wohin man muss. Was man kaufen soll, sagt das Spiel nicht.

## Die Herstellungskette

Erz und Kohle holen → im Ofen schmelzen → in eine Form gießen → abkühlen → walzen → *später polieren* → zum Seilzug bringen → Geld

- **Menge:** 1 kg Erz + 1 kg Kohle = 1 Träger. Das Verhältnis ist immer gleich.
- **Erz und Kohle:** zwei Haufen, die nie leer werden. Mit der Hand nimmt man 1 kg, mit der Schaufel 3 kg, mit dem Eimer 5 kg. Man trägt immer nur eine Sorte.
- **Ein Ofen**, in den Erz und Kohle direkt hineinkommen. Es gibt keinen Hochofen. Ein Klick startet die Schmelze, danach arbeitet er 5 Sekunden allein. In der Zeit kann man schon Nachschub holen.
- **Handgriffe:** Keine Geschicklichkeitsprüfung. Ein Klick löst genau einen Handgriff aus. Gedrückt halten muss man nur beim Walzen (am Anfang 4 Sekunden).
- **Abkühlen:** läuft in der Form von allein, am Anfang 10 Sekunden. Mehr Formen heißt mehr Träger gleichzeitig.
- **Träger:** nur eine Sorte. Fertige Träger stapeln sich am Walzwerk, bis man sie abholt. Am Anfang gießt, walzt und trägt man ein Stück, mit „Zu zweit statt einzeln“ zwei und mit „Schweres Werkzeug“ drei. Das Training soll das später noch erhöhen.
- **Abgeben:** Am Seilzug vor dem Pfeiler gibt man alle Träger mit einem Klick ab und bekommt sofort Geld. Der Seilzug zieht sie hoch, man kann gleich weiterlaufen. Das nächste Bauteil leuchtet als Umriss am Turm.
- **Geld** gibt es nur für platzierte Träger. Eisen kann man nicht extra verkaufen.
- **Keine Sackgassen:** Eine volle Kelle gibt es nur, wenn eine Form frei ist. Zur Not gießt man das Eisen zurück in den Ofen.

## Automatisieren

Am Anfang stehen alle grundlegenden Stationen schon da, und man startet jeden Schritt von Hand.

- **Maschinen** nehmen das Starten ab, der Schritt läuft von allein. Die ersten zwei gibt es schon: Die **Rührmaschine** startet den Ofen, sobald Erz und Kohle da sind. Der **Walzmotor** walzt alles, was auf dem Tisch liegt. Später kommt auch eine für das Aufsammeln von Erz und Kohle.
- **Selbst hinstellen:** Gekaufte Formen, Maschinen und Greifarme erscheinen als Umriss vor der Figur, grün heißt passt. Die Rührmaschine rastet neben dem Ofen ein, der Walzmotor neben dem Walzwerk, Greifarme überall, wo es etwas zu holen gibt. Umstellen kostet nichts, und was in einer Form liegt, bleibt darin.
- **Arbeiter** *(später)* besetzen eine Maschine und machen sie schneller. An jede Maschine passt einer.
- **Förderbänder** transportieren nur. Man schaltet sie im Techbaum frei, kauft danach günstig Bandstücke und zieht das Band vom Anfang bis zum Ziel lang. Den Weg um Hindernisse herum findet es selbst. Am Ende fällt alles in die Station daneben oder auf das nächste Band. Man kann darüber laufen. Aufheben gibt alle Stücke zurück.
- **Greifarme** heben Erz, Kohle, Blöcke oder Träger auf ein Band. Steht das Ziel direkt daneben, legen sie es gleich dort ab, ganz ohne Band. Sie nehmen nur, was am Ziel gebraucht wird, deshalb staut sich nichts.
- **Alles zusammen:** Mit beiden Maschinen, Bändern und genug Greifarmen bleibt nur noch das Gießen als Handarbeit.
- **Förderbänder nach oben zum Turm** *(später)*
- **Mehr davon:** Bis zu 8 Formen kann man jetzt schon aufstellen. Weitere Öfen und Walzwerke folgen.

## Die drei Händler

Auf der Baustelle stehen am Ende drei Händler. Spricht man sie an, öffnet sich ihr Fenster. Ofen, Formen und Maschinen laufen dabei weiter. Ein Ausrufezeichen über dem Stand zeigt, dass man sich dort gerade etwas leisten kann.

**Erst verstehen, dann kaufen:** Antippen kauft noch nichts. Es zeigt, was das Ding ist, was sich ändert (vorher und nachher mit Zahlen), bei welchen Arbeitsschritten es hilft und was danach möglich wird. Gekauft wird mit einem eigenen Knopf. Die Händler empfehlen nichts und verraten nicht, was gerade bremst. Das soll man selbst herausfinden.

| Händler | Was es dort gibt | Stand |
|---|---|---|
| **Werkzeuge und Maschinen** | Schaufel, Eimer, Formen, Maschinen, Förderbänder, Greifarme | im Spiel |
| **Upgrades** | der Techbaum: Hier schaltet man frei und verbessert | im Spiel |
| **Arbeiter** | 3 Arbeiter im Angebot, das alle paar Minuten wechselt. Jeder hat andere Stärken, gute sind teurer. Einmaliger Preis, kein Lohn. | später |

**Preise beim Händler für Werkzeuge und Maschinen**

| Ware | Preis | Vorher nötig |
|---|---|---|
| Schaufel (3 kg) | 15 | nichts |
| Eimer (5 kg) | 35 | Schaufel |
| Weitere Form | 14, jede weitere 4 mehr, höchstens 8 | „Mehr Formen“ |
| Rührmaschine | 40 | im Techbaum freischalten |
| Walzmotor | 50 | im Techbaum freischalten |
| 10 Bandstücke | 10 | „Förderband“ |
| Greifarm | 18, jeder weitere 3 mehr, höchstens 12 | „Förderband“ |

## Techbaum

Fünf Spalten, von oben nach unten. Man entscheidet selbst, wofür man sein Geld zuerst ausgibt. Gekauft ist grün, kaufbar leuchtet orange, Gesperrtes ist grau mit Schloss und sagt, was noch fehlt.

| Formen | Ofen | Werkzeuge | Walzwerk | Transport |
|---|---|---|---|---|
| Mehr Formen (die zweite ist dabei), 12 | Größerer Ofen (2 Portionen), 15 | Zu zweit statt einzeln, 25 | Geölte Walzen (3 s), 20 | Förderband (10 Stücke und ein Greifarm sind dabei), 40 |
| Feuchter Sand (8 s), 30 | Zweiter Schornstein (3 Portionen), 30 | Schweres Werkzeug, 50 | Lange Kurbel (2 s), 40 | Flinke Greifarme (1 s), 45 |
| Kühlwasser (5 s), 55 | Rührmaschine freischalten, 40 | | Walzmotor freischalten, 50 | |
| | Riesenofen (5 Portionen), 60 | | | |

Später kommen Arbeiter, Poliermaschine und Turm dazu. Wann, regelt allein der Preis und was man vorher freigeschaltet hat, nicht die Höhe des Turms.

## Trainingspark

**Offen:** Ob der Park noch kommt, ist nicht entschieden. Stärke ist vorerst gestrichen, weil die Wege kurz sind.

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
| **Poliert** | jeder Träger, der durch die Poliermaschine läuft | bringt mehr Geld (im Pyramidenspiel doppelt so viel) |
| **Glanzstück** | zufällig beim Polieren, sobald Glück freigeschaltet ist | spiegelblank, bringt sehr viel mehr Geld (im Pyramidenspiel 30-fach), einziges Material für den zweiten Turm |

- Die Poliermaschine kommt erst nach einiger Spielzeit. Sind die ersten Träger durchgelaufen, kann man **Glück** freischalten. Vorher gibt es keine Glanzstücke.
- Glück startet bei etwa 1 % und lässt sich mit Geld bis auf 100 % steigern. Es gilt für alle Träger, egal ob von Hand oder von Maschinen gemacht.
- Nach dem ersten Turm behält man seine Produktion und baut einen **deutlich größeren Turm aus spiegelblankem Eisen**, ähnlich gesteigert wie im Pyramidenspiel (dort etwa 4,5-mal so viele Teile, bei uns wären das rund 80.000). Was kein Glanzstück ist, wird dort wieder eingeschmolzen.

## Der Turm

- Er wächst sichtbar Teil für Teil und hat am Ende **18.038 Teile**, so viele wie der echte Turm.
- **Im Spiel ist der erste von vier Pfeilern** mit 1.500 Trägern, vom Boden bis zur ersten Etage. Er hat schon seine endgültige Größe (1 Meter = 0,32 Einheiten, 18 Einheiten hoch) und steht an seinem endgültigen Platz. Die drei anderen Fundamente sieht man schon.
- Im Moment zieht ein **Seilzug** alles hoch. Ob Treppe, Förderbänder, Aufzug oder Kran dazukommen, ist **offen**. Zum Seilzug bringen kann die Träger schon ein Förderband.

## Balance

- Wichtig ist das Verhältnis, nicht die einzelne Zahl: 1 Träger bringt 1 Geld, nach 12 Trägern reicht es für die zweite Form.
- Man soll am Anfang nicht schon nach einer Minute durchstarten. Danach soll alle 3 bis 6 Minuten ein Kauf möglich sein.
- **Am Anfang bremst das Warten auf die Form.** Deshalb ist die zweite Form der günstigste Kauf. Danach bremsen die Laufwege, und dagegen helfen Schaufel, „Zu zweit statt einzeln“ und später die Bänder.
- **Jeder frühe Kauf muss etwas bringen.** Ein Test misst das: Zweite Form, größerer Ofen, Schaufel und „Zu zweit statt einzeln“ machen die Arbeit jeweils mindestens 7 % schneller.
- Es gibt keine feste Spielzeit. Sie ergibt sich aus Turmgröße und Tempo.
- **Geld hängt nicht von der Höhe ab.** Mehr verdient man später über polierte Träger und über Glück: Glanzstücke bringen deutlich mehr. Darauf soll sich der Fokus verschieben.
- **Gemessen in v0.4.0** mit einem Bot, der ohne Pause arbeitet und immer das Günstigste kauft: erster Kauf nach 3,6 Minuten, längste Pause zwischen zwei Käufen etwa 5 Minuten, alles gekauft nach knapp 2 Stunden, Pfeiler fertig nach 2,2 Stunden. Am Anfang dauert ein Träger 17 Sekunden, am Ende 2,6. Ein Mensch braucht länger.

## Vergleichsspiele

### How They Built the Pyramids

„How They Built the Pyramids“ (Pattez Games, erschienen am 13.11.2026) ist unserem Konzept ähnlich und kommt sehr gut an. Es dient nur als Vergleich für Zahlen und Tempo. Namen, Texte und Grafik sind bei uns eigene. Stand der Zahlen: Dezember 2026, teils von Fans gesammelt.

- **Größe:** 23.426 Blöcke in 26 Schichten, 65 m hoch. Danach gibt es eine große Pyramide mit 105.995 Blöcken, also etwa 4,5-mal so viele.
- **Spielzeit:** In den Steam-Bewertungen stehen etwa 4 bis 35 Stunden, ein Speedrun auf YouTube liegt bei gut 2 Stunden.
- **Geld:** Jede Schicht hat einen eigenen Wert je Block. Poliert zählt doppelt, Gold 30-fach.
- **Lehren für uns:** Die Wartezeit in den Formen ist am Anfang der wichtigste Engpass. Training per Timing gefällt nicht jedem, deshalb soll es bei uns freiwillig bleiben.
- **Was uns unterscheidet:** glühendes Eisen mit Ofen und Walzwerk, ein offener Turm mit Etagen, auf den man hinaufsteigt, der ansteckende Streik mit Wasserschlauch, ein ganzer Turm aus spiegelblankem Eisen.

Quellen: [Steam](https://store.steampowered.com/app/5458210/How_They_Built_the_Pyramids/), [Fan-Wiki](https://howtheybuiltpyramids.com/guide/first-hours/)

### Moon Sweepers

„Moon Sweepers“ (DragDrop Games, erschienen am 23.10.2026) ist das Spiel, in dem man den Mond putzt. Auf Steam sind rund 83 % von etwa 22.500 Bewertungen positiv. Stand der Zahlen: Dezember 2026, Preise von Fans gesammelt, für Spielstände aus der Zeit vor dem Update 1.1.

- **Werkzeug zuerst:** Man beginnt mit einer Zahnbürste. Danach kommen Nagelbürste (5), Handbürste (10), Besen (25), breiter Besen (75) und extrabreiter Besen (150).
- **Automatisieren danach:** Bauwerkzeug (50), Packmaschine (100), Förderband (0,50 je Meter), Saugroboter (250).
- **Was gefällt:** der Anfang mit immer besserem Werkzeug und der sichtbare Fortschritt.
- **Was stört:** Nach allen Käufen ist erst etwa 1 % des Mondes sauber, danach wartet man nur noch. Fan-Anleitungen raten, die breiten Besen zu überspringen, weil sie sich nicht lohnen. Das Update 1.1 hat alles verlangsamt und verärgert viele. Einige stören sich an Texten und Symbolen, die nach KI aussehen.
- **Lehren für uns:** günstige, sofort spürbare erste Werkzeuge. Kein Kauf, den man besser überspringt. Nichts künstlich strecken. Der Turm braucht bis zum Schluss neue Ziele, sonst wartet man auch bei uns nur noch.

Quellen: [Steam](https://store.steampowered.com/app/5335510/Moon_Sweepers/), [Preisliste](https://wikily.gg/moon-sweepers/prices), [Anleitung auf Steam](https://steamcommunity.com/sharedfiles/filedetails/?id=3834621180)

## Rangliste

Zuerst wird nur die eigene Bestzeit gespeichert. Eine echte Bestenliste kommt mit Steam.

## Aussehen

- Modelle von Kenney (CC0). Sie dürfen zerlegt und neu zusammengesetzt werden.
- Träger und Turm baut Claude selbst.
- Der Turm wird nur bei Tag gezeigt, ohne nächtliche Beleuchtung.
- Haufen, Ofen, Formen, Walzwerk, Maschinen, Förderbänder, Greifarme, Werkzeuge, Händlerstände, Seilzug, Häuser und Seine sind selbst gebaut, ebenso die kleinen Bilder in den Fenstern der Händler.
- **Fehlt noch:** Poliermaschine, Trainingsgeräte, Wasserschlauch, der Händler für Arbeiter und Musik. Vieles davon lässt sich aus Kenney-Teilen zusammensetzen.
- Einige Kenney-Modelle wirken modern, zum Beispiel Solardächer und Roboter. Ausgewählt wird nur, was zur Baustelle passt.

## Geschichte dahinter

Der echte Turm besteht aus Puddeleisen. Es wurde im Ofen gerührt, unter dem Dampfhammer geschlagen und dann gewalzt, nicht gegossen. Im Spiel gießen wir trotzdem, weil das Abkühlen in Formen eine einfache und gute Spielentscheidung ist. Es heißt überall „Eisen“, nicht „Stahl“.

- [Der Turm und sein Eisen (toureiffel.paris)](https://www.toureiffel.paris/en/news/130-years/what-eiffel-tower-made)
- [Bau des Turms (toureiffel.paris)](https://toureiffel.paris/en/the-monument/history)
- [Die Nieten des Turms (toureiffel.paris)](https://www.toureiffel.paris/en/news/130-years/eiffel-towers-historic-rivets-true-collectors-item-offer)
- [Puddelverfahren (Wikipedia, englisch)](https://en.wikipedia.org/wiki/Puddling_(metallurgy))
- [Streik und Kantine (Zeitungsbericht von 1888, englisch)](https://paperspast.natlib.govt.nz/newspapers/AG18881123.2.14)
