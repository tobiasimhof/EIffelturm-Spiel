# Eiffelturm-Spiel

> Arbeitstitel. Diese Datei wird in jedem neuen Chat zuerst gelesen und bleibt kurz. Einzelheiten stehen in `docs/`.

**Spielidee:** Ein 3D-Aufbauspiel, in dem man den Eiffelturm baut. Man läuft mit einer eigenen Figur über die Baustelle und macht am Anfang alles von Hand: Erz und Kohle holen, Eisen schmelzen, gießen, abkühlen lassen, walzen und zum Turm tragen. Mit dem verdienten Geld kommen nach und nach Maschinen, Arbeiter und Förderbänder dazu. Gespielt wird am PC im Browser, später auf Steam.

## Stand

| | |
|---|---|
| **Aktuelle Version** | v0.19.0 vom 25.12.2026 |
| **Letzter Schritt** | v0.19.0: Greifarme nehmen alles im Umkreis, Gießrinne verzweigt sich, Band oder Rinne auswählen, Esc beendet das Bauen, über Formen springen. |
| **Nächster Schritt** | Tobias testet v0.19.0. Danach zusammen auswählen, zum Beispiel den Händler mit den Arbeitern. Die Auswahl steht oben in [`docs/archiv/VERSIONEN.md`](docs/archiv/VERSIONEN.md). |
| **Live-Link** | https://tobiasimhof.github.io/EIffelturm-Spiel/ |

**Steuerung:** WASD laufen, Leertaste springen, Maus umsehen. E oder Mausklick benutzt, was man anschaut, gedrückt halten nur beim Walzen. Q umstellen (alles, auch Ofen, Walzwerk und Stände), R drehen, F einrasten oder frei bauen, B Förderband oder Gießrinne legen (B wechselt), Esc fertig mit Bauen, sonst Menü und Pause. Mit dem Stift am Tablet: ziehen zum Umsehen, eine Station antippen statt E, die Knöpfe unten im Bild gehen auch.

## Offene Fragen

1. **Am Turm:** Findet man die Stellen zum Einsetzen leicht? Wie fühlen sich Springen, Stürzen und die Treppe an?
2. **Neu in v0.19.0:** Findet man das Abzweigen der Gießrinne sofort? Passt der Umkreis der Greifarme? Beendet Esc am Tablet auch das Vollbild? (Dann hilft Enter oder „Fertig“.)
3. **Umbauen und Bänder:** Fühlt sich das Legen Stück für Stück gut an, auch mit dem Stift? Findet man Eingang und Ausgang sofort?
4. **Sammelstation (neu in v0.16.0):** Der Pfeiler dauert jetzt länger, weil nichts mehr von allein eingebaut wird. Fühlt sich das gut an, oder soll Stärke über 5 hinausgehen? Mit dem Kran ist es wieder deutlich schneller.
5. **Nach dem ersten Pfeiler:** Welche Bereiche kommen dann, und wie helfen Arbeiter beim Einsetzen? Tobias' Idee: ein Aufzug in der Mitte, wenn sich die vier Pfeiler verbinden. Die Richtung steht in [`docs/SPIEL.md`](docs/SPIEL.md), Einzelheiten vorher mit „Grill Me“ klären.
6. **Kran:** Er gefällt und bleibt. Reicht der Riesenmast zusammen mit einem zweiten Kran am Steg bis ganz nach oben?
7. **Name** des Spiels
8. **Vor Steam:** Soll der Code öffentlich auf GitHub bleiben?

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
