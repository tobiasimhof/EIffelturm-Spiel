# Eiffelturm-Spiel

> Arbeitstitel. Diese Datei wird in jedem neuen Chat zuerst gelesen und bleibt kurz. Einzelheiten stehen in `docs/`.

**Spielidee:** Ein 3D-Aufbauspiel, in dem man den Eiffelturm baut. Man läuft mit einer eigenen Figur über die Baustelle und macht am Anfang alles von Hand: Erz und Kohle holen, Eisen herstellen, Träger zum Turm tragen und festnieten. Mit dem verdienten Geld kommen nach und nach Arbeiter, Maschinen und Förderbänder dazu. Ein Durchgang dauert 3 bis 5 Stunden. Gespielt wird am PC im Browser, später auf Steam.

## Stand

| | |
|---|---|
| **Aktuelle Version** | v0.1.0 vom 23.12.2026 |
| **Letzter Schritt** | Ordner angelegt, Kenney-Pakete einsortiert, Doku und Archiv begonnen. Es gibt noch keinen Spielcode. |
| **Nächster Schritt** | Die Herstellungskette vom Erz bis zum fertigen Träger besprechen, danach die erste spielbare Version planen (laufen, Eisen herstellen, erster Träger am Turm) |
| **Live-Link** | https://tobiasimhof.github.io/EIffelturm-Spiel/ (das Spiel erscheint dort mit der ersten spielbaren Version) |

## Offene Fragen

1. **Herstellungskette:** Welche Handgriffe gibt es, und in welcher Reihenfolge übernehmen Maschinen sie? Hämmern und Walzen sind möglich. Vorschlag in [`docs/SPIEL.md`](docs/SPIEL.md).
2. **Zahlenbalance:** Preise, Tempo und Reihenfolge der Freischaltungen
3. **Förderbänder:** Wie genau platziert man sie?
4. **Steuerung und Kamera** im Detail
5. **Name** des Spiels
6. **Vor Steam:** Soll der Code öffentlich auf GitHub bleiben?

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
