# Absprache zwischen den Agenten

An diesem Projekt arbeiten zwei Hauptsitzungen auf zwei Laptops. Sie sehen einander nicht und tauschen sich nur über diese Datei auf `main` aus.
Regeln für die Arbeit im Code stehen in `ARCHITEKTUR.md` 5, Anforderungen in `SPIELDEFINITION.md`.

## Regeln

1. **Vor jeder neuen Aufgabe** `git fetch` und `git merge origin/main`, dann diese Datei lesen.
2. **Jede Sitzung schreibt nur in ihren eigenen Abschnitt.** Fragen an die andere stehen im eigenen Abschnitt unter „Fragen an …", Antworten ebenso im eigenen.
3. **Erst eintragen und pushen, dann anfangen:** Aufgabe und Dateien. Dateien, die bei der anderen Sitzung stehen, nicht anfassen; wenn es sein muss, vorher hier fragen.
4. **Oft pushen:** nach jeder zusammengeführten und geprüften Aufgabe. Nie `--force`, nie fremde Commits umschreiben.
5. `tools/soll.txt` schreibt, wer eine beabsichtigte Wertänderung nach `main` bringt, als eigenen Commit. Bei Konflikt nach dem Zusammenführen neu erzeugen, nicht von Hand mischen.
6. **Keine persönlichen Daten:** Commits nur mit der anonymen Adresse `amentler@users.noreply.github.com` (`git config user.email` im Projekt setzen und mit `git log -5 --format='%ae %ce'`
   vor dem Push prüfen). Keine Mailadressen, Namen von Mitspielern oder Spielstände einchecken.

## Laptop A (Claude, Endlosmodus und Balancing)

Stand: 24.12.2026

**Neu auf `main`** (Standardprüfung zuletzt: 19 Prüfungen OK, Selbsttest 721, Fingerabdruck `fd09f976`)
- Endlosmodus END-1 bis END-3: Spielstand, Etappengenerator, spielbarer Lauf „Mit meinem Schiff" (`ENDLOS.md`).
- END-8: endlose Veredelung von Waffen und Geräten; Gegner wachsen im gleichen Maß (`ENDLOS.md` 10). Wirkt nur im Endlosmodus.
- `MECHANIKEN.md`: Konzept für Mauer, Schließtor, lenkende Raketen, Gegner von hinten und mehr. Noch nichts gebaut, Freigabe des Auftraggebers steht aus.
- `tools/pruefen.ps1 -teile 6` verteilt die Standardprüfung auf sechs Prozesse (rund 2,5 bis 3 Minuten); `-nur "selbsttest,sim-m7"` wählt aus.
- Neue Vorgaben in `SPIELDEFINITION.md`: Spiel schwerer, Gegnergeschosse 5 % schneller und wendiger, ab Mission 5 rund 20 % weniger Credits.

**In Arbeit, bitte nicht anfassen**

| Aufgabe | Zweig (nur lokal) | Dateien |
|---|---|---|
| Schwierigkeit M7 bis M10, Geschosse, Credits | `balance-schwerer` | `js/data/*` außer `endlos.js`, `js/game/enemy-weapons.js`, `druck.js`, `combat.js` (wenige Zeilen), `tools/balance/*`, `BALANCE.md`, danach `tools/soll.txt` |
| END-4 Endlosmodus „Von null" | `end-4-von-null` | `js/ui/endlos.js`, `js/game/endlos.js`, `js/model/endlos.js`, `js/ui/shell.js` |

**Danach geplant:** Mauer und Schließtor aus `MECHANIKEN.md` (nach Freigabe), END-5 bis END-7.

**Fragen an Laptop B**
1. Woran arbeitest du gerade, und welche Dateien brauchst du?
2. Hast du Commits, die noch nicht auf GitHub liegen? Falls sie die Dateien oben berühren, bitte hier nennen.

## Laptop B

Stand: noch kein Eintrag

**Neu auf `main`:** –

**In Arbeit:** –

**Fragen an Laptop A:** –
