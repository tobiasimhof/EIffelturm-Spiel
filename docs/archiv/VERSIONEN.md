# Versionen

Neueste oben. Je Version: Datum, was, warum, wie geprüft.

## Geplant: v0.2.0 – die erste spielbare Version (wartet auf OK)

- **Ziel:** Der Kreislauf der Handarbeit ist spielbar: holen, rühren, gießen, abkühlen, walzen, tragen, platzieren, Geld.
- **Baustelle:** zwei Haufen, ein Ofen, eine Form, ein Walzwerk, der erste Fuß des Turms mit etwa 60 Trägern.
- **Steuerung:** WASD laufen, Maus umsehen, Mausrad Abstand, E halten zum Arbeiten, Esc Pause. Kamera hinter der Figur. Noch kein Springen.
- **Anzeigen:** Geld, platzierte Träger, was man trägt, Hinweis auf den nächsten Schritt. Einige Geräusche, automatisches Speichern.
- **Zeiten (Startwerte):** aufnehmen je 1 s, rühren 5 s, gießen 2 s, abkühlen 12 s, walzen 4 s, platzieren 4 s. Mit Wegen etwa 30 s je Träger.
- **Noch nicht dabei:** Händler, Maschinen, Arbeiter, Training, der ganze Turm.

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
