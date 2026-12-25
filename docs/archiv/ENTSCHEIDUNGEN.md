# Entscheidungen

Neue Zeilen kommen unten dazu. Alte Zeilen bleiben stehen. Wird etwas geändert, verweist die neue Zeile auf die alte. Ein Strich heißt: Es ist kein Grund überliefert.

| Nr. | Datum | Entscheidung | Warum |
|---|---|---|---|
| 1 | bis 23.12.2026 | 3D-Incremental-Game mit Factory-Elementen, in dem man den Eiffelturm baut. Später auf Steam. | Tobias will dabei auch lernen, was mit KI und Spieleentwicklung möglich ist. |
| 2 | bis 23.12.2026 | Ein Durchgang dauert 3 bis 5 Stunden. | – |
| 3 | bis 23.12.2026 | Browser mit three.js, für Steam später mit Electron verpackt. Godot ist verworfen. | Claude kann im Browser selbst testen, und Tobias spielt sofort über einen Link. |
| 4 | bis 23.12.2026 | PC im Querformat mit Maus und Tastatur, keine Mobile-Version. | – |
| 5 | bis 23.12.2026 | Klassische Third-Person-Ansicht mit eigener Figur. | Man läuft selbst über die Baustelle. |
| 6 | bis 23.12.2026 | Der Anfang ist bewusst mühsam und komplett Handarbeit: Erz und Kohle holen, Eisen umrühren, in Formen gießen, abkühlen, tragen, einsetzen, nieten. | Passt zum Puddeleisen des echten Turms. Zum Gießen siehe Nr. 20. |
| 7 | bis 23.12.2026 | Alles wird mit Geld freigeschaltet. Arbeiter und Maschinen übernehmen nach und nach einzelne Handgriffe. | – |
| 8 | bis 23.12.2026 | Förderbänder einmal für eine größere Summe freischalten, danach günstig kaufen und individuell platzieren. | – |
| 9 | bis 23.12.2026 | Kein Weiterbauen, während das Spiel geschlossen ist. | – |
| 10 | bis 23.12.2026 | Der Turm wächst sichtbar Teil für Teil. Vorschlag: etwa 600 sichtbare Bauteile. | Sie stehen für die 18.038 echten. |
| 11 | bis 23.12.2026 | Nach dem ersten Turm behält man seine Produktion und baut einen deutlich größeren aus poliertem, glänzendem Eisen. | – |
| 12 | bis 23.12.2026 | Zuerst nur die eigene Bestzeit speichern, echte Bestenliste erst mit Steam. | – |
| 13 | bis 23.12.2026 | Keine nächtliche Beleuchtung des Turms. | Laut Betreiber geschützt. Der Turm bei Tag ist frei nutzbar. |
| 14 | bis 23.12.2026 | Kenney-Modelle dürfen zerlegt und neu zusammengesetzt werden. Träger und Turm baut Claude selbst. | – |
| 15 | 23.12.2026 | Ordnerstruktur mit getrennten Bereichen für Daten, Regeln, 3D, Oberfläche und Steuerung. | Preise ohne Code ändern, Regeln ohne Grafik testen, später Controller ergänzen. |
| 16 | 23.12.2026 | `lager/` für den ganzen Vorrat, `assets/` nur für das, was im Spiel ist. | Das Spiel bleibt klein, für Steam wird nur `assets/` eingepackt. |
| 17 | 23.12.2026 | Die Original-ZIPs bleiben unter `lager/zip/`. | Löschen spart kaum Platz, weil GitHub alte Dateien im Verlauf behält. |
| 18 | 23.12.2026 | Doku schlank: `README.md`, `CLAUDE.md`, `docs/SPIEL.md` und 3 Archivdateien. Vorbild ist ErstesSpiel. | Dort ist das Archiv auf 8 Dateien mit etwa 1,6 MB gewachsen. |
| 19 | 23.12.2026 | Nach OK zum Plan und erfolgreichem Test direkt nach `main` mergen. | Der Live-Link bleibt aktuell. |
| 20 | 23.12.2026 | Richtung für die Herstellung: Hämmern und Walzen sind möglich. Die genaue Kette ist noch offen. | Mehr Möglichkeiten für Automatisierung und Maschinen. Außerdem wurde Puddeleisen historisch gehämmert und gewalzt, nicht gegossen. |
| 21 | 23.12.2026 | Kette: holen, rühren, gießen, abkühlen, walzen, tragen, platzieren. Das Hämmern entfällt. Ersetzt die Richtung aus Nr. 20. | Gewartet wird nur an der Form. So kann man wählen, ob man zuerst auf Masse geht oder auf andere Dinge. |
| 22 | 23.12.2026 | Nur ein Ofen für Erz und Kohle, kein Hochofen. | Einfach halten. |
| 23 | 23.12.2026 | Zwei Haufen für Erz und Kohle, die nie leer werden. Hand 1 kg, Schaufel 3 kg, Eimer 5 kg. | Leichter Fortschritt schon am Anfang. |
| 24 | 23.12.2026 | 1 kg Erz + 1 kg Kohle = 1 Träger, immer gleiches Verhältnis. | Niemand soll rechnen müssen. |
| 25 | 23.12.2026 | Nur eine Sorte Träger. | So ein Spiel lebt davon, dass es sehr einfach ist. |
| 26 | 23.12.2026 | Geld gibt es, sobald ein Träger platziert ist. Das Nieten gehört zum Platzieren. | Turm und Kontostand wachsen zusammen. |
| 27 | 23.12.2026 | Handgriffe ohne Geschicklichkeitsprüfung: Taste halten, Balken füllt sich. Einzige Ausnahme ist das Training. | Einfach halten. |
| 28 | 23.12.2026 | Trainingspark mit XP und eigenem Level je Wert. Man trifft einen grünen Bereich, der kleiner wird. Ergänzt Nr. 7: Alles kostet Geld, nur die Figur verbessert man mit XP. | Bringt Abwechslung. |
| 29 | 23.12.2026 | Werkzeug bestimmt, wie viel Erz und Kohle man holt. Stärke bestimmt, wie viele Träger man trägt. | Man muss beides verbessern. |
| 30 | 23.12.2026 | Maschinen automatisieren einen Schritt, Arbeiter beschleunigen ihn, Förderbänder transportieren nur. Präzisiert Nr. 7. | Klare Aufgaben für jeden Kauf. |
| 31 | 23.12.2026 | Weitere Öfen, Formen und Walzwerke kann man kaufen und platzieren. Auch das Aufsammeln von Erz und Kohle bekommt eine Maschine. | Die Fabrik soll sich ganz automatisieren und ausbauen lassen. |
| 32 | 23.12.2026 | Man entscheidet frei, wofür man sein Geld zuerst ausgibt. Alle Grundlagen stehen von Anfang an, dann gibt es 3 bis 4 Richtungen. | Echte Wahl für den Spieler. |
| 33 | 23.12.2026 | Drei Händler mit Menü: Arbeiter, Werkzeuge und Maschinen, Upgrades (Techbaum). Freischalten und Kaufen sind getrennt. | Man weiß immer, wo man hinmuss. |
| 34 | 23.12.2026 | Arbeiter mit verschiedenen Stärken, Angebot wechselt ständig, gute sind teurer. Einmaliger Preis, kein Lohn. | Regelmäßiges Vorbeischauen lohnt sich. |
| 35 | 23.12.2026 | Arbeiter streiken und werden mit dem Wasserschlauch wieder munter gemacht, danach 30 Sekunden schneller. Streik steckt an, eine Kantine hilft. Keine Peitsche. | Witziger und passend zu Frankreich. 1888 wurde am Turm wirklich gestreikt. |
| 36 | 23.12.2026 | Nach oben geht es über Treppe und Förderbänder. Kran und Aufzug bleiben offen. | Das Eisen soll nicht ständig unten bleiben. |
| 37 | 23.12.2026 | Spätere Bereiche regelt der Techbaum über Preis und Voraussetzungen, nicht über die Turmhöhe. | Durch den Preis dauert es ohnehin, bis man sie hat. |
| 38 | 23.12.2026 | Poliermaschine erst nach einiger Spielzeit, danach Glück. Polierte Träger bringen mehr Geld, Glanzstücke entstehen zufällig. | Glück soll man sich erst erarbeiten. |
| 39 | 23.12.2026 | Der zweite Turm besteht nur aus spiegelblanken Glanzstücken. Glück steigt bis auf 100 %. Präzisiert Nr. 11. | Glück bekommt so ein großes Ziel. |
| 40 | 23.12.2026 | Startwert der Balance: 1 Träger = 1 Geld, kleine Schaufel nach etwa 10 Trägern oder 5 Minuten, zweite Form für 20 Geld. | Das Verhältnis zählt. Man soll nicht schon nach einer Minute durchstarten. |
| 41 | 23.12.2026 | Der Turm besteht aus mehreren Tausend Teilen, nicht aus 600. Ersetzt den Vorschlag aus Nr. 10. Genaue Zahl noch offen. | Ein ähnliches Spiel kommt mit 23.426 Blöcken sehr gut an. |
| 42 | 23.12.2026 | Keine feste Spielzeit mehr. Ersetzt Nr. 2. | Sie ergibt sich aus Turmgröße und Tempo. |
| 43 | 23.12.2026 | Abkühlen dauert 10 bis 15 Sekunden. | Mit 30 Sekunden wäre das angepeilte Tempo am Anfang nicht zu schaffen. |
| 44 | 23.12.2026 | Rückmeldungen stehen im Archiv nur noch zusammengefasst, nicht wörtlich. | Das Repo ist öffentlich. |
| 45 | 23.12.2026 | Steuerung: WASD, Maus zum Umsehen, Mausrad für den Abstand, E zum Arbeiten, Esc für das Menü mit Pause, Einstellungen, Ton und Speichern. | So kennt man es von PC-Spielen auf Steam. |
| 46 | 23.12.2026 | Zusätzlich läuft das Spiel auf dem Tablet mit Tastatur und Stift: ziehen zum Umsehen, Menü-Knopf, Tasten für den Abstand. Eine Handy-Version gibt es weiterhin nicht. | Tobias testet oft am Tablet. |
| 47 | 23.12.2026 | Der erste Turm hat 18.038 Teile wie das Original. Der zweite wird ähnlich gesteigert wie im Vergleichsspiel, dort etwa 4,5-mal so viele. Präzisiert Nr. 41. | Die Größe liegt nah am Vergleichsspiel und passt zum echten Turm. |
| 48 | 23.12.2026 | Das Geld je Träger hängt nicht von der Höhe ab. Mehr Geld kommt über polierte Träger und Glück, Glanzstücke bringen deutlich mehr. | Der Fokus soll sich später aufs Polieren und aufs Glück verschieben. |
| 49 | 23.12.2026 | v0.2.0 zeigt nur den ersten Fuß als Probestück mit 64 Trägern. | Erst soll sich die Handarbeit gut anfühlen, dann lohnt sich der große Bauplan. |
| 50 | 23.12.2026 | Fast alle Handgriffe gehen mit einem kurzen Tastendruck. Halten muss man nur, wenn man das Eisen aus dem Ofen lässt und wenn man es durch die Walze zieht. Umsetzung in v0.3.0. | Ständiges Halten stört. Bei den zwei schweren Handgriffen passt es. |
| 51 | 23.12.2026 | Das Rühren startet man mit einem Klick, danach arbeitet der Ofen allein. Ergänzt Nr. 50. | In der Zeit kann man schon Nachschub holen. |
| 52 | 23.12.2026 | Mit dem Tragegurt trägt man 2, später 3 Träger. Vorläufig, erst ausprobieren. Das Training soll später noch mehr erlauben. Ergänzt Nr. 29. | Sonst ist das Laufen der Engpass, und andere Käufe bringen wenig. |
| 53 | 23.12.2026 | Träger gibt man unten an einem Seilzug ab, das Nieten passiert oben von allein. Geld gibt es sofort. | Man kann gleich weiterlaufen, und hohe Teile sind kein Problem. |
| 54 | 23.12.2026 | Der erste Pfeiler hat 1.500 Träger und seine endgültige Größe. Ersetzt das Probestück aus Nr. 49. | Er ist schon ein Teil des fertigen Turms und muss später nicht neu gebaut werden. |
| 55 | 23.12.2026 | Die ersten zwei Maschinen sind Rührmaschine und Walzmotor. Sie rasten neben Ofen und Walzwerk ein. | Sie ersetzen genau die Handgriffe, die am meisten Zeit kosten. |
| 56 | 23.12.2026 | Preise zwischen 8 und 60 Geld, Ziel sind 3 bis 6 Minuten zwischen zwei Käufen. Präzisiert Nr. 40. | Mit einem Bot nach den echten Regeln gemessen. |
| 57 | 23.12.2026 | Halten muss man nur noch beim Walzen, alles andere ist ein Klick. Ändert Nr. 50. Umsetzung in v0.4.0. | Das Walzen soll der eine besondere Handgriff sein. |
| 58 | 23.12.2026 | Förderbänder zieht man vom Anfang bis zum Ziel lang. Präzisiert Nr. 8. | Das passt am besten zu Maus und Tastatur am PC, und dafür wird das Spiel gemacht. |
| 59 | 23.12.2026 | Die Händler sagen nicht, was gerade bremst, und empfehlen nichts. Auch der Hinweis oben nennt keinen bestimmten Kauf. | Jeder soll seine eigene Spielweise finden. |
| 60 | 23.12.2026 | Antippen erklärt eine Ware, gekauft wird mit einem eigenen Knopf. | Vorher war unklar, was man für sein Geld bekommt. |
| 61 | 23.12.2026 | „Zu zweit statt einzeln“ und „Schweres Werkzeug“ wirken sofort auf Kelle, Zange, Walze und Gurt. Die sechs Einzelwerkzeuge entfallen, das Geld wird erstattet. Ändert Nr. 52. | Einzeln brachten sie nichts, solange nur ein Block durch die Walze passte. |
| 62 | 23.12.2026 | Die zweite Form ist mit 12 Geld der günstigste Kauf, die Schaufel kostet 15. Abkühlen dauert am Anfang 10 Sekunden. | Gemessen: Am Anfang bremst nur das Warten auf die eine Form. |
| 63 | 23.12.2026 | Greifarme heben Dinge auf Bänder oder direkt in die Station daneben und nehmen nur, was gebraucht wird. Ergänzt Nr. 30. | So staut sich nichts, und man muss nichts ausrechnen. |
| 64 | 23.12.2026 | Nach v0.4.0 kommt zuerst eine Bestandsaufnahme statt neuer Funktionen. | Wenn die Grundlage nach wenigen Minuten keinen Spaß macht, helfen auch neue Funktionen nicht. |
| 65 | 23.12.2026 | Zwei Stück tragen und zwei Blöcke walzen werden getrennte Verbesserungen. Ändert Nr. 61. Umsetzung in v0.5.0. | Vier Verbesserungen in einem Kauf sind unübersichtlich. Dass zwei Blöcke durch die Walze gehen, fiel erst spät auf. |
| 66 | 23.12.2026 | Ein Bandstück kostet 1 Geld, es gibt keine Pakete mehr. Ergänzt Nr. 8. Umsetzung in v0.5.0. | Im Vergleich zum Eimer bekam man zu viel auf einmal. |
| 67 | 23.12.2026 | Die Anfangsphase läuft zuerst über Werkzeug, dann Formen, dann Walze und Stärke. Automatisiert wird erst, wenn man im Schnitt 5 Geld je Gang bekommt. | Sonst lohnt sich Werkzeug nicht, weil man es bald nicht mehr braucht. So machen es auch erfolgreiche Spiele dieser Art. |
| 68 | 23.12.2026 | Mehr tragen kommt über Stärke und XP, mehr walzen ist ein Upgrade der Walze. Präzisiert Nr. 65, ergänzt Nr. 28 und 29. | Die Figur und die Maschine verbessern sich getrennt. |
| 69 | 23.12.2026 | Freischalten und Kaufen bleiben getrennt, auch beim Greifarm. Beim Freischalten ist nichts mehr dabei. | Ein Upgrade ist etwas anderes als eine Maschine, und man soll sich keine Zeit sparen. |
| 70 | 23.12.2026 | Bandstücke bezahlt man beim Ziehen. Ergänzt Nr. 66. | Weniger Klicks, und man sieht sofort den Preis. |
| 71 | 23.12.2026 | Greifarme und Maschinen zeigen Eingang und Ausgang. | Man soll sehen, wo ein Band hingehört. |
| 72 | 24.12.2026 | Stärke kommt vorerst nicht ins Spiel. Ändert Nr. 68. | Die Wege sind kurz, und der Seilzug setzt die Träger an den Turm. Im Pyramidenspiel ist das anders. |
| 73 | 24.12.2026 | Erz und Kohle schlägt man mit einzelnen Klicks los, erst einmal zum Ausprobieren. Halten schlägt nicht weiter. | Macht den Anfang zäh, und Werkzeug wirkt bei jedem Schlag. Klicken fühlt sich besser an als Halten. |
| 74 | 24.12.2026 | Die Anfangsphase hat Vorrang. Sie soll 45 bis 60 Minuten dauern, danach beginnt das Automatisieren. Verschiebt Nr. 66, 70 und 71 nach hinten. | Tobias spielt sie immer wieder. Sie muss sitzen, bevor es weitergeht. |
| 75 | 24.12.2026 | Automatisieren öffnet sich, sobald man zum ersten Mal 5 Träger auf einmal abgibt. Präzisiert Nr. 67. | Ein klares Ziel, das man selbst sieht. |
| 76 | 24.12.2026 | Auf den Walztisch passen nur so viele fertige Träger, wie die Walze auf einmal schafft. | Sonst könnte man 5 Träger sammeln und die Anfangsphase überspringen. |
| 77 | 24.12.2026 | Die Preise der Anfangsphase sind 10 bis 20 % niedriger als im Plan. | Gemessen: Mit dem begrenzten Tisch hätte es sonst zu lange gedauert. |
| 78 | 24.12.2026 | Spielstände von vor v0.5.0 beginnen von vorn. | Fast alle Zahlen und Käufe haben sich geändert. |
| 79 | 24.12.2026 | Das Spiel wird auf die Ich-Perspektive (First Person) umgestellt. Ändert Nr. 5. | Man ist mehr im Spiel, und die Bauteile lassen sich danach gezielt für die Nähe verbessern. |
| 80 | 24.12.2026 | Erst Ich-Perspektive und Prämien (v0.6.0 und v0.7.0) in einem Zug, danach Grafik und verständliches Automatisieren (v0.8.0 und v0.9.0) zusammen. | Tobias schaut sich immer einen zusammengehörenden Block an. |
| 81 | 24.12.2026 | Bedient wird, worauf man schaut, mit viel Spielraum. Bisher war es immer die nächste Station. | In der Ich-Perspektive erwartet man das. Fummeln soll man dabei nicht. |
| 82 | 24.12.2026 | Der Abstand per Mausrad fällt weg. Dafür gibt es im Menü „Sichtfeld“ und „Wippen beim Gehen“. | Mit den eigenen Augen gibt es keinen Abstand. Manchen wird in der Ich-Perspektive sonst schwindelig. |
| 83 | 24.12.2026 | Der Pfeiler hat 25 Bauabschnitte, jeder fertige bringt eine Prämie. Das Geld je Träger bleibt gleich. Ergänzt Nr. 48. | Ein nahes Ziel und danach sofort besseres Gerät. |
| 84 | 24.12.2026 | Die Preise steigen passend zu den Prämien. Ändert Nr. 77. | Gemessen: So bleibt es bei etwa 44 Minuten bis zum Automatisieren. |
| 85 | 24.12.2026 | Am Anfang sind die Abschnitte klein, später größer. Prämien werden nie kleiner. | Der erste große Moment soll nach wenigen Minuten kommen. |
| 86 | 24.12.2026 | Der Trainingspark kommt wieder in den Plan, mit Tempo, Sprungkraft und vielleicht Stärke. Ändert Nr. 72. | In der Ich-Perspektive spürt man solche Verbesserungen selbst. |
| 87 | 24.12.2026 | Ofen und Walze sollen etwas mehr kosten. Die Prämien bleiben. Die genauen Preise stehen im Plan für v0.9.0. | Die Prämien passen, mehr Plätze im Ofen sind dafür zu günstig. |
| 88 | 24.12.2026 | Spielstände laufen über v0.8.0 und v0.9.0 hinweg weiter. | Tobias spielt neben der Entwicklung, um ein Gefühl für die Dauer zu bekommen. |
| 89 | 24.12.2026 | Nach dem ersten Pfeiler öffnen sich die anderen Bereiche. Der Ofen bleibt im Anfangsbereich. | Förderbänder bekommen eine echte Aufgabe: Sie versorgen die anderen Bereiche. |
| 90 | 24.12.2026 | Auf Dauer setzt man Träger selbst ein. Sie kommen über eine Sammelstation am Boden und einen Kran zu einer Sammelstation oben. Im ersten Pfeiler setzt der Seilzug sie weiter allein ein. Ändert für später Nr. 72. | Dann lohnen sich Treppe, Tempo, Sprungkraft und Stärke. |
| 91 | 24.12.2026 | Wie viele Träger man auf einmal trägt, soll später von der Stärke abhängen. Einzelheiten klärt „Grill Me“ vor v0.10.0. Ergänzt Nr. 86. | Figur und Maschine verbessern sich getrennt. |
| 92 | 24.12.2026 | Das Gießen bleibt vorerst Handarbeit. | Später zusammen mit den Maschinen entscheiden. |
| 93 | 24.12.2026 | Oberflächen wie Holz, Ziegel und Rost berechnet die Grafikkarte, statt Bilddateien zu laden. Abschaltbar im Menü. | Bleibt scharf aus jeder Nähe, passt auf alle eigenen Modelle und kostet keine Ladezeit. |
| 94 | 24.12.2026 | Schrift für Überschriften, Knöpfe und Schilder: Zilla Slab (OFL). | Frei nutzbar, auch für Steam. Kräftige Serifen passen zur Zeit um 1887. |
| 95 | 24.12.2026 | Ofen kostet 20, 28, 36, 46 und Walze 22, 30, 40, 50. Setzt Nr. 87 um. | Mehr Plätze sollen etwas mehr kosten. Gemessen bleibt die längste Pause bei 5 Minuten. |
| 96 | 24.12.2026 | Das Förderband freizuschalten kostet 30, ohne Greifarm und ohne Bandstücke. Der erste Greifarm kostet 28. Setzt Nr. 69 um. | Zusammen fast so viel wie das bisherige Paket für 65, aber man sieht, was man wofür bezahlt. |
| 97 | 24.12.2026 | Die Pfeile für Eingang und Ausgang sind ein Vorschlag. Bänder und Greifarme arbeiten weiter rund um jede Station. Setzt Nr. 71 um. | So passt alles, was schon steht, und man kann frei bauen. |
| 98 | 24.12.2026 | Walzmotor und Bauplan Walzmotor kosten je 80. | Gemessen: sonst über 5 Minuten Pause davor. |
| 99 | 24.12.2026 | Wie viele Blöcke und Träger man trägt, hängt von der Stärke ab: Stufe 1 trägt einen, jede Stufe einen mehr, vorerst bis 5. Setzt Nr. 29 und 91 um, ändert Nr. 72. | Dass man von Anfang an zwei nehmen konnte, war nicht gewollt. |
| 100 | 24.12.2026 | Im Trainingspark gibt nur ein Treffer XP, daneben gibt es nichts. Setzt Nr. 28 um. | Wunsch von Tobias: Belohnt wird das Treffen. |
| 101 | 24.12.2026 | Training ist freiwillig. Wer nicht trainiert, trägt weiter nur ein Eisen. | Man kann es nebenbei machen, wenn man Lust hat. |
| 102 | 24.12.2026 | Das Automatisieren öffnet sich, sobald 5 fertige Träger auf dem Walztisch liegen, statt beim Abgeben von 5 Trägern. Ändert Nr. 67. | Folgt aus Nr. 101: Sonst bräuchte man Stärke 5 und das Training wäre Pflicht. |
| 103 | 24.12.2026 | Zuerst gibt es nur Stärke. Für Tempo ist ein Laufband gedacht, für Sprungkraft eine Stelle zum Hinüberspringen. Ergänzt Nr. 86. | Erst einmal klein halten. Sprungkraft braucht außerdem Springen und Treppe. |
| 104 | 24.12.2026 | Druckluftbohrer kostet 26, Riesenofen 42. Ändert für den Riesenofen Nr. 95. | Gemessen: sonst über 5 Minuten Pause davor. |
| 105 | 24.12.2026 | Im Training bleibt der Zeiger nie stehen, der nächste grüne Bereich kommt sofort. Nach einem Fehler zählt 0,6 Sekunden lang kein Klick. | Das Anhalten nach jedem Treffer hat gebremst. Die kurze Sperre verhindert, dass wildes Drücken etwas bringt. |
| 106 | 24.12.2026 | Je schmaler der grüne Bereich, desto mehr XP: 2 bis 5 je Treffer, nach einem Fehler wieder 2. Ergänzt Nr. 100. | Wunsch von Tobias: Schwereres soll sich mehr lohnen. |
| 107 | 24.12.2026 | Die Stufen brauchen 80, 105, 140 und 180 XP, das sind etwa 25, 32, 41 und 52 Sekunden. | Tobias wollte eine etwas stärkere Steigerung, die ersten beiden Zeiten sind seine Vorgabe. |
| 108 | 24.12.2026 | Ab 112 Trägern gibt es höhere Prämien (65, 70, 70, dann 75). Die Preise bleiben. Ergänzt Nr. 83 und 85. | Jede Prämie soll wieder für ein bis zwei neue Sachen reichen, damit man schneller zu den Maschinen kommt. |
| 109 | 24.12.2026 | Laufband und Sprungkraft kommen erst, wenn man den Turm betreten kann. Bis dahin ist der Trainingspark fertig. Ändert Nr. 103. | Vorher hätten beide wenig Nutzen. |
| 110 | 24.12.2026 | Als Nächstes die Sammelstation am ersten Pfeiler. Der Händler mit den Arbeitern kommt erst, wenn es um Maschinen geht. | Reihenfolge von Tobias. Einzelheiten der Sammelstation sind noch offen. |
| 111 | 24.12.2026 | Man setzt jeden Träger selbst ein, mit einem Klick in die weiße Struktur des aktuellen Bauabschnitts. Er rastet an der nächsten passenden Stelle ein. Der Seilzug fällt weg. Ändert Nr. 90. | Das Selberbauen steht im Vordergrund. Damit haben Treppe, Tempo, Sprungkraft und Stärke einen Zweck. |
| 112 | 24.12.2026 | Geld gibt es erst, wenn ein Träger am Turm sitzt. Für das Selbst-Einsetzen gibt es nicht mehr Geld als bisher. | Sonst würde man am vollen Lager verdienen, ohne zu bauen. |
| 113 | 24.12.2026 | Maschinen bauen den Turm nicht mehr allein weiter, sie liefern nur. Später kann ein seltener Arbeiter Träger holen und einsetzen. | Läuft die Fabrik, ist man vor allem oben und baut. |
| 114 | 24.12.2026 | Training bleibt freiwillig, darf aber praktisch nötig werden. Ergänzt Nr. 101. | Mit Stärke 1 sind es 1.500 Gänge, mit Stärke 5 nur 300. |
| 115 | 24.12.2026 | Eine Holztreppe wächst kostenlos außen um den Pfeiler mit, mit einem Steg rundherum auf jeder Ebene. | So kommt man an alle vier Ecken. Selbst hinaufzusteigen gehört zum Erlebnis. |
| 116 | 24.12.2026 | Springen mit der Leertaste und einem Knopf im Bild. Auf Trägern kann man stehen und so abkürzen. Ein Sturz kostet nur Zeit, höchstens etwa 3 Sekunden, dazu ein französischer Ausruf als Text. Im Heuhaufen landet man ohne Pause. | Man soll sich an Trick-Sprünge trauen. |
| 117 | 24.12.2026 | Die Sammelstation ist ein Zwischenlager und kommt erst zusammen mit den Förderbändern. Man stellt beliebig viele auf, mit Platz für 10, 25, 50 oder 100 Träger. Ist sie voll, hält das Band an. Ergänzt Nr. 110. | Am Anfang lagert niemand Träger ein. |
| 118 | 24.12.2026 | Der Kran hebt nur senkrecht von Station zu Station, anfangs 10 Träger über 2 Ebenen, ausgebaut höchstens über 4. Seitwärts transportieren Förderbänder. Vor dem Bau gibt es ein Bild zum Ansehen. | Ein einzelner Kran soll die Förderbänder nicht überflüssig machen. |
| 119 | 24.12.2026 | Beim Hinstellen rasten Formen in einer Linie mit anderen Formen ein, mit gleichem Abstand und einer Hilfslinie am Boden. F schaltet auf freies Bauen um. | Viele stört es, wenn etwas nicht symmetrisch steht. |
| 120 | 24.12.2026 | Bis zu den Maschinen bleibt es bei etwa 40 bis 45 Minuten, die Prämien werden dafür angepasst. | Ohne Seilzug werden die Wege länger. |
| 121 | 24.12.2026 | Reihenfolge: Einrasten, dann Treppe und selbst einsetzen (beides in einem Zug), Sammelstation, Laufband und Sprungkraft, Kran. Ändert Nr. 110. | Erst muss man auf den Turm kommen, bevor Lager und Kran oben etwas nützen. |
| 122 | 24.12.2026 | Die erste Treppe steht mit 112 Trägern, danach kommt mit jedem zweiten Stück der Eckstiele eine Ebene dazu. Ergänzt Nr. 115. | Wunsch von Tobias. Bis dahin reicht man vom Boden aus heran. |
| 123 | 24.12.2026 | Außen am Steg hält ein Seil beim Laufen auf, springend kommt man darüber. Zum Turm hin ist der Steg offen. | Niemand fällt aus Versehen, aber wer will, kann springen. |
| 124 | 24.12.2026 | Abkürzungen aus Brettern sind fest eingebaut. Einige gehen sofort, andere (roter Rand) erst mit mehr Sprungkraft. Ergänzt Nr. 116. | So lohnt sich das Training für die Sprungkraft später sichtbar. |
| 125 | 24.12.2026 | Landen kann man auf Treppe, Stegen, Brettern, Trägern, Steinsockeln und Heuhaufen. Ofen, Walzwerk, Formen und Stände bleiben Hindernisse. | Sonst steht man ständig auf den Geräten statt davor. |
| 126 | 24.12.2026 | Beim Einsetzen gleitet der Träger aus den Händen an seinen Platz, dazu Hammerschlag, Funken und „+1“. Der nächste geht sofort. | 1.500-mal derselbe Handgriff muss sich gut anfühlen und darf nicht bremsen. |
| 127 | 24.12.2026 | Ist der Pfeiler fertig, bleibt die Treppe stehen. Verbinden sich später die vier Pfeiler, schauen wir neu, vielleicht mit einem Aufzug in der Mitte. | Idee von Tobias, noch nicht festgelegt. |
| 128 | 24.12.2026 | Höhere Prämien (28, 34, 44, 115, dann 120, zum Schluss 250), die Große Walzstraße kostet 65. Ändert Nr. 108. | Hält die 40 bis 45 Minuten bis zu den Maschinen (Nr. 120). Mit einem Preis von 50 käme sie zugleich mit der Stufe davor. |
| 129 | 24.12.2026 | Stationen haben feste Eingänge und Ausgänge. Bänder docken dort gerade an, am Ofen und Walzwerk mit einer kleinen Rampe. Ändert die Regel, dass es rund um jede Station geht. | Ein Band, das schräg daneben endet, sieht falsch aus. So sieht man auch, wo Eingang und Ausgang sind. |
| 130 | 24.12.2026 | Förderbänder legt man Stück für Stück, am Ende geht es von selbst weiter. Ein langer Zug geht weiterhin. | Einzelne Stücke genau zu legen war zu schwer. |
| 131 | 24.12.2026 | Q nimmt ein Band ab der angeschauten Stelle weg statt immer ganz. | Wer nur das Ende ändern will, soll nicht von vorn anfangen. |
| 132 | 24.12.2026 | Rührmaschine und Walzmotor sind klein und haben feste Plätze an ihrer Anlage. | Sie waren größer als das, was sie antreiben. |
| 133 | 24.12.2026 | Alle Anlagen lassen sich von Anfang an kostenlos umstellen und in vier Richtungen drehen, auch Haufen, Stände und Trainingspark. Nur mit freien Händen, nicht unter den Turm, nicht auf ein Band. | Wunsch von Tobias: die Fabrik so ausrichten, wie man will. Umbauen soll zum Ausprobieren einladen und nichts kosten. |
| 134 | 24.12.2026 | Anlagen stehen im selben Raster wie die Förderbänder. | So liegt jeder Eingang genau vor einem Bandstück, egal wie man dreht. |
| 135 | 24.12.2026 | Alte Spielstände ziehen einmal automatisch um, ohne Kosten. | Niemand soll seine Fabrik neu bauen müssen. |
| 136 | 24.12.2026 | v0.14.0 wird dieses Umbauen, die Sammelstation rückt auf v0.15.0, Laufband und Sprungkraft auf v0.16.0, der Kran auf v0.17.0. Ändert Nr. 121. | Die Sammelstation lebt von Bändern, die sich gut legen lassen. |
| 137 | 24.12.2026 | Alle Schritte bis zum Kran werden nacheinander umgesetzt, ohne Rückfrage dazwischen, jeder als eigene Version: v0.15.0 Ofen, v0.16.0 Sammelstation, v0.17.0 Laufband und Sprungkraft, v0.18.0 Kran. Ändert Nr. 136. | Wunsch von Tobias. Jede Version bleibt einzeln wiederherstellbar. |
| 138 | 24.12.2026 | Flüssiges Eisen läuft in einer eigenen Gießrinne, nie auf einem Förderband. Sie beginnt immer am Ofen und füllt Formen, die daneben stehen. | So war es in echten Gießereien. Man sieht sofort, was Eisen ist und was Ware. |
| 139 | 24.12.2026 | Rinne und Band werden gleich bedient: Taste B, der Anfang entscheidet, was es wird. | Keine neue Taste, nichts Neues zu lernen. |
| 140 | 24.12.2026 | Die Kelle bleibt bei höchstens 5 Blöcken, auch mit dem Hochofen (8). | Der Hochofen soll die Rinne belohnen. |
| 141 | 24.12.2026 | Das Lager am Ofen gilt nur für Maschinen. Von Hand darf man immer einwerfen. | Niemand soll mit vollen Händen vor dem Ofen stehen. |
| 142 | 24.12.2026 | Der Techbaum bekommt zwei Seiten: Handarbeit und Fabrik. | 20 Karten passen am Tablet nicht lesbar auf eine Seite. Am Anfang sieht man nur, was man schon brauchen kann. |
| 143 | 24.12.2026 | Sammelstationen haben dieselbe Grundfläche und dieselben vier Eingänge wie der alte Seilzug. | Bänder in alten Spielständen kommen ohne Umbau an. |
| 144 | 24.12.2026 | Wer schon Bänder hatte, bekommt eine Sammelstation geschenkt. | Sonst stünde nach dem Update die Fabrik still. |
| 145 | 24.12.2026 | E nimmt an der Sammelstation, solange die Hand Platz hat, erst danach legt E ab. | Eine Taste reicht. Meist will man nehmen, denn füllen sollen die Bänder. |
| 146 | 24.12.2026 | Greifarme dürfen Sammelstationen leeren, aber zwischen zwei Stationen nur in eine Richtung. | So lassen sich Ketten bauen, zum Beispiel später zum Kran, ohne dass Träger im Kreis fahren. |
| 147 | 24.12.2026 | Der Walzmotor wartet bei 20 Trägern auf dem Tisch. | Sonst wäre der Walztisch ein unendliches Lager, und größere Sammelstationen wären nutzlos. |
| 148 | 25.12.2026 | Die Sprungkraft trainiert man an einer Glocke: ausholen, loslassen, hochspringen, anschlagen. Ändert Nr. 103 (irgendwo hinüberspringen). | Nach jedem Sprung über ein Hindernis müsste man sich umdrehen. An der Glocke geht es sofort weiter. Wirklich hinüber springt man am Turm. |
| 149 | 25.12.2026 | Jedes Gerät hat ein anderes Spiel: Hantel treffen, Laufband im Takt drücken, Glocke halten und loslassen. Die Regeln für Serien, Fehler und XP sind gleich. | Abwechslung, ohne dass man jedes Mal alles neu lernen muss. |
| 150 | 25.12.2026 | Tempo bringt 8 % je Stufe, höchstens 32 %. Sprunghöhe 0,65 bis 1,3, rote Bretter ab Stufe 3. | Spürbar, aber auf schmalen Brettern noch zu steuern. Die Bretter sollen nicht erst ganz am Ende gehen. |
| 151 | 25.12.2026 | Neue Geräte suchen sich in alten Spielständen selbst einen freien Platz. | Niemand soll wegen eines Updates seine Fabrik umräumen müssen. |
| 152 | 25.12.2026 | Oben hängt dieselbe Sammelstation außen am Steg, nur vorn und links. Man hängt sie selbst auf. | Man baut nur mit einer Sache, die man schon kennt, und auf den schmalen Stegen bleibt der Weg frei. Rechts und hinten ragt der nächste Steg darüber hinaus, dort käme kein Seil vorbei. |
| 153 | 25.12.2026 | Ein Kran hebt höchstens über 4 Ebenen. Für Ebene 5 bis 8 hängt man einen zweiten an den Steg. | Setzt Nr. 118 für alle acht Ebenen um, ohne die Grenze aufzuweichen. |
| 154 | 25.12.2026 | Der Kran arbeitet von allein und braucht niemanden, der ihn bedient. Er wartet kurz auf eine volle Last. | Er soll Wege sparen und keine neue Pflicht sein. Ohne das Warten führe er für jeden einzelnen Träger. |
| 155 | 25.12.2026 | Höchstens drei Kräne. Alles zusammen darf fast so viel kosten, wie ein Pfeiler einbringt. Ändert die bisherige Reserve von 15 %. | Tobias hatte alles ausgebaut und nichts mehr zu kaufen. Zwei Kräne reichen für alle Ebenen, der dritte ist für eine zweite Seite. |
| 156 | 25.12.2026 | Greifarme nehmen von Anfang an alles in einem festen Umkreis (1,3 Einheiten), reihum je ein Stück. Verbesserungen machen sie nur schneller. Ersetzt „Doppelte Greifer“ durch „Dampfgreifer“. | Wunsch von Tobias: Am Anfang hat man zwei Formen und einen Greifarm, der soll gleich beide bedienen. „Schneller“ versteht man sofort, „zwei Stücke“ war unklar. |
| 157 | 25.12.2026 | Eine Gießrinne lässt sich an jedem Stück verzweigen, beliebig oft. Das Eisen läuft in alle Äste. | Wunsch von Tobias: Die Rinne soll in mehrere Richtungen laufen, je nachdem, wie man baut. |
| 158 | 25.12.2026 | Beim Bauen wählt man Förderband oder Gießrinne aus, B wechselt. Ersetzt Nr. 139, dort entschied der Anfang. | Tobias fand nicht heraus, wie man eine Rinne statt eines Bands bekommt. |
| 159 | 25.12.2026 | Esc beendet zuerst das Bauen und öffnet erst danach das Menü. Dazu Enter und ein Knopf „Fertig“. Ergänzt Nr. 45. | Wunsch von Tobias. Enter und der Knopf helfen, falls der Browser Esc für das Vollbild braucht, und für den Stift. |
| 160 | 25.12.2026 | Über Formen springt man mit jeder Sprungkraft, zu Fuß halten sie weiter auf. | Eine Form ist halb so hoch wie der kleinste Sprung. Sonst müsste man in einer vollen Fabrik ständig außen herum. |
| 161 | 25.12.2026 | Was man umstellt, kann man auch ins Lager legen oder zum vollen Preis verkaufen. Die letzte Form und die großen Anlagen sind davon ausgenommen. | Wunsch von Tobias: Durch den größeren Kreis der Greifarme war einer übrig. Bänder und Rinnen gibt es auch schon zum vollen Preis zurück, so kostet Ausprobieren nichts. |
| 162 | 25.12.2026 | Selbst Eingelagertes holt Q nur, wenn man nichts genau anschaut. Frisch Gekauftes kommt weiter sofort. B wechselt zwischen dem, was im Lager liegt. | Sonst könnte man nichts mehr umstellen, sobald etwas im Lager liegt. |
| 163 | 25.12.2026 | Stärke geht bis 8, Tempo und Sprungkraft bleiben bei 5. Ändert Nr. 99. | Das Einsetzen oben ist am Ende der Engpass. Mit 8 schafft man etwa ein Viertel mehr, darüber hinaus nichts. |
| 164 | 25.12.2026 | Der Bohlenweg verschwindet, sobald das erste Förderband oder die erste Gießrinne liegt. | Er störte beim Ausrichten der Fabrik, obwohl er nichts sperrte. |
| 165 | 25.12.2026 | Formen und Greifarme rasten auch am Förderband ein, mit Platz für einen Greifarm und genau gegenüber einer anderen Reihe. F gilt jetzt auch für Greifarme. | Ohne das ließen sich zwei Reihen nicht sauber an ein Band stellen, und Tobias brauchte ein zweites. |
| 166 | 25.12.2026 | Schatten werden nur bei jedem zweiten Bild neu berechnet, Träger im Lager haben keine Nieten mehr. | Halbiert die Zeichenarbeit oben am Turm, und man sieht kaum einen Unterschied. |
| 167 | 25.12.2026 | Ist der erste Pfeiler fertig, öffnet sich der rechte. Dabei wird der ganze Streifen vom ersten bis zum zweiten Pfeiler frei, mit einem Weg hinüber. Nach dem zweiten öffnen sich die letzten beiden und die ganze Fläche dazwischen. Nach 6.000 Trägern geht es an allen weiter nach oben. Präzisiert Nr. 89. | Man soll am Ende die ganze Fläche zwischen den Pfeilern bebauen und begehen können. |
| 168 | 25.12.2026 | Öfen stehen nur im Anfangsgebiet, alles andere darf überall stehen. Je Pfeiler ist ein Ofen möglich, weitere kommen aber erst mit den letzten Pfeilern, falls es dann knapp wird. Präzisiert Nr. 89. | Dort liegen die Haufen. Gemessen: Ofen und Walzwerk bremsen auch ohne Upgrades nicht, sondern Greifarme und Formen. |
| 169 | 25.12.2026 | Tempo kommt nur noch von Arbeitern, der Techbaum bringt Menge. Heißer Wind, Winderhitzer, Geölte Walzen, Lange Kurbel, Feuchter Sand, Kühlwasser, Flinke Greifarme und Dampfgreifer fallen weg, das Geld gibt es zurück. Nur Förderbänder behalten ihre Karte. Ändert Nr. 30 und 156. | Wunsch von Tobias: Am ersten Pfeiler hat man am Ende mehr Eisen, als man verbauen kann. Am zweiten wird es wieder knapp, bis Arbeiter die Fabrik schneller machen. |
| 170 | 25.12.2026 | Es gibt sechs feste Berufe: Ofen, Kühlen (er pustet), Walzwerk, Greifarm, Kran, Einsetzen. Jede einzelne Maschine braucht ihren eigenen Arbeiter, auch jede Form und jeder Greifarm. | So muss man immer wieder nachsehen, ob der Richtige dabei ist, und das Geld hat lange ein Ziel. |
| 171 | 25.12.2026 | Vier Seltenheiten: Standard 20 bis 100 % schneller, Premium 30 bis 130 %, Super 40 bis 160 %, Mythisch 50 bis 200 %, jeweils über 5 Stufen. Preise 150, 300, 600, 1.200, für Greifarm und Kühlen ein Drittel. Präzisiert Nr. 34. | Seltene sind am Ende deutlich besser, ein ausgebildeter Standard ist aber lange besser als ein neuer Mythischer. |
| 172 | 25.12.2026 | Der Händler zeigt drei Arbeiter und wechselt alle 3 Minuten: 60 % Standard, 25 % Premium, 12 % Super, 3 % Mythisch. Mindestens einer passt zu einem freien Platz. Berufe, von denen viele fehlen, kommen öfter. | Am Anfang soll man auswählen müssen, ohne dass man lange umsonst wartet. |
| 173 | 25.12.2026 | Ausbildung kostet nur Zeit: 1, 2, 3 und 4 Minuten je Stufe. So lange fehlt der Arbeiter an seiner Maschine. Anfangs ist ein Platz da, ein zweiter und dritter lassen sich kaufen. | So lohnen sich Ersatzleute: Der gute bleibt an der Maschine, der neue lernt, dann tauscht man. |
| 174 | 25.12.2026 | Der Monteur gehört zu einer Sammelstation, holt dort einzeln Träger, läuft über die Treppe und setzt sie ein. Er bleibt langsamer als Tobias. Setzt Nr. 113 um. | Er unterstützt nur: Man baut an einem Pfeiler, während die anderen langsam von allein wachsen. |
| 175 | 25.12.2026 | Arbeiter sind kleine Figuren, etwa wie Zwerge. Man setzt sie selbst in die Maschine ein, und dort sieht man sie arbeiten. | Wunsch von Tobias: Sie sollen wirklich an ihrer Maschine stehen. |
| 176 | 25.12.2026 | Der Streik kommt zusammen mit den Arbeitern, zufällig alle 5 bis 10 Minuten. Am Eingang steht dann ein Löschwagen der Polizei: Schlauch holen und die Streikenden nass spritzen. Eine Kantine verlängert die Ruhe auf 10 bis 15 Minuten. Präzisiert Nr. 35. | Wunsch von Tobias, passt zu Paris und bleibt witzig. |
| 177 | 25.12.2026 | Pfeiler, Arbeiter und Streik werden drei Versionen direkt hintereinander (v0.21.0 bis v0.23.0). Getestet wird, wenn alles drin ist. Die letzten zwei Pfeiler werden v0.24.0. | Jeder Teil lässt sich einzeln zurücknehmen. |
| 178 | 25.12.2026 | Die Pfeiler werden nacheinander gebaut. Erst wenn die ersten 1.500 Träger sitzen, sind am zweiten Pfeiler Stellen frei. Er ist das Spiegelbild des ersten. | Es bleibt einfach: Man weiß immer, wo es weitergeht. Der echte Turm ist auch spiegelgleich. |
| 179 | 25.12.2026 | Weit entfernte Pfeiler und Stege werden einfacher gezeichnet. | Zwei Pfeiler sollen das Tablet nicht mehr belasten als vorher einer. |
| 180 | 25.12.2026 | Wo eine Form etwas zum Herausnehmen hat, geht das vor dem Ansehen des Kühlers. | Sonst öffnet man beim schnellen Arbeiten ständig aus Versehen das Fenster. |
| 181 | 25.12.2026 | Die Dampfwinde bleibt, hebt aber nur noch mehr auf einmal. Schneller wird der Kran nur mit einem Kranführer. | Tempo kommt ab jetzt nur von Arbeitern, außer bei den Förderbändern (Nr. 169). |
| 182 | 25.12.2026 | Wer beim Streik nass geworden ist, arbeitet 30 Sekunden lang 50 Prozent schneller. | Schnelles Löschen soll sich lohnen und den Ausfall etwa ausgleichen, ein Streik aber kein Geschenk sein. Der Wert ist von Claude geschätzt und lässt sich leicht ändern. |
| 183 | 25.12.2026 | Mit dem Stift folgt der Wasserstrahl der Spitze, solange man ihn aufs Bild hält. Die Kamera bleibt dabei stehen. | So kann man am Tablet mehrere nacheinander nass spritzen, ohne jedes Mal neu zu zielen. |
| 184 | 25.12.2026 | Die Kantine kostet 320 und zählt nicht zu dem, was man sich mit dem ersten Pfeiler leisten kann. | Streiks gibt es erst danach, bezahlt wird sie vom Geld des zweiten Pfeilers. |
| 185 | 25.12.2026 | Förderbänder zweigen in bis zu drei Richtungen ab, immer im rechten Winkel. | Vorgabe von Tobias: So bleibt alles gerade, und eine Fabrik beliefert mehrere Pfeiler. |
| 186 | 25.12.2026 | An Abzweigen bekommt jede Station gleich viel, nicht jeder Ast. Volle Stationen und unfertige Äste werden übersprungen. | Bei strengem Abwechseln bekäme bei drei Abzweigen hintereinander die erste Station die Hälfte und die letzte nur ein Achtel. |
| 187 | 25.12.2026 | Ein Greifarm belädt alle Bänder abwechselnd, die bei ihm anfangen. | So hatte Tobias es gebaut, und so erwartet man es. |
| 188 | 25.12.2026 | Aus jedem Walzwerk nimmt nur ein Greifarm. | Vorgabe von Tobias: Mehr Ausstoß soll ein zweites Walzwerk bringen und nicht mehr Arme am ersten. |
| 189 | 25.12.2026 | Mit den letzten zwei Pfeilern baut man an mehreren gleichzeitig, und eine Fabrik reicht dafür nicht mehr. Mehr schafft man mit weiteren Öfen und Walzwerken. Ergänzt Nr. 167 bis 177. | Ziel von Tobias: Arbeiter und Automatisieren bringen erst Tempo, danach soll die ganze Produktion wachsen. |
| 190 | 25.12.2026 | Weitere Öfen stehen nur auf dem ersten Bauplatz, weitere Walzwerke überall. Bestätigt Nr. 168. | Dort liegen Erz und Kohle, und Förderbänder behalten ihre Aufgabe. |
| 191 | 25.12.2026 | Es gibt bis zu vier Öfen und vier Walzwerke, jedes teurer als das davor. Präzisiert Nr. 31 und 189. | So hat das Geld nach dem zweiten Pfeiler ein Ziel, und die Fabrik wächst Schritt für Schritt. |
| 192 | 25.12.2026 | Pfeiler 3 und 4 gehen zusammen auf, und man baut an beiden gleichzeitig. An allen vieren zugleich geht es erst beim nächsten Stück nach oben. Präzisiert Nr. 189. | Von Tobias bestätigt: 1 und 2 sind dann schon bis zur ersten Etage fertig. |
| 193 | 25.12.2026 | Pfeiler (v0.25.0) und weitere Öfen und Walzwerke (v0.26.0) sind zwei getrennte Versionen. | Von Tobias bestätigt: So lässt sich jede einzeln testen und zurücknehmen. |
| 194 | 25.12.2026 | Höchstens 3 Kräne, mit dem ersten fertigen Pfeiler 4, mit dem zweiten 8. Ändert die bisherige Grenze von 3. | Der vierte ist Tobias' Idee: Am zweiten Pfeiler musste ein Kran vom ersten umziehen. Mit 8 reicht es hinten für beide Pfeiler. |
| 195 | 25.12.2026 | Man setzt an dem Pfeiler ein, bei dem man steht. Jeder hat seinen eigenen Bauabschnitt. Oben links steht dieser Pfeiler, darunter klein der andere. | Kein Umschalten nötig, und man sieht trotzdem, wo die nächste Prämie wartet. |
| 196 | 25.12.2026 | Monteure bauen an dem Pfeiler, an dem ihre Sammelstation steht. Präzisiert Nr. 174. | So bestimmt man mit der Station, wo gebaut wird, und muss nichts extra einstellen. |
| 197 | 25.12.2026 | Pfeiler, Gerüst und Heuhaufen werden je nach Entfernung in drei Genauigkeiten gezeichnet. | Vier Pfeiler kosten so etwa so viel wie vorher zwei. |
| 198 | 25.12.2026 | Am Anfang und in der Mitte des Spiels baut man ständig die Fabrik aus, bis sie ausgereizt ist. Danach baut man nur noch den letzten Rest zu Ende. | Ziel von Tobias: Anfang und Mitte sind das Interessante, dort soll es immer etwas zu tun geben. |
| 199 | 25.12.2026 | Ein Ofen schafft künftig weniger, damit sich weitere Öfen und Walzwerke wirklich lohnen. Präzisiert Nr. 191. Die genauen Zahlen sind noch ein Vorschlag. | Wunsch von Tobias. Heute versorgt ein Hochofen drei Walzwerke, Ofen drei und vier brächten nichts. |
| 200 | 25.12.2026 | Vor v1.0.0 kommt ein eigener Grafik-Block, ausgerichtet auf den PC: Bloom, bewegtes Wasser, weiche Schatten, feinere Bäume und mehr. Teures bleibt abschaltbar. | Wunsch von Tobias: Das Spiel ist für den PC, und der schafft das. Am Ende gebaut, passt die Grafik zum fertigen Inhalt. |
