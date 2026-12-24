# Teilt die Missionen auf eine Datendatei je Mission auf (KAMPAGNE.md 6, Schritt 1a) und weist nach, dass die Daten gleich bleiben.
# Gelesen wird immer der heutige Stand von js\data\levels.js, levels-more.js, levels-end.js und encounters.js; der Text jeder Mission
# (Kommentare, Umbrüche, Übersetzung) bleibt wörtlich erhalten. Es entsteht:
#   js\data\missionen\<kennung>.js   je Mission SP.MISSION.<kennung> = { … }, mit dem Feld stufe und den Wellen aus encounters.js
#   js\data\stufen.js                bildet SP.LEVELS aus der Reihenfolge in js\data\kampagne.js und verliert die Tabelle der Stufen
#   levels*.js                       behalten Etappenregeln, Gegner, Bosse und Gelände; encounters.js entfällt
#   index.html                       lädt die neuen Dateien vor stufen.js
# Nachweis: Edge lädt alle Datendateien beider Stände; Missionen (samt Reihenfolge der Felder), Stufen und alle übrigen Spieldaten
# müssen Zeichen für Zeichen gleich sein. Ohne diesen Nachweis wird nichts geschrieben.
# Aufruf:  powershell -ExecutionPolicy Bypass -File tools\missionen-teilen.ps1 [-ausfuehren] [-out <Ordner>]
#   ohne Schalter   nur Probe: der neue Stand liegt danach unter tools\out\missionen\neu, die Arbeitskopie bleibt, wie sie ist
#   -ausfuehren     übernimmt den nachgewiesenen Stand in die Arbeitskopie (danach tools\pruefen.ps1 laufen lassen und einchecken)
# Rückgabewert 0 = Daten gleich, 1 = Abweichung oder unerwarteter Aufbau.
param([switch]$ausfuehren, [string]$out = "")
$ErrorActionPreference = "Stop"
$root = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot "..")).TrimEnd('\')
if (-not $out) { $out = Join-Path $PSScriptRoot "out\missionen" }
$utf8 = New-Object Text.UTF8Encoding($false)
$data = Join-Path $root "js\data"
if (Test-Path -LiteralPath (Join-Path $data "missionen")) { "Schon aufgeteilt: js\data\missionen gibt es bereits."; exit 1 }
function Read-Quelle([string]$name) { return [IO.File]::ReadAllText((Join-Path $data $name), $utf8).Replace("`r`n", "`n") }

# Ende der Klammer, die bei $i öffnet; Texte und Kommentare zählen nicht. $tiefe1: ruft je Komma und je Ende auf der ersten Ebene den Block auf.
function Find-Ende([string]$t, [int]$i, [scriptblock]$komma) {
  $tiefe = 0
  for (; $i -lt $t.Length; $i++) {
    $c = $t[$i]
    if ($c -eq "'" -or $c -eq '"' -or $c -eq '`') { $q = $c; for ($i++; $t[$i] -ne $q; $i++) { if ($t[$i] -eq '\') { $i++ } }; continue }
    if ($c -eq '/' -and $t[$i + 1] -eq '/') { $i = $t.IndexOf("`n", $i); continue }
    if ($c -eq '/' -and $t[$i + 1] -eq '*') { $i = $t.IndexOf("*/", $i) + 1; continue }
    if ('([{'.IndexOf($c) -ge 0) { $tiefe++ }
    elseif (')]}'.IndexOf($c) -ge 0) { $tiefe--; if (-not $tiefe) { return $i } }
    elseif ($c -eq ',' -and $tiefe -eq 1 -and $komma) { & $komma $i }
  }
  throw "Klammer ohne Ende"
}
# Anfang des Werts von Feld $feld auf der ersten Ebene eines Objekts, sonst -1
function Find-Feld([string]$t, [string]$feld) {
  $l = New-Object Collections.ArrayList; [void]$l.Add(0); [void](Find-Ende $t 0 { param($k) [void]$l.Add($k) })
  foreach ($k in $l) {
    $m = [regex]::Match($t.Substring($k + 1), '^(?:\s|/\*(?s:.*?)\*/|//[^\n]*\n)*' + $feld + ':\s*')
    if ($m.Success) { return $k + 1 + $m.Length }
  }
  return -1
}

# --- Stufen und zusätzliche Wellen ---
$stufen = Read-Quelle "stufen.js"; $tabelle = [regex]::Match($stufen, "  const STUFE = \{([^}]*)\};\n")
if (-not $tabelle.Success) { throw "stufen.js: Tabelle STUFE fehlt" }
$stufe = @{}; foreach ($m in [regex]::Matches($tabelle.Groups[1].Value, "(\w+): (\d+)")) { $stufe[$m.Groups[1].Value] = $m.Groups[2].Value }
$enc = Read-Quelle "encounters.js"; $a = $enc.IndexOf("const MORE = {"); if ($a -lt 0) { throw "encounters.js: MORE fehlt" }
$a = $enc.IndexOf("{", $a); $mehrT = $enc.Substring($a, (Find-Ende $enc $a) - $a + 1); $mehr = @{}
foreach ($m in [regex]::Matches($mehrT, "(?m)^\s+(\w+): \[")) {
  $i = $m.Index + $m.Length - 1; $e = Find-Ende $mehrT $i; $mehr[$m.Groups[1].Value] = $mehrT.Substring($i + 1, $e - $i - 1).Trim()
}

# --- Missionen herausschneiden ---
$folge = @(); $neu = [ordered]@{}; $alt = @()
foreach ($q in @("levels.js", "levels-more.js", "levels-end.js")) {
  $t = Read-Quelle $q; $m = [regex]::Match($t, "(?m)^(?:  /\* -+ Missionen -+ \*/\n)?((?:  const [^\n]*\n)?)  SP\.LEVELS(?: = \[|\.push\()"); if (-not $m.Success) { throw "$q`: SP.LEVELS fehlt" }
  $auf = $m.Index + $m.Length - 1; $schnitt = New-Object Collections.ArrayList; [void]$schnitt.Add($auf)
  $zu = Find-Ende $t $auf { param($k) [void]$schnitt.Add($k) }; [void]$schnitt.Add($zu)
  $konst = $m.Groups[1].Value
  for ($n = 0; $n -lt $schnitt.Count - 1; $n++) {
    $stueck = $t.Substring($schnitt[$n] + 1, $schnitt[$n + 1] - $schnitt[$n] - 1); $k = $stueck.IndexOf("{"); if ($k -lt 0) { continue }
    if ($stueck.Substring(0, $k).Trim()) { throw "$q`: Text zwischen zwei Missionen: $($stueck.Substring(0, $k).Trim())" }
    $stueck = $stueck.Substring($k).TrimEnd()
    $f = Find-Feld $stueck "id"; $id = [regex]::Match($stueck.Substring($f), "^'(\w+)',").Groups[1].Value; if (-not $id -or -not $stufe[$id]) { throw "$q`: Mission ohne Kennung oder Stufe ($id)" }
    if ($mehr[$id]) {
      $w = Find-Feld $stueck "waves"; if ($w -lt 0) { throw "$id`: waves fehlt" }
      $e = Find-Ende $stueck $w; $vor = $stueck.Substring(0, $e).TrimEnd()
      $stueck = $vor + ",`n        /* neue Gegnertypen und Elitegegner */`n        " + $mehr[$id] + "`n      " + $stueck.Substring($e); $mehr.Remove($id)
    }
    $f = Find-Feld $stueck "id"; $stueck = $stueck.Insert($f + $id.Length + 3, " stufe: $($stufe[$id]),")
    $namen = @([regex]::Matches($konst, "(\w+) = '") | ForEach-Object { $_.Groups[1].Value }); $braucht = @($namen | Where-Object { $stueck -cmatch "\b$_\b" })
    if ($namen.Count -and -not $konst) { throw "$q`: Konstanten" }
    $k1 = $(if ($braucht.Count) { "  const " + (($braucht | ForEach-Object { [regex]::Match($konst, "\b$_ = '[^']*'").Value }) -join ", ") + ";`n" } else { "" })
    $stueck = (($stueck -split "`n") | ForEach-Object { if ($_.StartsWith("  ")) { $_.Substring(2) } else { $_ } }) -join "`n"
    $neu["js\data\missionen\$id.js"] = "/* Mission $id. Format der Felder, Wellen und Etappen: js/data/levels.js; Reihenfolge der Kampagne: js/data/stufen.js. */`n(function () {`n  'use strict';`n  const SP = window.SP;`n$k1  (SP.MISSION = SP.MISSION || {}).$id = $stueck;`n})();`n"
    $folge += $id
  }
  $rest = $t.Substring(0, $m.Index).TrimEnd() + "`n" + $t.Substring($t.IndexOf(";", $zu) + 1).TrimStart("`n")
  foreach ($x in [regex]::Matches($konst, "(\w+) = '")) { if ($rest -cmatch "\b$($x.Groups[1].Value)\b") { throw "$q`: Konstante $($x.Groups[1].Value) wird auch außerhalb der Missionen gebraucht" } }
  $neu["js\data\$q"] = $rest
}
if ($mehr.Count) { throw "encounters.js: Wellen ohne Mission: $($mehr.Keys -join ', ')" }

# --- Reihenfolge und Seite ---
$liste = "  /* Die Kampagne: Reihenfolge aus js/data/kampagne.js, Missionen aus js/data/missionen/ */`n  SP.LEVELS = SP.KAMPAGNE.plan[SP.KAMPAGNE.aktiv].map(function (id) { return SP.MISSION[id]; });`n"
$s = $stufen.Replace($tabelle.Value, $liste).Replace("  SP.LEVELS.forEach(function (L) { if (!L.stufe) L.stufe = STUFE[L.id]; });`n", "")
$s = $s.Replace("SP.MISSION && SP.MISSION[id] || SP.LEVELS.filter(function (l) { return l.id === id; })[0]", "SP.MISSION[id]").Replace("Eine Mission darf das Feld stufe auch selbst tragen.`n   Steht hinter levels*.js und encounters.js; mit der Datendatei je Mission wandert das Feld dorthin. */", "Das Feld stufe`n   steht in der Datei der Mission (js/data/missionen/). */")
if ($s -cmatch "\bSTUFE\b") { throw "stufen.js: unerwarteter Aufbau" }
$neu["js\data\stufen.js"] = $s
$html = [IO.File]::ReadAllText((Join-Path $root "index.html"), $utf8).Replace("`r`n", "`n")
$zeile = { param($d) "<script src=`"js/data/$d.js`"></script>`n" }
foreach ($d in @("encounters", "stufen")) { if ($html.IndexOf((& $zeile $d)) -lt 0) { throw "index.html: $d.js fehlt" } }
$html = $html.Replace((& $zeile "encounters"), "").Replace((& $zeile "stufen"), (($folge | ForEach-Object { & $zeile "missionen/$_" }) -join "") + (& $zeile "stufen"))
$neu["index.html"] = $html

# --- Probestand anlegen: Kopie der Daten mit den neuen Dateien ---
$ziel = Join-Path $out "neu"; if (Test-Path -LiteralPath $ziel) { Remove-Item -LiteralPath $ziel -Recurse -Force -Confirm:$false }
New-Item -ItemType Directory -Force (Join-Path $ziel "js\data\missionen") | Out-Null
Copy-Item -LiteralPath (Join-Path $root "js") -Destination $ziel -Recurse -Force
function Write-Stand([string]$wo) {
  New-Item -ItemType Directory -Force (Join-Path $wo "js\data\missionen") | Out-Null
  foreach ($k in $neu.Keys) { [IO.File]::WriteAllText((Join-Path $wo $k), $neu[$k].Replace("`n", "`r`n"), $utf8) }
  Remove-Item -LiteralPath (Join-Path $wo "js\data\encounters.js") -Confirm:$false
}
Write-Stand $ziel

# --- Nachweis: beide Stände laden und als Text vergleichen ---
$probe = @'
<script>
(function () {
  const SP = window.SP, wert = function (k, v) { return typeof v === 'function' ? String(v) : v === undefined ? '(undefined)' : typeof v === 'number' && !isFinite(v) ? String(v) : v; };
  const stufen = SP.LEVELS.map(function (l) { return l.id + ':' + l.stufe; }).join();
  const teile = { missionen: SP.LEVELS.map(function (l) { const o = Object.assign({}, l); delete o.stufe; return o; }) };
  Object.keys(SP).sort().forEach(function (k) { if (['LEVELS', 'MISSION', 'missionIdx', 'stufe', 'ZUSATZ', 'ENDLOS_REIHE'].indexOf(k) < 0) teile[k] = SP[k]; });
  ['ZUSATZ', 'ENDLOS_REIHE'].forEach(function (k) { teile[k] = SP[k].map(function (l) { return [l.id, SP.LEVELS.indexOf(l)]; }); });
  const p = document.createElement('pre'); p.id = 'daten'; p.textContent = stufen + '\n' + Object.keys(teile).map(function (k) { let t; try { t = JSON.stringify(teile[k], wert); } catch (e) { t = 'Kreis'; } return k + ' ' + t; }).join('\n');
  document.body.innerHTML = ''; document.body.appendChild(p); document.title = 'DATEN ' + SP.LEVELS.length + ' ' + Object.keys(teile).length;
})();
</script>
'@
function Get-Daten([string]$name, [string]$wo) {
  $seite = [IO.File]::ReadAllText((Join-Path $wo "index.html"), $utf8); $tags = @([regex]::Matches($seite, '<script src="(js/[^"]+)"></script>') | ForEach-Object { $_.Groups[1].Value })
  $letzte = 0; for ($i = 0; $i -lt $tags.Count; $i++) { if ($tags[$i].StartsWith("js/data/")) { $letzte = $i } }
  $basis = "file:///" + ($wo -replace '\\', '/') + "/"
  $h = "<!DOCTYPE html><html><head><meta charset=`"utf-8`"><title></title><base href=`"$basis`"></head><body>" + ((0..$letzte | ForEach-Object { "<script src=`"$($tags[$_])`"></script>" }) -join "`n") + $probe + "</body></html>"
  $datei = Join-Path $out "$name.html"; [IO.File]::WriteAllText($datei, $h, $utf8)
  $r = & (Join-Path $PSScriptRoot "shot.ps1") -name $name -base ("file:///" + ($datei -replace '\\', '/')) -out $out -ohneBild -objekt
  if ($r.console -or $r.timeout -or $r.title -notmatch "^DATEN $($folge.Count) \d+$") { throw "Stand $name lädt nicht: [$($r.title)] $($r.console)" }
  $m = [regex]::Match([IO.File]::ReadAllText((Join-Path $out "$name.dom"), $utf8), '(?s)<pre id="daten">(.*?)</pre>'); if (-not $m.Success -or $m.Groups[1].Length -lt 20000) { throw "Stand $name`: keine Daten" }
  return $m.Groups[1].Value.Replace("`r`n", "`n")
}
$a = Get-Daten "alt" $root; $b = Get-Daten "neu" $ziel
if ($a -cne $b) {
  $x = $a -split "`n"; $y = $b -split "`n"; "ABWEICHUNG: Die Daten sind nicht gleich, nichts wurde geschrieben."
  for ($i = 0; $i -lt [Math]::Max($x.Count, $y.Count); $i++) { if ($x[$i] -cne $y[$i]) { $j = 0; while ($j -lt [Math]::Min("$($x[$i])".Length, "$($y[$i])".Length) -and $x[$i][$j] -ceq $y[$i][$j]) { $j++ }; $v = [Math]::Max(0, $j - 60); "  $(("$($x[$i])" -split ' ')[0]) ab Zeichen $j`: alt …$("$($x[$i])".Substring($v, [Math]::Min(140, "$($x[$i])".Length - $v))) | neu …$("$($y[$i])".Substring($v, [Math]::Min(140, "$($y[$i])".Length - $v)))" } }
  exit 1
}
"GLEICH: $($folge.Count) Missionen und $(($a -split "`n").Count - 2) weitere Datenteile, $($a.Length) Zeichen in beiden Ständen."
if ($ausfuehren) { Write-Stand $root; "Übernommen: $($neu.Count) Dateien geschrieben, encounters.js entfernt. Jetzt tools\pruefen.ps1 laufen lassen." } else { "Nur Probe: neuer Stand unter $ziel. Übernehmen mit -ausfuehren." }
exit 0
