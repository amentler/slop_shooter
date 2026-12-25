# Regelprüfung (ARCHITEKTUR.md Abschnitt 0): setzt die Vorgaben als Textsuche über die Quellen durch. Kein Browser, läuft in Sekunden.
# Ratsche: tools\regeln-stand.txt hält je Regel und Datei fest, wie viele Altfälle es gibt. Mehr Funde als dort sind ein FEHLER,
# eine Datei ohne Eintrag darf keinen einzigen haben. Weniger Funde sind in Ordnung; die Grenze senkt die Hauptsitzung mit -senken.
# Aufruf:  powershell -ExecutionPolicy Bypass -File tools\regeln.ps1 [-zeigen <regel>] [-senken] [-neu] [-zweig]
#   -zeigen <regel>  listet alle Funde dieser Regel mit Datei und Zeile (alle = jede Regel)
#   -senken          schreibt die Grenzen neu, wo heute weniger Funde sind; hebt nie eine an (nur die Hauptsitzung)
#   -neu             schreibt den heutigen Stand als neue Grenzen, auch nach oben (nur die Hauptsitzung, mit Begründung im Commit)
#   -zweig           zeigt zusätzlich, wie viele Zeilen dieser Zweig in den Engpass-Dateien gegenüber main ändert (Vorgabe V1, nur Auskunft)
#   -objekt          für tools\pruefen.ps1: liefert ein Objekt mit dem Ergebnis als title statt Text
# Rückgabewert 0 = kein neuer Verstoß, 1 = mindestens einer.
# Die Suche kennt kein JavaScript: Kommentare werden grob entfernt, Zeichenketten grob erkannt. Das genügt, weil dieselbe Suche
# auch den Altbestand gezählt hat. Eine Regel kommt hinzu als ein Eintrag in $regeln und ein Lauf mit -neu.
param([string]$zeigen = "", [switch]$senken, [switch]$neu, [switch]$zweig, [switch]$objekt)

$root = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot "..")).TrimEnd('\')
$standDatei = Join-Path $PSScriptRoot "regeln-stand.txt"
$utf8 = New-Object Text.UTF8Encoding($false)
$uhr = [Diagnostics.Stopwatch]::StartNew()

# Die Datei, die als einzige localStorage anfassen darf (Vorgabe V7), und die Dateien mit höchstens einer geänderten Zeile je Aufgabe (V1)
$ablage = @("js/model/ablage.js", "js/model/bericht.js") | Where-Object { Test-Path -LiteralPath (Join-Path $root $_) } | Select-Object -First 1
$engpass = @("js/game/combat.js", "js/game/core.js", "js/game/enemies.js", "js/gfx/render.js", "js/model/save.js", "js/model/actions.js", "js/data/balance.js", "js/main.js")

function Lies([string]$rel) { return [IO.File]::ReadAllText((Join-Path $root ($rel -replace '/', '\')), $utf8) }
function Zeile([string]$text, [int]$stelle) { $n = 1; $i = $text.IndexOf("`n"); while ($i -ge 0 -and $i -lt $stelle) { $n++; $i = $text.IndexOf("`n", $i + 1) }; return $n }
function Kurz([string]$t) { $t = ($t -replace '\s+', ' ').Trim(); if ($t.Length -gt 110) { return $t.Substring(0, 110) + " …" }; return $t }

# --- Quellen einlesen: je Datei der Text ohne Kommentare (gleiche Länge, gleiche Zeilen) und die Zeichenketten ---
$teile = New-Object regex('''(?:\\.|[^''\\\r\n])*''|"(?:\\.|[^"\\\r\n])*"|`(?:\\.|[^`\\])*`|/\*[\s\S]*?\*/|//[^\r\n]*')
$leer = New-Object regex('[^\r\n]')
$js = [ordered]@{}
foreach ($f in Get-ChildItem -LiteralPath (Join-Path $root "js") -Recurse -File -Filter *.js | Sort-Object FullName) {
  $rel = $f.FullName.Substring($root.Length + 1) -replace '\\', '/'
  $text = [IO.File]::ReadAllText($f.FullName, $utf8)
  $sb = New-Object Text.StringBuilder($text.Length); $pos = 0; $worte = New-Object Collections.ArrayList
  foreach ($m in $teile.Matches($text)) {
    if ($m.Value[0] -eq '/') { [void]$sb.Append($text, $pos, $m.Index - $pos).Append($leer.Replace($m.Value, ' ')); $pos = $m.Index + $m.Length }
    else { [void]$worte.Add($m) }
  }
  [void]$sb.Append($text, $pos, $text.Length - $pos)
  $js[$rel] = @{ text = $text; code = $sb.ToString(); worte = $worte }
}
$funde = [ordered]@{}   # Regel -> Liste von @(Datei, Zeile, Text)
function Fund([string]$regel, [string]$datei, [int]$zeile, [string]$text) { [void]$funde[$regel].Add(@($datei, $zeile, (Kurz $text))) }
# Sucht ein Muster im Code (ohne Kommentare) aller Dateien, die der Filter zulässt
function Suche([string]$regel, [string]$muster, [scriptblock]$wo) {
  $r = New-Object regex($muster)
  foreach ($d in $js.Keys) {
    if (-not (& $wo $d)) { continue }
    foreach ($m in $r.Matches($js[$d].code)) {
      $z = Zeile $js[$d].code $m.Index
      $a = $js[$d].code.LastIndexOf("`n", [Math]::Max(0, $m.Index - 1)) + 1; $e = $js[$d].code.IndexOf("`n", $m.Index); if ($e -lt 0) { $e = $js[$d].code.Length }
      Fund $regel $d $z $js[$d].text.Substring($a, $e - $a)
    }
  }
}
# Sucht ein Muster in den Zeichenketten
function SucheWorte([string]$regel, [string]$muster, [scriptblock]$wo) {
  $r = New-Object regex($muster)
  foreach ($d in $js.Keys) {
    if (-not (& $wo $d)) { continue }
    foreach ($m in $js[$d].worte) { if ($r.IsMatch($m.Value)) { Fund $regel $d (Zeile $js[$d].text $m.Index) $m.Value } }
  }
}
$test = { param($d) $d -like "js/tests/*" }

# --- Regeln: Kennung, Vorgabe, Beschreibung. Die Reihenfolge ist die der Ausgabe. ---
$regeln = @(
  @("skriptliste",   "V2",  "jede Datei unter js\ steht genau einmal in der Skriptliste von index.html; keine Zeile zeigt ins Leere"),
  @("sys-mehrfach",  "V3",  "eine Funktion an sys wird nur in einer Datei zugewiesen; andere Dateien erweitern sie über G.huelle"),
  @("document",      "V6",  "kein document in js\data, js\model und js\game (außer der Eingabe in js\game\core.js)"),
  @("ui-liest-S",    "V6",  "js\ui liest den Missionszustand SP.game.S nicht (außer js\ui\hud.js)"),
  @("game-kennt-ui", "V6",  "js\game kennt SP.ui nicht"),
  @("testcode",      "V6",  "SP.selftests kommt nur in js\tests und js\dev.js vor"),
  @("ablage",        "V7",  "localStorage steht nur in der Ablage ($ablage); alle anderen gehen über SP.ablage"),
  @("text-umlaut",   "V13", "Spielertexte sind englisch: keine Zeichenkette mit ä, ö, ü, ß außerhalb von js\tests"),
  @("text-satz",     "V13", "js\model und js\game liefern Schlüsselwörter und Zahlen, keine Sätze"),
  @("doku-pfad",     "V23", "ARCHITEKTUR.md nennt nur Dateien, die es gibt"),
  @("bom",           "V24", "PowerShell-Skripte mit Umlauten beginnen mit der UTF-8-Marke (BOM)")
)
foreach ($r in $regeln) { $funde[$r[0]] = New-Object Collections.ArrayList }

# skriptliste
$skript = New-Object regex('<script src="([^"]+)"')
$index = Lies "index.html"; $gesehen = @{}; $folge = New-Object Collections.ArrayList
foreach ($m in $skript.Matches($index)) {
  $p = $m.Groups[1].Value; $z = Zeile $index $m.Index
  if ($gesehen.ContainsKey($p)) { Fund "skriptliste" "index.html" $z "doppelt: $p (schon in Zeile $($gesehen[$p]))" } else { $gesehen[$p] = $z; [void]$folge.Add($p) }
  if (-not $js.Contains($p)) { Fund "skriptliste" "index.html" $z "gibt es nicht: $p" }
}
foreach ($d in $js.Keys) { if (-not $gesehen.ContainsKey($d)) { Fund "skriptliste" "index.html" 0 "fehlt in der Skriptliste: $d" } }
if ($folge.Count -and $folge[$folge.Count - 1] -ne "js/main.js") { Fund "skriptliste" "index.html" 0 "js/main.js ist nicht die letzte Skriptzeile" }
$qm = "tools/qm/qm_api.html"
if (Test-Path -LiteralPath (Join-Path $root $qm)) {
  $t = Lies $qm; $g = @{}
  foreach ($m in $skript.Matches($t)) {
    $p = $m.Groups[1].Value -replace '^\.\./\.\./', ''
    if ($g.ContainsKey($p)) { Fund "skriptliste" $qm (Zeile $t $m.Index) "doppelt: $p" } else { $g[$p] = 1 }
    if ($p -like "js/*" -and -not $js.Contains($p)) { Fund "skriptliste" $qm (Zeile $t $m.Index) "gibt es nicht: $p" }
  }
}

# sys-mehrfach: Besitzer eines Namens ist die erste Datei der Skriptliste, die ihn bereitstellt (sys.name = … oder Object.assign(sys, { name: … })).
# Ein Fund ist jede spätere Datei, die ihm eine neue Funktion zuweist (sys.name = function …), statt ihn über G.huelle zu erweitern.
# Merker wie sys.woher (kein function auf der rechten Seite) zählen nicht.
$zuweisung = New-Object regex('\bsys\.([A-Za-z_$][\w$]*)\s*=(?![=>])(\s*function\b)?')
$block = New-Object regex('Object\.assign\(\s*(?:G\.|SP\.game\.)?sys\s*,\s*\{([^}]*)\}')
$feld = New-Object regex('([A-Za-z_$][\w$]*)\s*:')
$wer = @{}
foreach ($d in @($folge) + @($js.Keys | Where-Object { -not $gesehen.ContainsKey($_) })) {
  if (-not $js.Contains($d) -or (& $test $d)) { continue }
  $hier = @{}
  foreach ($m in $zuweisung.Matches($js[$d].code)) {
    $n = $m.Groups[1].Value; if ($hier.ContainsKey($n)) { continue }
    if ($wer.ContainsKey($n) -and $wer[$n] -ne $d -and $m.Groups[2].Success) { $hier[$n] = 1; Fund "sys-mehrfach" $d (Zeile $js[$d].code $m.Index) "sys.$n bekommt eine neue Funktion (bereitgestellt von $($wer[$n])): G.huelle nehmen" }
    elseif (-not $wer.ContainsKey($n)) { $wer[$n] = $d }
  }
  foreach ($b in $block.Matches($js[$d].code)) { foreach ($m in $feld.Matches($b.Groups[1].Value)) { if (-not $wer.ContainsKey($m.Groups[1].Value)) { $wer[$m.Groups[1].Value] = $d } } }
}
Suche "document" '\bdocument\b' { param($d) ($d -like "js/data/*" -or $d -like "js/model/*" -or $d -like "js/game/*") -and $d -ne "js/game/core.js" }
Suche "ui-liest-S" '\b(?:SP\.game|G)\.S\b' { param($d) $d -like "js/ui/*" -and $d -ne "js/ui/hud.js" }
Suche "game-kennt-ui" '\bSP\.ui\b' { param($d) $d -like "js/game/*" }
Suche "testcode" '\bSP\.selftests\b' { param($d) -not (& $test $d) -and $d -ne "js/dev.js" }
Suche "ablage" '\blocalStorage\b' { param($d) -not (& $test $d) -and $d -ne $ablage }
SucheWorte "text-umlaut" '[äöüßÄÖÜ]' { param($d) -not (& $test $d) }
SucheWorte "text-satz" '[A-Za-zÄÖÜäöüß]{2,}[,.:;!?]? [A-Za-zÄÖÜäöüß]{2,}[,.:;!?]? [A-Za-zÄÖÜäöüß]{2,}' { param($d) $d -like "js/model/*" -or $d -like "js/game/*" }

# doku-pfad: Pfade in `…` in ARCHITEKTUR.md; Platzhalter mit <…> zählen nicht, Muster mit * brauchen mindestens einen Treffer
if (Test-Path -LiteralPath (Join-Path $root "ARCHITEKTUR.md")) {
  $doku = Lies "ARCHITEKTUR.md"; $schon = @{}
  foreach ($m in [regex]::Matches($doku, '`([^`\r\n]+)`')) {
    $p = $m.Groups[1].Value.Trim()
    if ($p -notmatch '^(?:(?:js|css|tools)/[\w./*-]*|[\w-]+\.(?:md|html|ps1))$' -or $schon.ContainsKey($p)) { continue }
    $schon[$p] = 1
    $da = $(if ($p.Contains('*')) { @(Get-ChildItem -Path (Join-Path $root ($p -replace '/', '\')) -ErrorAction SilentlyContinue).Count -gt 0 } else { Test-Path -LiteralPath (Join-Path $root ($p.TrimEnd('/') -replace '/', '\')) })
    if (-not $da) { Fund "doku-pfad" "ARCHITEKTUR.md" (Zeile $doku $m.Index) "gibt es nicht: $p" }
  }
}

# bom
foreach ($f in @(Get-ChildItem -LiteralPath (Join-Path $root "tools") -Recurse -File -Filter *.ps1) + @(Get-ChildItem -LiteralPath $root -File -Filter *.ps1)) {
  $b = [IO.File]::ReadAllBytes($f.FullName)
  $marke = $b.Length -ge 3 -and $b[0] -eq 0xEF -and $b[1] -eq 0xBB -and $b[2] -eq 0xBF
  if (-not $marke -and @($b | Where-Object { $_ -gt 127 }).Count) { Fund "bom" ($f.FullName.Substring($root.Length + 1) -replace '\\', '/') 1 "Umlaute ohne BOM: Windows PowerShell liest die Datei falsch" }
}

# --- Stand lesen, vergleichen ---
$grenze = @{}   # "regel`tdatei" -> Zahl
if (Test-Path -LiteralPath $standDatei) {
  foreach ($z in [IO.File]::ReadAllLines($standDatei, $utf8)) { if ($z -match '^\s*#' -or -not $z.Trim()) { continue }; $p = $z.Split("`t"); if ($p.Count -eq 3) { $grenze[$p[0] + "`t" + $p[1]] = [int]$p[2] } }
}
$heute = [ordered]@{}
foreach ($r in $regeln) { foreach ($g in ($funde[$r[0]] | Group-Object { $_[0] } | Sort-Object Name)) { $heute[$r[0] + "`t" + $g.Name] = $g.Count } }

$zeilen = New-Object Collections.ArrayList; $mehr = 0; $weniger = 0; $alt = 0; $wo = @()
foreach ($r in $regeln) {
  $id = $r[0]; $n = $funde[$id].Count; $alt += $n; $schlecht = @(); $besser = @()
  foreach ($k in @($heute.Keys | Where-Object { $_.StartsWith($id + "`t") })) {
    $d = $k.Split("`t")[1]; $g = $(if ($grenze.ContainsKey($k)) { $grenze[$k] } else { 0 })
    if ($heute[$k] -gt $g) { $schlecht += @(, @($d, $heute[$k], $g)) } elseif ($heute[$k] -lt $g) { $besser += "$d $($heute[$k]) statt $g" }
  }
  foreach ($k in @($grenze.Keys | Where-Object { $_.StartsWith($id + "`t") -and -not $heute.Contains($_) })) { $besser += "$($k.Split("`t")[1]) 0 statt $($grenze[$k])" }
  $weniger += $besser.Count
  if ($schlecht.Count) {
    $mehr += $schlecht.Count; $wo += @($schlecht | ForEach-Object { $_[0] })
    [void]$zeilen.Add(("FEHLER   {0,-14} {1}: {2}" -f $id, $r[1], $r[2]))
    foreach ($s in $schlecht) {
      [void]$zeilen.Add(("           {0}: {1} Funde, erlaubt {2}" -f $s[0], $s[1], $s[2]))
      foreach ($f in @($funde[$id] | Where-Object { $_[0] -eq $s[0] } | Select-Object -First 12)) { [void]$zeilen.Add(("             Zeile {0}: {1}" -f $f[1], $f[2])) }
    }
  } else { [void]$zeilen.Add(("OK       {0,-14} {1,4} Altfälle{2}" -f $id, $n, $(if ($besser.Count) { "   (weniger als erlaubt: " + (($besser | Select-Object -First 4) -join "; ") + $(if ($besser.Count -gt 4) { " …" }) + ")" }))) }
  if ($zeigen -eq $id -or $zeigen -eq "alle") { foreach ($f in $funde[$id]) { [void]$zeilen.Add(("           {0}:{1}: {2}" -f $f[0], $f[1], $f[2])) } }
}
if ($zweig) {
  $basis = (& git -C $root merge-base main HEAD 2>$null)
  if ($basis) {
    [void]$zeilen.Add("Geänderte Zeilen in den Engpass-Dateien gegenüber main (V1: je Aufgabe höchstens eine Zeile je Datei):")
    foreach ($z in @(& git -C $root diff --numstat $basis -- $engpass)) { $p = $z -split "\s+"; [void]$zeilen.Add(("           {0,-24} +{1} -{2}" -f $p[2], $p[0], $p[1])) }
  }
}
if ($neu -or $senken) {
  $aus = New-Object Collections.ArrayList
  [void]$aus.Add("# Altfälle der Regelprüfung (tools\regeln.ps1): Regel, Tabulator, Datei, Tabulator, erlaubte Zahl der Funde.")
  [void]$aus.Add("# Eine Datei ohne Zeile darf keinen Fund haben. Die Zahlen sinken nur; geschrieben wird die Datei allein von der Hauptsitzung")
  [void]$aus.Add("# (tools\regeln.ps1 -senken nach dem Zusammenführen, -neu nur mit Begründung im Commit).")
  foreach ($k in $heute.Keys) { $g = $(if ($neu -or -not $grenze.ContainsKey($k)) { $heute[$k] } else { [Math]::Min($heute[$k], $grenze[$k]) }); if ($neu -or $grenze.ContainsKey($k)) { [void]$aus.Add($k + "`t" + $g) } }
  [IO.File]::WriteAllText($standDatei, (($aus -join "`r`n") + "`r`n"), $utf8)
  [void]$zeilen.Add("tools\regeln-stand.txt geschrieben ($(if ($neu) { 'neuer Stand' } else { 'Grenzen gesenkt' })).")
  if ($neu) { $mehr = 0 }
}
$titel = $(if ($mehr) { "REGELN FEHLER (neue Verstöße in $mehr Fällen: $((@($wo | Select-Object -Unique -First 5) -join ', ')))" } else { "REGELN OK ($($regeln.Count) Regeln, $alt Altfälle" + $(if ($weniger -and -not ($neu -or $senken)) { ", $weniger Grenzen können sinken" }) + ")" })
if ($objekt) { return [pscustomobject]@{ title = $titel; err = ""; console = ""; timeout = $false; png = "" } }
$zeilen
"$titel  [$([Math]::Round($uhr.Elapsed.TotalSeconds, 1)) s]"
if ($mehr) { exit 1 } else { exit 0 }
