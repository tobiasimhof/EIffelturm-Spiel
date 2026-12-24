# Eiffelturm-Spiel

> Arbeitstitel. Diese Datei wird in jedem neuen Chat zuerst gelesen und bleibt kurz. Einzelheiten stehen in `docs/`.

**Spielidee:** Ein 3D-Aufbauspiel, in dem man den Eiffelturm baut. Man läuft mit einer eigenen Figur über die Baustelle und macht am Anfang alles von Hand: Erz und Kohle holen, Eisen schmelzen, gießen, abkühlen lassen, walzen und zum Turm tragen. Mit dem verdienten Geld kommen nach und nach Maschinen, Arbeiter und Förderbänder dazu. Gespielt wird am PC im Browser, später auf Steam.

## Stand

| | |
|---|---|
| **Aktuelle Version** | v0.10.0 vom 24.12.2026 |
| **Letzter Schritt** | v0.10.0: Trainingspark. Ohne Training trägt man ein Eisen, mit Hantelstemmen bis zu fünf. Das Training ist freiwillig, das Automatisieren geht auch ohne. |
| **Nächster Schritt** | Tobias probiert v0.8.0 bis v0.10.0 aus (offene Fragen 1, 2, 4 und 5). Vorschlag für v0.11.0: Laufband für das Tempo. Danach der zweite Bereich, vorher mit „Grill Me“ klären. Ausblick oben in [`docs/archiv/VERSIONEN.md`](docs/archiv/VERSIONEN.md). |
| **Live-Link** | https://tobiasimhof.github.io/EIffelturm-Spiel/ |

**Steuerung:** WASD laufen, Maus umsehen. E oder Mausklick benutzt, was man anschaut, gedrückt halten nur beim Walzen. Q umstellen, R drehen, B Förderband ziehen, Esc Menü und Pause. Mit dem Stift am Tablet: ziehen zum Umsehen, eine Station antippen statt E, die Knöpfe unten im Bild gehen auch.

## Offene Fragen

1. **Anfangsphase:** Wie lange dauert es bis zum Automatisieren, und passen die neuen Preise für Ofen und Walze?
2. **Automatisieren:** Versteht man jetzt ohne Erklärung, wie Greifarm und Band zusammengehören?
3. **Nach dem ersten Pfeiler:** Andere Bereiche, Sammelstation, Kran, Treppe und selbst einsetzen. Die Richtung steht in [`docs/SPIEL.md`](docs/SPIEL.md), Einzelheiten vorher mit „Grill Me“ klären.
4. **Trainingspark:** Fühlt sich das Treffen gut an? Zu leicht, zu schwer, zu lang? Lohnt es sich genug? Gemessen spart es bis zum Automatisieren kaum Zeit. Kommen als Nächstes Tempo (Laufband) und Sprungkraft (hinüberspringen)?
5. **Tablet:** Läuft v0.8.0 flüssig? Wenn nicht: im Menü „Feine Oberflächen“ ausschalten.
6. **Name** des Spiels
7. **Vor Steam:** Soll der Code öffentlich auf GitHub bleiben?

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
| [`assets/`](assets/) | Modelle, Sounds und Schrift, die wirklich im Spiel sind |
| [`lager/`](lager/) | Vorrat: alle Kenney-Modelle und -Sounds, dazu die Original-ZIPs |
| [`tests/`](tests/) | Automatische Prüfungen |
| [`vendor/`](vendor/) | three.js 0.188.0, unverändert (MIT-Lizenz) |
| [`werkzeuge/`](werkzeuge/) | Hilfsprogramm für die Versionsnummer |

Modelle und Sounds stammen von [Kenney](https://www.kenney.nl) (CC0), die Schrift ist Zilla Slab von Mozilla (OFL).
