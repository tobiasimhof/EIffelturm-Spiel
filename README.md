# Eiffelturm-Spiel

> Arbeitstitel. Diese Datei wird in jedem neuen Chat zuerst gelesen und bleibt kurz. Einzelheiten stehen in `docs/`.

**Spielidee:** Ein 3D-Aufbauspiel, in dem man den Eiffelturm baut. Man läuft mit einer eigenen Figur über die Baustelle und macht am Anfang alles von Hand: Erz und Kohle holen, Eisen schmelzen, gießen, abkühlen lassen, walzen und zum Turm tragen. Mit dem verdienten Geld kommen nach und nach Maschinen, Arbeiter und Förderbänder dazu. Gespielt wird am PC im Browser, später auf Steam.

## Stand

| | |
|---|---|
| **Aktuelle Version** | v0.7.1 vom 24.12.2026 (Spiel wie v0.7.0, dazu der neue Plan) |
| **Letzter Schritt** | v0.6.0: Ich-Perspektive (First Person), bedient wird, worauf man schaut. v0.7.0: Der Pfeiler hat 25 Bauabschnitte, jeder fertige bringt eine Prämie. |
| **Nächster Schritt** | Der Plan für v0.8.0 (Grafik aus der Nähe) und v0.9.0 (verständlicher spielen und automatisieren) steht oben in [`docs/archiv/VERSIONEN.md`](docs/archiv/VERSIONEN.md) und **wartet auf Tobias' OK**, mit drei Fragen. Danach beide in einem Zug umsetzen. |
| **Live-Link** | https://tobiasimhof.github.io/EIffelturm-Spiel/ |

**Steuerung:** WASD laufen, Maus umsehen. E oder Mausklick benutzt, was man anschaut, gedrückt halten nur beim Walzen. Q umstellen, R drehen, B Förderband ziehen, Esc Menü und Pause. Mit dem Stift am Tablet: ziehen zum Umsehen, eine Station antippen statt E, die Knöpfe unten im Bild gehen auch.

## Offene Fragen

1. **Plan für v0.8.0 und v0.9.0:** Gefällt der Stil im [Vergleichsbild](docs/archiv/entwuerfe/v0.8.0-vergleich.jpg)? Passen die neuen Preise für Ofen und Walze? Bleibt das Gießen vorerst Handarbeit?
2. **Anfangsphase:** Die ersten zwei Prämien haben Spaß gemacht. Tobias spielt nebenher weiter: Wie lange dauert es bis zum Automatisieren?
3. **Trainingspark:** Was bringen Stärke und Sprungkraft im Spiel? Vor v0.10.0 mit „Grill Me“ klären.
4. **Turm:** Im Moment zieht ein Seilzug jeden Träger hoch. Reicht das, oder kommen Kran, Aufzug und Treppe dazu?
5. **Name** des Spiels
6. **Vor Steam:** Soll der Code öffentlich auf GitHub bleiben?

## Wegweiser

| Ordner oder Datei | Was liegt dort? |
|---|---|
| [`CLAUDE.md`](CLAUDE.md) | Arbeitsregeln für jeden Chat |
| [`docs/SPIEL.md`](docs/SPIEL.md) | Das Spielkonzept ausführlich |
| [`docs/archiv/VERSIONEN.md`](docs/archiv/VERSIONEN.md) | Je Version: Datum, was geändert wurde und warum |
| [`docs/archiv/ENTSCHEIDUNGEN.md`](docs/archiv/ENTSCHEIDUNGEN.md) | Alle Entscheidungen mit Begründung |
| [`docs/archiv/RUECKMELDUNGEN.md`](docs/archiv/RUECKMELDUNGEN.md) | Tobias' Rückmeldungen, zusammengefasst |
| [`index.html`](index.html) | Die Startseite des Spiels mit Startbild, Anzeigen und Menü |
| [`src/daten/`](src/daten/) | Preise, Zeiten, Mengen, Bauteilliste des Turms |
| [`src/regeln/`](src/regeln/) | Spielregeln: Herstellung, Kaufen, Hinstellen, Förderbänder, Speichern |
| [`src/welt3d/`](src/welt3d/) | Alles Sichtbare in 3D: Hände, Baustelle, Turm, Licht |
| [`src/oberflaeche/`](src/oberflaeche/) | Anzeigen, Menüs, Fenster zum Kaufen |
| [`src/steuerung/`](src/steuerung/) | Maus, Tastatur, Kamera |
| [`assets/`](assets/) | Modelle und Sounds, die wirklich im Spiel sind |
| [`lager/`](lager/) | Vorrat: alle Kenney-Modelle und -Sounds, dazu die Original-ZIPs |
| [`tests/`](tests/) | Automatische Prüfungen |
| [`vendor/`](vendor/) | three.js 0.188.0, unverändert (MIT-Lizenz) |
| [`werkzeuge/`](werkzeuge/) | Hilfsprogramm für die Versionsnummer |

Modelle und Sounds stammen von [Kenney](https://www.kenney.nl) (CC0).
