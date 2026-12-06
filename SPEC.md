# Spezifikation: Kooperatives Bergspiel "Immer weiter" (Arbeitstitel)

Kleines digitales Geschenk für den Bruder des Auftraggebers. Thema ist die Tour **Project Green 7**: im August 2025 haben eine Gruppe von Freunden die sieben höchsten Gipfel der sieben Alpenländer "by fair means" verbunden, also aus eigener Kraft mit Fahrrad und zu Fuß. Motto der Tour: "Immer weiter". Es soll ein einfaches Spiel zum Thema werden, **kein** Produkt auf kommerziellem Niveau. Die Entwicklung soll bewusst einfach bleiben.

Wichtig: Es gibt keine Insider-Geschichten der Tour im Spiel. Texte sind allgemein gehalten, humorvoll und beziehen sich nur auf öffentlich bekannte Eckdaten (Gipfel, Rad-Etappen dazwischen, Wetter, Hitze, Gipfelstau, Zelten usw.).

## 1. Rahmenbedingungen

- **Spielform:** kooperativ, **ein Handy für die ganze Gruppe** (3 bis 6 Personen, Spaß auch zu zweit). Keine Mehrgeräte-Synchronisation.
- **Dauer:** ein Durchlauf ca. 25 Minuten, maximal 30.
- **Plattform:** Smartphone-Browser, Hochformat, mobile-first (große Touch-Flächen, Safe-Area-Insets beachten, kein Zoomen/Scrollen im Spiel, `touch-action` passend setzen).
- **Technik:** eine einzige, in sich geschlossene `index.html` mit Vanilla HTML/CSS/JS. Keine Frameworks, kein Build-Schritt, keine externen Ressourcen (keine CDNs, keine Web-Fonts, keine Remote-Bilder). Muss offline laufen.
- **Kein Backend, keine Konten, kein Tracking.**
- **Zustand** liegt im Speicher. Optionales Speichern des Spielstands nur über `localStorage` in try/catch; das Spiel muss auch ohne funktionieren.
- **Sprache der UI:** Deutsch. Code, Bezeichner und Kommentare auf Englisch.
- **Hosting und Veröffentlichung sind noch offen** und nicht Teil dieser Aufgabe (kommt später, inkl. QR-Code-Karte). Deshalb: alles in einer Datei halten, damit sie überall gehostet werden kann.

## 2. Spielregeln

### Werte
Drei gemeinsame Werte für das ganze Team: **Energie, Proviant, Moral**. Jeweils 0 bis 9, Start bei 7, Obergrenze 9. Fällt **einer** auf 0 (zu jedem Zeitpunkt), ist die Tour sofort vorbei und das Spiel verloren. Effektgrößen sind überwiegend ±1 und ±3, selten ±5.

### Ablauf: 7 Kapitel
Pro Kapitel zwei Phasen.

**Phase 1: Radetappe.** Es werden **3 Ereigniskarten** zufällig aus dem Stapel gezogen (ohne Zurücklegen im selben Spiel). Bei jeder Karte wählt die Gruppe gemeinsam:
- **sichere Option:** fester Effekt, meist klein (z. B. Proviant −1).
- **riskante Option:** W6-Wurf. Pro Karte konfigurierbar, Standard: 4 bis 6 guter Ausgang (z. B. Energie +3), 1 bis 3 schlechter Ausgang (z. B. Energie −3).

**Phase 2: Gipfel.** Der Gipfelwurf mit einem W6 hängt von der Schwierigkeit des Bergs ab. Die Gruppe darf entweder **angreifen** (würfeln) oder **umkehren**.
- Erfolg, wenn `Wurf >= Schwelle`. Die Schwelle ist die Basisschwelle des Bergs minus Boni, aber mindestens 2 (eine 1 scheitert immer).
- **Boni (je −1 auf die Schwelle):**
  - Energie ist 7 oder höher.
  - **Daumen-Challenge** erfolgreich: alle halten gleichzeitig 3 Sekunden einen Knopf gedrückt (Multitouch, so viele Finger wie Spieler, maximal 5; Fallback-Knopf für Gruppen, bei denen das nicht klappt, ohne Bonus).
- **Misserfolg:** Energie −3, Moral −1. Der Gipfel zählt nicht.
- **Umkehren:** keine Kosten, aber der Gipfel zählt nicht.
- **Pro Gipfel nur ein Versuch pro Spiel.** Egal ob gewürfelt oder umgekehrt, der Gipfel ist danach erledigt.

### Gipfel (in Tour-Reihenfolge) und Basisschwellen
| # | Gipfel | Höhe | Land | Schwelle (W6 ≥) |
|---|--------|------|------|-----------------|
| 1 | Gran Paradiso | 4061 m | Italien | 3 |
| 2 | Mont Blanc | 4805 m | Frankreich | 5 |
| 3 | Dufourspitze | 4634 m | Schweiz | 5 |
| 4 | Vorder Grauspitz | 2599 m | Liechtenstein | 3 |
| 5 | Zugspitze | 2962 m | Deutschland | 3 |
| 6 | Großglockner | 3798 m | Österreich | 5 |
| 7 | Triglav | 2864 m | Slowenien | 3 |

Nach jedem Gipfelversuch eine kurze Infokarte (Name, Höhe, Land, ein Satz).

### Rollen und Joker
5 Rollen, jede mit **genau einem einmaligen Joker pro Spiel**:
- **Koch:** Proviant +3
- **Moralbooster:** Moral +3
- **Seilführer:** einen Gipfelwurf wiederholen
- **Mechaniker:** eine riskante Karte wie eine sichere behandeln (genaue Umsetzung beim Balancing festlegen; Vorschlag: guter Ausgang ohne Wurf)
- **Navigator:** eine gezogene Ereigniskarte gegen eine neue tauschen

Zuweisung beim Spielstart: bei bis zu 5 Spielern bekommt jeder eine eigene Rolle, bei 6 teilen sich zwei eine Rolle. Bei weniger als 5 Spielern bleiben Rollen unbesetzt (also weniger Joker).

### Ende und Titel
- **Verloren:** ein Wert fällt auf 0.
- **Geschafft:** alle 7 Kapitel überstanden. Titel nach Zahl der erreichten Gipfel:
  - 7: Vollsieg
  - 5 bis 6: Gipfelstürmer
  - 3 bis 4: Wanderlust
  - 1 bis 2: Hüttenhocker
- Auch bei Niederlage kurze Auswertung (wie weit gekommen, wie viele Gipfel).

## 3. Screens und Navigation

1. **Hauptmenü:** Neues Spiel, **So wird gespielt** (Tutorial), Über das Spiel (Platz für eine persönliche Widmung, Platzhaltertext vorsehen).
2. **Setup:** Spielerzahl wählen, Rollen vergeben.
3. **Spielschleife:** Kapitelübersicht (Fortschritt über 7 Gipfel), Ereigniskarte, Gipfelentscheidung, Würfelanimation, Ergebnis.
4. **Endscreen:** Titel, Statistik, Neustart, zurück zum Menü.
5. **Tutorial:** 5 wischbare Seiten, in ca. 1 Minute verständlich, jederzeit aus dem Hauptmenü und per **?-Knopf** im Spiel aufrufbar, ohne den Spielstand zu verlieren:
   1. Ziel: so viele der 7 Gipfel wie möglich
   2. Die 3 Werte und was bei 0 passiert
   3. Ereigniskarten: sicher oder riskant
   4. Gipfel: würfeln oder umkehren, nur ein Versuch
   5. Joker: einmal pro Spiel

## 4. Inhalte, die geschrieben werden müssen

- **Mindestens 30 Ereigniskarten** (3 pro Kapitel aus einem größeren Stapel für Zufall). Je Karte: Titel, 1 bis 2 Sätze Text, sichere Option, riskante Option mit guten und schlechten Ausgang. Themen: Passstraßen, Gegenwind, Hitze, Platten und Pannen, Campingplätze, Essen, Wetterumschwung, Begegnungen, Müdigkeit, gute Laune. Ton: kurz, locker, humorvoll. Ausgewogen verteilt, welcher Wert betroffen ist.
- 7 Gipfel-Infokarten.
- Texte für Rollen und Joker, die 4 Titel, Tutorial-Seiten, Widmungsplatzhalter.

## 5. Code-Struktur (Vorschlag)

- Daten (`CONFIG`, `GIPFEL`, `KARTEN`, `ROLLEN`, `TITEL`) als Objekte oben in der Datei, damit Inhalte und Balancing-Zahlen ohne Logikänderung anpassbar sind.
- Einfache Zustandsmaschine (Screens) mit einer `render()`-Funktion pro Screen.
- Alle Balancing-Zahlen zentral in `CONFIG` (Startwerte, Kartenzahl pro Kapitel, Schwellen, Effektgrößen, Daumen-Dauer).
- Eine `simulate(n)`-Funktion für Monte-Carlo-Tests der Balance (z. B. Gewinnrate bei sinnvollem Spiel, durchschnittliche Gipfelzahl, Rundenlänge in Karten). Zielrichtung: aufmerksame Gruppe gewinnt in etwa der Hälfte der Fälle, Gewinn ist nicht sicher und nicht aussichtslos.
- Gestaltung: Bergthema, Grün/Weiß, gut lesbare Schrift, Würfelanimation, große Knöpfe; Hell/Dunkel nach Systemeinstellung ist optional.

## 6. Meilensteine

1. **Prototyp:** Menü, Setup, ein bis zwei Kapitel, Würfel- und Kartenlogik mit Platzhaltertexten.
2. **Alle 7 Kapitel** mit vollständiger Spiellogik, Jokern, Endauswertung und Tutorial.
3. **Inhalte** (30+ Karten, Infokarten, Texte) einbauen.
4. **Design und Feinschliff** (Layout, Animationen, optional Töne, optional Fotos als Hintergründe).
5. **Balancing** per Simulation und Testrunden, Ziel ca. 25 Minuten pro Durchlauf.

Nicht Teil dieser Spezifikation: Hosting, QR-Code und Geschenkkarte, die später separat geplant werden.

## 7. Offene Punkte

- Genaue Wirkung des Mechaniker-Jokers (siehe oben).
- Widmungstext.
- Optionale Fotos von der Tour (nur wenn der Auftraggeber sie liefert).
- Endgültiger Spieltitel (Arbeitstitel "Immer weiter").
