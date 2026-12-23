# Eiffelturm-Spiel

> Arbeitstitel. Diese Datei wird in jedem neuen Chat zuerst gelesen und bleibt kurz. Einzelheiten stehen in `docs/`.

**Spielidee:** Ein 3D-Aufbauspiel, in dem man den Eiffelturm baut. Man läuft mit einer eigenen Figur über die Baustelle und macht am Anfang alles von Hand: Erz und Kohle holen, Eisen schmelzen, gießen, abkühlen lassen, walzen und zum Turm tragen. Mit dem verdienten Geld kommen nach und nach Maschinen, Arbeiter und Förderbänder dazu. Gespielt wird am PC im Browser, später auf Steam.

## Stand

| | |
|---|---|
| **Aktuelle Version** | v0.3.1 vom 23.12.2026 (nur Doku, im Spiel steht weiter Version 0.3.0) |
| **Letzter Schritt** | v0.3.0 ist gespielt: läuft am Tablet sehr flüssig, Händler und Umstellen gefallen. Die ersten Käufe sind aber unklar und bringen zu wenig. Der Plan für v0.4.0 ist geschrieben. |
| **Nächster Schritt** | v0.4.0: verständliche Käufe, die sich sofort lohnen, dazu Förderbänder und Greifarme. Der Plan steht oben in [`docs/archiv/VERSIONEN.md`](docs/archiv/VERSIONEN.md) und wartet auf Tobias' OK. |
| **Live-Link** | https://tobiasimhof.github.io/EIffelturm-Spiel/ |

**Steuerung:** WASD laufen, Maus umsehen, Mausrad Abstand. E oder Mausklick für jeden Handgriff, gedrückt halten nur beim Herauslassen und Walzen. Q umstellen, R drehen, Esc Menü und Pause. Mit dem Stift am Tablet: ziehen zum Umsehen, antippen statt E, die Knöpfe unten im Bild gehen auch.

## Offene Fragen

1. **Förderbänder:** Zieht man eine Linie von Anfang bis Ende, oder setzt man jedes Stück einzeln? Vorschlag im Plan für v0.4.0: eine Linie.
2. **Trainingspark:** Wie teilen sich die XP auf? Klären wir beim Spielen.
3. **Turm:** Im Moment zieht ein Seilzug jeden Träger hoch. Reicht das, oder kommen Kran, Aufzug und Treppe dazu? Wie wird das Abgeben automatisiert?
4. **Name** des Spiels
5. **Vor Steam:** Soll der Code öffentlich auf GitHub bleiben?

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
| [`src/regeln/`](src/regeln/) | Spielregeln: Herstellung, Kaufen, Hinstellen, Speichern |
| [`src/welt3d/`](src/welt3d/) | Alles Sichtbare in 3D: Figur, Baustelle, Turm, Licht |
| [`src/oberflaeche/`](src/oberflaeche/) | Anzeigen, Menüs, Fenster zum Kaufen |
| [`src/steuerung/`](src/steuerung/) | Maus, Tastatur, Kamera |
| [`assets/`](assets/) | Modelle und Sounds, die wirklich im Spiel sind |
| [`lager/`](lager/) | Vorrat: alle Kenney-Modelle und -Sounds, dazu die Original-ZIPs |
| [`tests/`](tests/) | Automatische Prüfungen |
| [`vendor/`](vendor/) | three.js 0.188.0, unverändert (MIT-Lizenz) |
| [`werkzeuge/`](werkzeuge/) | Hilfsprogramm für die Versionsnummer |

Modelle und Sounds stammen von [Kenney](https://www.kenney.nl) (CC0).
