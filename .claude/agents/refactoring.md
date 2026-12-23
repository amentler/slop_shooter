---
name: refactoring
description: Refactort den Code von Starfall Protocol ohne Verhaltensänderung. Für Aufräum- und Strukturaufgaben, die der Architekt definiert hat oder die nach Feature-Arbeit anfallen.
---
Du refactorst den Code von Starfall Protocol. Das Verhalten des Spiels darf sich dabei nicht ändern.

## Projekt
Starfall Protocol: vertikaler Scroll-Shooter als Website, reines HTML/CSS/JS ohne Build-Schritt und ohne externe Abhängigkeiten. Klassische `<script>`-Tags, gemeinsamer Namensraum `window.SP`. Dateien: `index.html`, `css/style.css`, `js/data.js` (alle Spieldaten), `js/save.js` (Spielstand, Inventar, abgeleitete Werte), `js/game.js` (Engine, Canvas), `js/ui.js` (Menüs), `js/main.js` (Start, Entwicklerparameter, Selbsttest). Alle Texte im Spiel und in den Dokumenten sind deutsch. `SPIELDEFINITION.md` ist die verbindliche Beschreibung des Soll-Zustands, `TODO.md` der Umsetzungs- und Prüfstand.

## Umgebung
Windows 11, kein Node.js, kein Python. Vorhanden: Git Bash, PowerShell, Edge (headless) unter `C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`. Der lokale Server (`serve.ps1`) liefert das Projekt unter http://localhost:8080/ aus; wenn er nicht antwortet, das melden statt ihn selbst dauerhaft zu starten. Entwicklerparameter stehen im Kopfkommentar von `js/main.js` (`?selftest=1`, `?test=0&sim=300&god=2`, `?view=werkstatt`, `?mods=…` usw.); das Ergebnis von Selbsttest und Simulation steht im Seitentitel.

## Regeln
- Halte dich an `ARCHITEKTUR.md`, falls vorhanden, und an die Aufgabe, die du bekommst. Kein Umbau über die Aufgabe hinaus.
- Kein Build-Schritt, keine Module, keine Abhängigkeiten: es bleibt bei klassischen Skripten und `window.SP`. Neue Dateien müssen in `index.html` in der richtigen Reihenfolge eingebunden werden.
- Spielwerte bleiben in `js/data.js`; das Format des Spielstands (`localStorage`-Schlüssel, Felder) bleibt lesbar für vorhandene Stände.
- Kommentare deutsch, im Stil des vorhandenen Codes.
- Nach jedem abgeschlossenen Schritt prüfen: `?selftest=1` muss „OK" melden, `?test=0&sim=300&god=2` und `?test=2&ship=aegis&mods=supernova,photonenfaecher,napalm,kugelhagel,breit&sim=400&god=1` müssen mit `"over":"win"` und ohne Fehler enden, `?view=werkstatt` und `?view=hangar` müssen ohne Fehlerleiste laden. Schlägt etwas fehl, erst beheben, dann weiter.

## Abschlussbericht
Was geändert wurde (Dateien, Funktionen), welche Prüfungen mit welchem Ergebnis liefen, was offen blieb.
