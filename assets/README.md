# Assets: was wirklich im Spiel ist

Das Spiel lädt nur aus diesem Ordner. Modelle und Sounds werden bei Bedarf aus `lager/` hierher kopiert, je Paket in einen eigenen Unterordner mit `License.txt` und, falls vorhanden, `Textures/`.

- `modelle/`: 3D-Modelle
- `klang/`: Geräusche und Musik
- `schriften/`: Schriften

| Datei | Paket | Wofür | Verändert? |
|---|---|---|---|
| `modelle/mini-characters/character-worker.glb` | Mini Characters | Spielfigur | nein |
| `modelle/mini-characters/character-male-b.glb` | Mini Characters | Händler für Werkzeuge und Maschinen | nein |
| `modelle/mini-characters/character-female-d.glb` | Mini Characters | Händlerin für Upgrades | nein |
| `modelle/mini-characters/character-male-d.glb` | Mini Characters | Händler für Arbeiter | nein |
| `modelle/mini-characters/character-male-c.glb` | Mini Characters | Polizist am Löschwagen | nein |
| `modelle/nature-kit/tree_*.glb`, `plant_bushLarge.glb`, `grass_large.glb` | Nature Kit | Bäume, Büsche, Gras | Farben im Spiel angepasst |
| `modelle/nature-kit/fence_planks.glb`, `log_stack.glb` | Nature Kit | Zaun, Holzstapel | Farben im Spiel angepasst |
| `klang/impact-sounds/footstep_grass_*.ogg` | Impact Sounds | Schritte auf Sand | nein, im Spiel gekürzt |
| `klang/impact-sounds/footstep_wood_*.ogg` | Impact Sounds | Schritte auf Treppe und Stegen | nein, im Spiel gekürzt |
| `klang/impact-sounds/impactMining_*.ogg` | Impact Sounds | Erz und Kohle aufnehmen | nein |
| `klang/impact-sounds/impactSoft_heavy_*.ogg` | Impact Sounds | einwerfen, gießen, schmelzen | nein |
| `klang/impact-sounds/impactMetal_heavy_*.ogg` | Impact Sounds | Träger kommt oben an | nein |
| `klang/impact-sounds/impactPlate_medium_*.ogg` | Impact Sounds | walzen, Eisen aufnehmen, fertig abgekühlt | nein |
| `klang/impact-sounds/impactBell_heavy_000.ogg` | Impact Sounds | Pfeiler fertig | nein |
| `klang/interface-sounds/confirmation_001.ogg`, `click_001.ogg` | Interface Sounds | Geld, Knöpfe | nein |
| `klang/interface-sounds/open_001.ogg`, `close_001.ogg`, `confirmation_002.ogg`, `error_004.ogg` | Interface Sounds | Fenster der Händler auf und zu, gekauft, geht nicht | nein |
| `klang/interface-sounds/drop_001.ogg` | Interface Sounds | Form oder Maschine hingestellt | nein |
| `schriften/zilla-slab/*.woff2` | Zilla Slab (Mozilla, OFL 1.1) | Überschriften, Knöpfe, Schilder der Händler | nein |

Holz, Ziegel, Rost und Sand sind keine Bilddateien. Die Grafikkarte berechnet sie, siehe `src/welt3d/stoffe.js`. Das Ofenfeuer ist kein Sound von Kenney, sondern wird im Spiel aus Rauschen erzeugt.
