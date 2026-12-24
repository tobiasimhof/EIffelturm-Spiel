# Eiffelturm-Spiel

> Arbeitstitel. Diese Datei wird in jedem neuen Chat zuerst gelesen und bleibt kurz. Einzelheiten stehen in `docs/`.

**Spielidee:** Ein 3D-Aufbauspiel, in dem man den Eiffelturm baut. Man läuft mit einer eigenen Figur über die Baustelle und macht am Anfang alles von Hand: Erz und Kohle holen, Eisen schmelzen, gießen, abkühlen lassen, walzen und zum Turm tragen. Mit dem verdienten Geld kommen nach und nach Maschinen, Arbeiter und Förderbänder dazu. Gespielt wird am PC im Browser, später auf Steam.

## Stand

| | |
|---|---|
| **Aktuelle Version** | v0.5.0 vom 24.12.2026 |
| **Letzter Schritt** | Die neue Anfangsphase: Erz und Kohle losschlagen, immer besseres Werkzeug, Formen, Ofen und Walze Schritt für Schritt bis 5. Nach etwa 45 bis 60 Minuten öffnet sich das Automatisieren. |
| **Nächster Schritt** | Tobias spielt die Anfangsphase, danach wird sie nachgebessert, bis sie sitzt. Automatisieren verständlicher machen und die Grafik kommen erst danach. Ausblick oben in [`docs/archiv/VERSIONEN.md`](docs/archiv/VERSIONEN.md). |
| **Live-Link** | https://tobiasimhof.github.io/EIffelturm-Spiel/ |

**Steuerung:** WASD laufen, Maus umsehen, Mausrad Abstand. E oder Mausklick für jeden Handgriff und jeden Schlag, gedrückt halten nur beim Walzen. Q umstellen, R drehen, B Förderband ziehen, Esc Menü und Pause. Mit dem Stift am Tablet: ziehen zum Umsehen, antippen statt E, die Knöpfe unten im Bild gehen auch.

## Offene Fragen

1. **Anfangsphase:** Fühlt sich das Losschlagen gut an? Dauert es wirklich 45 bis 60 Minuten, bis man automatisieren darf?
2. **Trainingspark:** Kommt er noch, wenn es keine Stärke gibt?
3. **Turm:** Im Moment zieht ein Seilzug jeden Träger hoch. Reicht das, oder kommen Kran, Aufzug und Treppe dazu?
4. **Name** des Spiels
5. **Grafik:** Wann kommt die nächste Design-Stufe? Vorschlag dazu unter „Aussehen“ in [`docs/SPIEL.md`](docs/SPIEL.md).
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
| [`src/welt3d/`](src/welt3d/) | Alles Sichtbare in 3D: Figur, Baustelle, Turm, Licht |
| [`src/oberflaeche/`](src/oberflaeche/) | Anzeigen, Menüs, Fenster zum Kaufen |
| [`src/steuerung/`](src/steuerung/) | Maus, Tastatur, Kamera |
| [`assets/`](assets/) | Modelle und Sounds, die wirklich im Spiel sind |
| [`lager/`](lager/) | Vorrat: alle Kenney-Modelle und -Sounds, dazu die Original-ZIPs |
| [`tests/`](tests/) | Automatische Prüfungen |
| [`vendor/`](vendor/) | three.js 0.188.0, unverändert (MIT-Lizenz) |
| [`werkzeuge/`](werkzeuge/) | Hilfsprogramm für die Versionsnummer |

Modelle und Sounds stammen von [Kenney](https://www.kenney.nl) (CC0).
