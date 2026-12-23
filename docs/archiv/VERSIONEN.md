# Versionen

Neueste oben. Je Version: Datum, was, warum, wie geprüft.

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
