# Eiffelturm-Spiel

> Arbeitstitel. Diese Datei wird in jedem neuen Chat zuerst gelesen und bleibt kurz. Einzelheiten stehen in `docs/`.

**Spielidee:** Ein 3D-Aufbauspiel, in dem man den Eiffelturm baut. Man läuft mit einer eigenen Figur über die Baustelle und macht am Anfang alles von Hand: Erz und Kohle holen, Eisen schmelzen, gießen, abkühlen lassen, walzen und zum Turm tragen. Mit dem verdienten Geld kommen nach und nach Maschinen, Arbeiter und Förderbänder dazu. Gespielt wird am PC im Browser, später auf Steam.

## Stand

| | |
|---|---|
| **Aktuelle Version** | v0.49.0 vom 27.12.2026 |
| **Letzter Schritt** | v0.49.0: Blick über Paris. Ringsum Häuser bis zum Horizont, Trocadéro-Palast, Sacré-Cœur als Baustelle, Freiheitsstatue und Marsfeld. Davor v0.48.0: die Spitze, der ganze Turm steht. |
| **Nächster Schritt** | **Das Ende** mit Kabinenfahrt und Abspann (v0.50.0). Vorher eine Fragerunde mit Tobias, sobald er oben war. Danach Fernrohre und Easter Eggs. Der Ausblick steht oben in [`docs/archiv/VERSIONEN.md`](docs/archiv/VERSIONEN.md). |
| **Fest eingeplant** | Vor v1.0.0 ein eigener Grafik-Block für den PC, siehe „Aussehen“ in [`docs/SPIEL.md`](docs/SPIEL.md) |
| **Live-Link** | https://tobiasimhof.github.io/EIffelturm-Spiel/ |

**Steuerung:** WASD laufen, Leertaste springen, Maus umsehen. E oder Mausklick benutzt, was man anschaut, gedrückt halten beim Walzen und mit dem Upgrade „Im Akkord“ auch beim Einsetzen am Turm. Q umstellen (alles, auch Ofen, Walzwerk und Stände), R drehen, F einrasten oder frei bauen, X ins Lager legen oder loslassen, V verkaufen, 1 bis 4 im Aufzug, B Förderband oder Gießrinne legen (B wechselt, ein Klick auf ein liegendes Band zweigt ab), Esc fertig mit Bauen, sonst Menü und Pause. Mit dem Stift am Tablet: ziehen zum Umsehen, eine Station antippen statt E, die Knöpfe unten im Bild gehen auch.

## Offene Fragen

1. **Am Turm:** Findet man die Stellen zum Einsetzen leicht? Wie fühlen sich Springen, Stürzen und die Treppe an?
2. **Esc am Tablet:** Beendet es auch das Vollbild? (Dann hilft Enter oder „Fertig“.)
3. **Erste Etage und weiter hinauf (v0.32.0, v0.33.0):** Findet man sich mit vier Baustellen zugleich zurecht? Sind die Wege oben in Ordnung? Bleibt es am Tablet flüssig?
4. **Weitere Öfen (v0.26.0) und Bandbrücken (v0.31.0):** Mit zwei Öfen klappt es gut. Lassen sich auch drei und vier gut anschließen? Lohnt sich jeder neue Ofen spürbar? Bleibt es am Tablet flüssig, wenn alles steht? Kommt die Brücke jetzt gleich beim ersten Versuch?
5. **Aufzug und Wasserrad (v0.35.0, v0.36.0):** Aufzug und Hebebühne passen. Noch offen: Ist klar, welche Bänder man oben ziehen muss? Reicht der Platz auf der Bühne? Kommen genug Träger bei den Arbeitern an? Läuft es am Tablet flüssig?
6. **Kran:** Sind 4, dann 8 und über der Etage 16 Kräne genug?
7. **Arbeiter und Streik:** Stimmen Tempo und Ausbildungszeit? Kommt der Streik zu oft oder zu selten?
8. **Leuchten (v0.38.0):** Läuft es am Tablet noch flüssig? Gefällt die Stärke?
9. **Hebebühne (v0.39.0, v0.42.0):** Die Monteure passen, die Leitern findet man gut. Geht der Abschnitt schnell genug?
10. **Zeitungsanzeigen (v0.40.0):** Lohnen sich 1.500 und 4.000 Geld? Kommen jetzt genug gute Leute?
11. **Poliermaschine und Glück (v0.41.0, v0.45.0):** Stahl und Gold am Turm gefallen. Noch offen: Lohnen sich 1.000 Geld und die sechs Stufen? Funkelt und klingelt es oft genug, oder zu oft?
12. **Schaft (v0.47.0):** Geht es schnell genug voran, oder fehlt Nachschub? Rutscht man noch an Leitern vorbei? Sieht man gut, wo das nächste Stück hinkommt? Läuft es am Tablet flüssig?
13. **Spitze (v0.48.0):** Ist die Treppe ohne Zaun spannend oder nervt sie? Reichen die Träger im Trog, oder wartet man zu lange? Stört es, dass die Monteure dort nicht mehr helfen?
14. **Paris (v0.49.0):** Gefällt der Blick, auch von ganz oben? Fehlt ein Bauwerk? Ist die Freiheitsstatue zu groß? Läuft es am Tablet flüssig?
15. **Training (v0.43.0):** Ist die Hantel am Ende gut zu treffen, auch mit dem Stift? Passt die Dauer bis Stärke 16?
16. **Name** des Spiels
17. **Vor Steam:** Soll der Code öffentlich auf GitHub bleiben?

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
