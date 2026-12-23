# Eiffelturm-Spiel

> Arbeitstitel. Diese Datei wird in jedem neuen Chat zuerst gelesen und bleibt kurz. Einzelheiten stehen in `docs/`.

**Spielidee:** Ein 3D-Aufbauspiel, in dem man den Eiffelturm baut. Man läuft mit einer eigenen Figur über die Baustelle und macht am Anfang alles von Hand: Erz und Kohle holen, Eisen rühren, gießen, abkühlen lassen, walzen, zum Turm tragen und festnieten. Mit dem verdienten Geld kommen nach und nach Maschinen, Arbeiter und Förderbänder dazu. Ein Durchgang dauert 3 bis 5 Stunden. Gespielt wird am PC im Browser, später auf Steam.

## Stand

| | |
|---|---|
| **Aktuelle Version** | v0.1.1 vom 23.12.2026 (nur Doku) |
| **Letzter Schritt** | Herstellungskette mit „Grill Me“ geklärt und in [`docs/SPIEL.md`](docs/SPIEL.md) festgehalten. Es gibt noch keinen Spielcode. |
| **Nächster Schritt** | Die erste spielbare Version planen, nur mit Handarbeit: laufen, einen Träger herstellen, zum Turm tragen, platzieren, Geld bekommen |
| **Live-Link** | https://tobiasimhof.github.io/EIffelturm-Spiel/ (das Spiel erscheint dort mit der ersten spielbaren Version) |

## Offene Fragen

1. **Steuerung und Kamera** im Detail (für die erste spielbare Version nötig)
2. **Zahlenbalance:** Preise und Tempo. Dazu gehört, ob Träger später mehr wert werden, siehe „Balance“ in [`docs/SPIEL.md`](docs/SPIEL.md).
3. **Techbaum:** Wie sieht er im Menü des Händlers aus?
4. **Trainingspark:** Wie teilen sich die XP auf? Klären wir beim Spielen.
5. **Förderbänder:** Wie genau platziert man sie?
6. **Turm:** Kran oder Aufzug, und wie wird das Platzieren automatisiert?
7. **Name** des Spiels
8. **Vor Steam:** Soll der Code öffentlich auf GitHub bleiben?

## Wegweiser

| Ordner oder Datei | Was liegt dort? |
|---|---|
| [`CLAUDE.md`](CLAUDE.md) | Arbeitsregeln für jeden Chat |
| [`docs/SPIEL.md`](docs/SPIEL.md) | Das Spielkonzept ausführlich |
| [`docs/archiv/VERSIONEN.md`](docs/archiv/VERSIONEN.md) | Je Version: Datum, was geändert wurde und warum |
| [`docs/archiv/ENTSCHEIDUNGEN.md`](docs/archiv/ENTSCHEIDUNGEN.md) | Alle Entscheidungen mit Begründung |
| [`docs/archiv/RUECKMELDUNGEN.md`](docs/archiv/RUECKMELDUNGEN.md) | Tobias' Rückmeldungen im Wortlaut |
| [`src/daten/`](src/daten/) | Preise, Zeiten, Mengen, Bauteilliste des Turms |
| [`src/regeln/`](src/regeln/) | Spielregeln: Geld, Herstellung, Arbeiter, Speichern |
| [`src/welt3d/`](src/welt3d/) | Alles Sichtbare in 3D: Figur, Baustelle, Turm, Licht |
| [`src/oberflaeche/`](src/oberflaeche/) | Anzeigen, Menüs, Fenster zum Kaufen |
| [`src/steuerung/`](src/steuerung/) | Maus, Tastatur, Kamera |
| [`assets/`](assets/) | Modelle und Sounds, die wirklich im Spiel sind |
| [`lager/`](lager/) | Vorrat: alle Kenney-Modelle und -Sounds, dazu die Original-ZIPs |
| [`tests/`](tests/) | Automatische Prüfungen |

Modelle und Sounds stammen von [Kenney](https://www.kenney.nl) (CC0).
