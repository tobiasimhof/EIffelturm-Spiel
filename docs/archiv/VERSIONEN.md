# Versionen

Neueste oben. Je Version: Datum, was, warum, wie geprüft.

## Geplant: v0.3.0 – Händler, Techbaum und der erste Pfeiler (wartet auf OK)

- **Ziel:** Das Geld bekommt einen Sinn, und die Produktion wächst Schritt für Schritt.
- **Klicken statt halten:** Halten nur beim Eisen herauslassen und beim Walzen. Ein Klick löst genau einen Handgriff aus. Linke Maustaste und Antippen mit dem Stift wirken wie E. Vorschlag: Rühren startet man mit einem Klick, danach arbeitet der Ofen allein.
- **Händler für Werkzeuge und Maschinen:** Schaufel, Eimer, größere Kelle, Blockzange, Tragegurt, weitere Formen, die ersten zwei Maschinen.
- **Händler für Upgrades:** Techbaum mit vier Spalten (Werkzeuge, Ofen, Formen, Walzwerk). Gekauft, kaufbar und gesperrt sind auf einen Blick zu unterscheiden.
- **Selbst hinstellen:** Formen und Maschinen erscheinen als Umriss vor der Figur, grün heißt passt. Aufheben und umstellen geht jederzeit ohne Kosten.
- **Erste Maschinen als Ziel:** Rührmaschine (Ofen startet von allein) und Walzmotor (walzt ohne Halten).
- **Erster Pfeiler in endgültiger Größe** mit etwa 1.500 Trägern, Teil des Bauplans mit 18.038 Teilen. Träger gibt man unten ab, ein Seilzug zieht sie hoch. Der alte Spielstand bleibt gültig.
- **Startpreise:** Schaufel 12, Formen freischalten 20 (die zweite Form ist dabei), danach 15 bis 100. Durchgerechnet: Durch das Klicken dauern 10 Träger nur noch gut 4 statt 5 Minuten, die Schaufel gibt es weiterhin nach etwa 5 Minuten. Mehr Erz und mehr Formen allein bringen wenig, weil man danach vor allem läuft. Deshalb gibt es auch Kelle, Zange und Tragegurt für mehrere Stück. Ziel sind 3 bis 6 Minuten zwischen zwei Käufen.
- **Noch nicht dabei:** Förderbänder, Arbeiter, Streik, Training, Polieren und Glück, die anderen drei Pfeiler.

## v0.2.1 – Rückmeldung zu v0.2.0 und Plan für v0.3.0 (23.12.2026, nur Doku)

**Was**
- Rückmeldung nach dem ersten Spielen festgehalten, Plan für v0.3.0 aufgeschrieben.

**Warum**
- Die Händler sind der nächste große Schritt, und das Halten der Taste war der einzige Kritikpunkt.

**Geprüft**
- Tempo und Preise mit einem Rechenmodell überschlagen. Es trifft den gemessenen Wert aus v0.2.0 (4,7 zu 4,75 Minuten für 10 Träger).

## v0.2.0 – die erste spielbare Version (23.12.2026)

**Plan**
- Der Kreislauf der Handarbeit ist spielbar: holen, rühren, gießen, abkühlen, walzen, tragen, platzieren, Geld. Noch ohne Händler, Maschinen, Arbeiter, Training und ganzen Turm.

**Was**
- Baustelle an der Seine mit zwei Haufen, Ofen, Form, Walzwerk und dem ersten Turmfuß als Probestück mit 64 Trägern.
- Figur läuft, trägt und arbeitet. Funken, Rauch und glühendes Eisen, das in der Form sichtbar abkühlt.
- Steuerung mit Tastatur und Maus, dazu Ziehen mit dem Stift, Pfeiltasten und Plus/Minus für das Tablet.
- Startbild und Menü mit Pause, Lautstärke, Schatten, Tempo beim Umsehen, Vollbild, Speichern und „Von vorn beginnen“ mit Rückfrage.
- Hinweis auf den nächsten Schritt, Pfeil am Ziel und am Bildrand. Geräusche. Automatisches Speichern alle 10 Sekunden und nach jedem Träger.
- Zeiten in Sekunden: aufnehmen 1, einwerfen 0,4, rühren 5, Kelle füllen 1, gießen 1, abkühlen 12, walzen 4, platzieren 4.

**Warum so**
- Die volle Kelle gibt es nur, wenn eine Form frei ist. Sonst könnte man sich festspielen.
- Beim Loslassen läuft der Balken langsam zurück, damit ein kurzer Aussetzer nicht alles kostet.
- Hinter jeder Programmdatei steht die Versionsnummer, damit der Browser nach einem Update nicht alte und neue Dateien mischt.

**Geprüft**
- 14 Tests ohne Grafik, darunter: 10 Träger in knapp 5 Minuten, der ganze Fuß lässt sich zu Ende bauen, keine Sackgassen bei 40 zufälligen Spielverläufen, kaputte Spielstände.
- 4 Durchläufe im echten Browser: erster und letzter Träger mit Tastatur, Maus und Menü, Tablet-Größe mit Stift und Finger, Neuladen mit Spielstand.
- Bilder aller Arbeitsschritte angesehen.

**Nicht geprüft**
- Echtes Tablet und echte Grafikkarte: Der Testrechner hat beides nicht. Die Bewegung der gefangenen Maus kam im Test aus nachgestellten Werten. Ob sich alles flüssig anfühlt, zeigt erst das Ausprobieren.

## v0.1.2 – Vergleichsspiel, Turmgröße, Rückmeldungen (23.12.2026, nur Doku)

**Was**
- Rückmeldungen im Archiv zusammengefasst statt wörtlich, Regel dazu in `CLAUDE.md` geändert.
- Vergleichsspiel ausgewertet und in `docs/SPIEL.md` festgehalten.
- Mehrere Tausend Turmteile, keine feste Spielzeit, Abkühlen 10 bis 15 Sekunden.
- Plan für v0.2.0 aufgeschrieben.

**Warum**
- Das Repo ist öffentlich, dort sollen keine wörtlichen Zitate stehen.
- 600 Teile waren zu wenig, und 30 Sekunden Abkühlen passten nicht zum gewünschten Tempo.

**Geprüft**
- Keine wörtlichen Zitate mehr in den aktuellen Dateien, alle Links führen zu vorhandenen Dateien.

## v0.1.1 – Herstellungskette geklärt (23.12.2026, nur Doku)

**Was**
- `docs/SPIEL.md` neu geschrieben: Kette, Automatisierung, drei Händler, Techbaum, Trainingspark, Streik, Polieren und Glück, zweiter Turm, Balance.
- Entscheidungen Nr. 21 bis 40 und alle Antworten aus den 6 Fragerunden im Archiv festgehalten.
- Offene Fragen und nächster Schritt in der `README.md` aktualisiert.

**Warum**
- Preise, Maschinen und Förderbänder bauen auf der Kette auf. Sie musste feststehen, bevor die erste spielbare Version geplant wird.

**Geprüft**
- Alle Links in der Doku führen zu vorhandenen Dateien, das Lager ist unverändert.

**Bewusst offen gelassen**
- Preise und Tempo, Aufteilung der XP, Kran oder Aufzug, Aussehen des Techbaums. Das klären wir, wenn man schon spielen kann.

## v0.1.0 – Ordnerstruktur und Doku (23.12.2026)

**Was**
- Ordner angelegt: `src/` mit `daten`, `regeln`, `welt3d`, `oberflaeche` und `steuerung`, dazu `assets/`, `lager/`, `tests/` und `docs/`. Jeder noch leere Ordner hat eine kurze Erklärdatei.
- Alle 9 Kenney-Pakete nach `lager/` sortiert: 766 Modelle (GLB) mit Farbdateien und Vorschaubildern, 230 Sounds (OGG), alle Lizenzdateien.
- Die 9 Original-ZIPs unverändert nach `lager/zip/` verschoben.
- `README.md`, `CLAUDE.md`, `docs/SPIEL.md` und dieses Archiv angelegt.

**Warum**
- Spielregeln, 3D, Oberfläche, Steuerung und Daten sollen getrennt sein, damit sich Preise ohne Code ändern lassen und ein ganzer Durchgang ohne Grafik getestet werden kann.
- `lager/` und `assets/` sind getrennt, damit das Spiel klein bleibt und für Steam nur `assets/` eingepackt wird.
- Jedes Paket hat einen eigenen Ordner, weil die Farbdateien überall gleich heißen, aber verschieden sind.
- Aufbau nach dem Vorbild von ErstesSpiel, aber mit 3 statt 8 Archivdateien.

**Geprüft**
- Jede Datei im Lager ist mit dem Original im ZIP identisch, alle ZIPs sind unbeschädigt.
- Alle 766 Modelle laden in einem echten Browser mit three.js ohne Fehler, und jedes hat ein Vorschaubild.
- Alle 9 Lizenzen sind da, alle Links in der Doku führen zu vorhandenen Dateien.

**Bewusst weggelassen**
- Noch kein Spielcode. `assets/` ist leer, bis die ersten Modelle ausgewählt sind.
- Andere Dateiformate (FBX, OBJ, DAE, STL) bleiben nur in den ZIPs.

## Vorgeschichte (bis 23.12.2026)

In einem früheren Chat wurden Spielidee, Technik und Grundregeln festgelegt und 9 Kenney-Pakete ausgesucht und geprüft. Tobias hat sie am 23.12.2026 als ZIP hochgeladen und GitHub Pages eingeschaltet.
