# Build a French Tower: Architektur und Technik

Stand: v1.0.2, Dezember 2026. Alle Zahlen sind im Code nachgezählt.

---

## 1. Kurzfassung unter Programmierern

> **A:** Was habt ihr da gebaut?
>
> **B:** Ein Incremental-Game in Ich-Perspektive mit Fabrik-Teil, komplett im Browser. Du schmilzt Eisen, walzt Träger und setzt einen Turm aus gut 18.000 Teilen zusammen. Später machen das Förderbänder, Kräne und Arbeiter.
>
> **A:** Unity-Export?
>
> **B:** Nein, reines JavaScript mit three.js, keine Engine. Es gibt auch keinen Build-Schritt: Der Browser lädt 110 ES-Module direkt, eine Import-Map hängt an jede Datei die Versionsnummer, damit nach einem Update nichts Altes aus dem Cache kommt. three.js ist die einzige Abhängigkeit und liegt fest im Repo.
>
> **A:** Und das wird kein Chaos?
>
> **B:** Die Simulation ist strikt vom Rendering getrennt. Der ganze Spielstand ist ein einfaches Objekt, die Regeln sind Funktionen darauf. Sie importieren weder three.js noch das DOM und laufen in Node. Nach außen melden sie Ereignisse, und daraus machen die 3D-Welt Funken und der Sound einen Hammerschlag.
>
> **A:** Also gut testbar.
>
> **B:** Genau. 311 Tests laufen ohne Browser. Ein Bot spielt nur über die Regeln und misst, wann er sich was leisten kann, damit haben wir das Balancing gemacht. Dazu kommen Playwright-Skripte, die das echte Spiel im Browser bedienen und Screenshots machen.
>
> **A:** 18.000 Teile, wie bleibt das flüssig?
>
> **B:** Instancing: Gleiche Teile gehen gesammelt an die Grafikkarte. Weiter weg nehmen wir einfachere Modelle. Es gibt zwei Schattenkarten, eine feine um die Figur und eine weite, die nur neu gezeichnet wird, wenn etwas dazukommt. Und wenn es trotzdem ruckelt, senkt das Spiel seine Auflösung selbst.
>
> **A:** Sieht das dann noch nach etwas aus?
>
> **B:** Holz, Ziegel, Eisen und Stein rechnet die Grafikkarte per Shader, ohne eine einzige Bilddatei dafür. Dazu weiche Schatten, Bloom, Lichtstrahlen im Dunst und eine echte Spiegelung im Fluss. Fast alle Modelle entstehen im Code, geladen werden nur zwei.
>
> **A:** Speichern?
>
> **B:** Im Browser, dazu Export als Datei. Das Format ist bei Fassung 32, ältere Spielstände ziehen beim Laden um. Jeder Wert wird geprüft, ein kaputter Stand soll das Spiel nicht abstürzen lassen.
>
> **A:** Wo knirscht es?
>
> **B:** `main.js` ist zu groß, einige Regel-Module importieren sich im Kreis, und es gibt nur eine Figur im Zustand. Multiplayer wäre deshalb ein echter Umbau.

### In Zahlen

| | |
|---|---|
| Programm | rund 17.500 Zeilen in 110 Dateien |
| davon 3D-Darstellung | 7.700 Zeilen |
| davon Regeln | 5.000 Zeilen |
| Tests | rund 11.300 Zeilen, 311 Regel-Tests |
| Texte in zwei Sprachen | 1.161 |
| Größe für itch.io | rund 12 MB gepackt, das meiste davon Musik und Töne |

---

## 2. Unsere Ordner

```text
EIffelturm-Spiel/
├── index.html            Startseite, Menüs, Liste aller Programmdateien
├── src/                  das Programm
│   ├── main.js           verbindet alles, startet die Bildschleife
│   ├── daten/       14   Preise, Zeiten, Bauplan des Turms, Texte
│   ├── regeln/      34   was im Spiel passiert, ohne 3D
│   ├── welt3d/      45   alles Sichtbare in 3D
│   ├── oberflaeche/ 13   Anzeigen, Menüs, Ton, Speichern im Browser
│   └── steuerung/    2   Tastatur, Maus, Stift, Kamera
├── assets/               Modelle, Töne, Musik und Schrift im Spiel
├── lager/                Vorrat, wird nie geladen
├── vendor/               three.js, fest eingecheckt
├── tests/                Regel-Tests, Bot, Browser-Tests
├── werkzeuge/            Versionsnummer setzen, ZIP-Datei packen
├── docs/                 Konzept, Archiv, itch.io
└── vorlage/              Grundgerüst für das nächste Spiel
```

Die Zahl hinter dem Ordner ist die Anzahl der Programmdateien.

**Der wichtigste Gedanke:** Ein Aufzug besteht aus drei Dateien mit demselben Namen. `daten/aufzug.js` sagt, wie hoch er ist. `regeln/aufzug.js` sagt, wann er fährt. `welt3d/aufzug.js` sagt, wie er aussieht. Soll er anders aussehen, können die Regeln dabei nicht kaputtgehen.

---

## 3. Wer wen benutzen darf

```mermaid
flowchart TD
  main[main.js] --> welt[welt3d]
  main --> ober[oberflaeche]
  main --> steuer[steuerung]
  main --> regeln
  welt --> regeln
  ober --> regeln
  steuer --> regeln
  regeln --> daten
```

Pfeile zeigen nur nach unten. (Alle Schichten dürfen auch `daten` direkt lesen, das ist hier weggelassen.)

Nachgezählt: Von den 265 Verbindungen, die aus `regeln/` herausgehen, führt **keine** nach oben. Das liegt nicht an Disziplin, sondern an einem Test, der sonst fehlschlägt. **Eine Regel, die ein Test prüft, hält. Eine Regel, die nur in einem Dokument steht, hält eine Weile.**

---

## 4. Was bei einem Klick passiert

Beispiel: Du setzt einen Träger ein.

1. **`steuerung/eingabe.js`** meldet: „Taste gedrückt.“ Mehr weiß sie nicht.
2. **`main.js`** fragt die Regeln, worauf die Figur gerade schaut.
3. **`regeln/`** prüft, ob das geht, nimmt den Träger aus der Hand, setzt ihn an den Turm und gibt Geld. Es notiert ein Ereignis.
4. **`welt3d/turm.js`** sieht den neuen Stand und lässt den Träger an seinen Platz fliegen.
5. **`main.js`** liest das Ereignis und spielt den Hammerschlag.
6. **`oberflaeche/`** zeigt „+1“.

In einem Test fallen 1, 2, 4, 5 und 6 weg. Übrig bleibt die Regel, und die lässt sich in Millisekunden prüfen.

---

## 5. Was gehalten hat und was nicht

### Gehalten

- **Trennung von Regeln und Darstellung.** Die Grafik wurde mehrfach überarbeitet, ohne dass die Regeln neu geschrieben werden mussten.
- **Zahlen getrennt vom Code.** Preise und Zeiten ändern sich an einer Stelle.
- **Kleine Dateien.** Die mittlere Datei hat 113 Zeilen. Man liest für eine Änderung wenig.
- **Tests für Dinge außerhalb des Spiels.** Fehlende Übersetzung, ungenutzte Datei, vergessene Lizenz: Alles fällt sofort auf.

### Geknirscht

| Schwachstelle | Woran man es sieht | Folge |
|---|---|---|
| **`main.js` macht zu viel** | 700 Zeilen, über 50 Ereignisse in langen Wenn-dann-Ketten | fast jede neue Funktion ändert dieselbe Datei |
| **Kreise in den Regeln** | 14 Dateien brauchen sich gegenseitig, zum Beispiel `bauen`, `transport` und `aufzug` | man versteht keine davon allein |
| **Flache Ordner** | 45 Dateien nebeneinander in `welt3d/` | schwerer zu überblicken |
| **Eine Figur im Zustand** | `s.figur` und `s.hand` kommen über 260-mal vor | kein Mehrspieler ohne großen Umbau |
| **Zeit hängt am Bildschirm** | die Regeln rechnen mit der Dauer des letzten Bildes | auf zwei Geräten kommt nicht genau dasselbe heraus |
| **Echter Zufall in den Regeln** | `Math.random()` an fünf Stellen | Fehler lassen sich nicht genau wiederholen |
| **Sehr breite Zeilen** | rund 760 Zeilen mit über 200 Zeichen | mühsam zu lesen und zu vergleichen |
| **Tests nur von Hand** | keine automatische Prüfung auf GitHub | verlässt sich darauf, dass jemand daran denkt |

Nichts davon ist im fertigen Spiel schlimm. Für ein größeres Spiel würde es teuer.

---

## 6. Die bessere Architektur

```text
neues-spiel/
├── src/
│   ├── main.js              nur verbinden, höchstens 400 Zeilen
│   ├── kern/                NEU  kennt das Spiel nicht, wandert ins nächste mit
│   │   ├── eingabe.js  klang.js  ablage.js
│   │   ├── takt.js          NEU  fester Takt
│   │   └── zufall.js        NEU  wiederholbarer Zufall
│   ├── texte/               NEU  zweisprachig ab dem ersten Tag
│   ├── daten/
│   ├── regeln/
│   │   ├── fabrik/          NEU  Unterordner nach Themen, sobald es viele werden
│   │   └── leute/
│   ├── welt3d/
│   │   ├── fabrik/          gleiche Namen wie in regeln/
│   │   └── leute/
│   └── oberflaeche/
├── tests/
│   └── aufbau.test.js       NEU  prüft Schichten, Kreise und Dateigröße
├── .github/workflows/       NEU  GitHub testet jeden Stand von allein
└── docs/
    ├── startfragen.md       NEU  vor dem Programmieren
    ├── bauplan.md           NEU  eine Seite über den Code
    └── spiel/               NEU  eine kurze Datei je Thema
```

### Was wir ergänzen würden, nach Nutzen sortiert

| | Ergänzung | Was es bringt | In der Vorlage? |
|---|---|---|---|
| 1 | **Der Bauplan als Test:** keine Kreise, keine falschen Verbindungen, keine Riesendateien | Unordnung fällt am selben Tag auf, nicht nach 50 Versionen | ja |
| 2 | **Befehle statt direkter Änderungen:** Alles läuft über `befehl(s, wer, …)` | Klick, Test und Mitspieler benutzen denselben geprüften Weg | ja |
| 3 | **Spieler als Liste** | kostet am Anfang fast nichts, spart später den Umbau | ja |
| 4 | **Eigener Ordner `kern/`** | Man weiß genau, was man mitnehmen kann | ja |
| 5 | **Fester Takt und wiederholbarer Zufall** | gleicher Anfang, gleiches Ergebnis. Fehler lassen sich nachstellen | ja |
| 6 | **Ereignis-Tabelle statt Wenn-dann-Kette** | Neues Ereignis = eine neue Zeile | ja |
| 7 | **Automatische Tests auf GitHub** | Kein kaputter Stand rutscht durch | ja, aber noch nicht erprobt |
| 8 | **Themen-Unterordner** | Wer am Kran arbeitet, liest nur den Kran | als Regel beschrieben |
| 9 | **Typprüfung** (TypeScript prüft die JavaScript-Dateien nur, umgewandelt wird nichts) | findet Tippfehler und vergessene Werte vor dem Start | nein, lohnt sich erst bei einem größeren Spiel |

**Nicht übertreiben:** Architektur soll Änderungen billig machen. Für einen Prototyp, der vielleicht nach zwei Tagen im Papierkorb landet, reichen die Punkte 1 bis 4.

---

## 7. Architektur oder viele Agenten?

Dein Eindruck passt zu dem, was wir hier erlebt haben: Erst kommt die Architektur.

**Warum sie Fehler vermeidet:** Eine KI macht vor allem dann Fehler, wenn sie zu viel auf einmal im Blick haben muss oder etwas Wichtiges nicht sieht. Klare Grenzen helfen gegen beides. Wer den Klang ändert, muss den Turm nicht kennen.

**Warum viele Agenten das nicht ersetzen:** Ohne Grenzen ändern mehrere Agenten dieselben Dateien und treffen Entscheidungen, die nicht zusammenpassen. Bei uns wären sie sich ständig in `main.js` begegnet. Mehr Agenten machen eine unklare Aufgabe nicht klarer, nur schneller unübersichtlich.

**Wann mehrere Agenten helfen:** wenn die Teile wirklich getrennt sind, zum Beispiel drei unabhängige Dinge suchen oder fremden Code gegenprüfen. Gute Architektur ist also die Voraussetzung dafür, nicht das Gegenteil davon.

**Reihenfolge:** klare Frage → kleiner Prototyp → Bauplan mit Tests → kleine Schritte → erst dann, wo es passt, parallel arbeiten.

Das ist eine Einschätzung aus diesem Projekt, keine Messung: Mit vielen Agenten haben wir es nicht verglichen.

---

## 8. Wörterbuch

| Wort | Bedeutung |
|---|---|
| **Architektur** | wie ein Programm aufgeteilt ist und welche Teile sich kennen |
| **Modul** | eine Programmdatei, die anderen etwas anbietet |
| **Import** | „Ich benutze etwas aus dieser anderen Datei“ |
| **Zirkulärer Import** | zwei oder mehr Dateien brauchen sich gegenseitig, ein Kreis |
| **Engine** | fertiger Baukasten für Spiele, zum Beispiel Unity oder Godot |
| **three.js** | Bibliothek, die 3D im Browser zeichnet. Kleiner als eine Engine |
| **Build-Schritt** | Umwandeln des Codes, bevor er läuft. Haben wir nicht |
| **Import-Map** | Liste in `index.html`, welche Datei unter welcher Adresse liegt |
| **Cache** | Zwischenspeicher des Browsers, hält manchmal alte Dateien fest |
| **DOM** | die Bestandteile einer Webseite, zum Beispiel Knöpfe und Texte |
| **Zustand (State)** | alles, was im Spiel gerade gilt: Geld, Träger, wo man steht |
| **Rendering** | das Zeichnen des Bildes |
| **Instancing** | tausend gleiche Dinge mit einem einzigen Auftrag zeichnen |
| **Shader** | kleines Programm auf der Grafikkarte, rechnet zum Beispiel Holzmaserung |
| **Bloom** | heller Schein um Glühendes |
| **Migration** | alter Spielstand wird auf den neuen Aufbau umgestellt |
| **Node** | führt JavaScript ohne Browser aus, bei uns für Tests |
| **Playwright** | steuert einen echten Browser fern, bei uns für Tests und Screenshots |
| **CI** | der Server testet jeden neuen Stand von allein |
| **Refactoring** | Code umbauen, ohne dass sich das Spiel ändert |

## Zum Nachlesen im Repo

Fünf kurze Stellen, an denen man die Ideen gut sieht, auch ohne programmieren zu können:

1. `src/daten/werte.js`: So sehen Zahlen getrennt vom Code aus.
2. `src/daten/`, `src/regeln/` und `src/welt3d/`, jeweils `aufzug.js`: ein Thema in drei Schichten.
3. `tests/aufbau.test.js`: Der Test, der die Trennung bewacht.
4. `vorlage/src/regeln/spiel.js`: dieselbe Idee auf knapp 70 Zeilen, verbessert.
5. `vorlage/docs/bauplan.md`: die neue Architektur auf einer Seite.
