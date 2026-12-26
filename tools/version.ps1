# Schreibt version.json: die Kennung der ausgelieferten Fassung (js\ui\version.js). Vor jedem Hochladen aufrufen und mit einchecken.
# Aufruf:  powershell -ExecutionPolicy Bypass -File tools\version.ps1            schreibt version.json, wenn sich die Kennung geändert hat
#          powershell -ExecutionPolicy Bypass -File tools\version.ps1 -pruefen   schreibt nichts; Rückgabewert 1, wenn sie nicht zu den Dateien passt
# Die Kennung ist eine Prüfsumme über index.html und alle dort eingebundenen Skripte und Stildateien, keine Uhrzeit: gleiche Dateien, gleiche
# Kennung. Wagenrückläufe zählen nicht mit, weil Git die Dateien ohne sie ablegt und ausliefert. Gelesen wird die Arbeitskopie: Was dort
# geändert, aber nicht eingecheckt ist, macht die Kennung falsch (das Spiel erneuert sich dann nicht); darauf weist das Skript hin.
param([switch]$pruefen)
$ErrorActionPreference = "Stop"
$root = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot "..")).TrimEnd('\')
$sha = [Security.Cryptography.SHA256]::Create(); $latin = [Text.Encoding]::GetEncoding(28591); $utf8 = New-Object Text.UTF8Encoding($false)
function Hex([byte[]]$b) { return ([BitConverter]::ToString($sha.ComputeHash($b)) -replace '-', '').ToLower() }
$html = [IO.File]::ReadAllText((Join-Path $root "index.html"), $utf8)
$dateien = @("index.html") + @([regex]::Matches($html, '(?:src|href)="((?:js|css)/[^"]+)"') | ForEach-Object { $_.Groups[1].Value })
$text = New-Object Text.StringBuilder
foreach ($d in $dateien) {
  $roh = $latin.GetString([IO.File]::ReadAllBytes((Join-Path $root $d))).Replace("`r", "")
  [void]$text.Append("$d $(Hex $latin.GetBytes($roh))`n")
}
$kennung = (Hex $utf8.GetBytes($text.ToString())).Substring(0, 16)
$ziel = Join-Path $root "version.json"; $alt = ""
if (Test-Path -LiteralPath $ziel) { $alt = [regex]::Match([IO.File]::ReadAllText($ziel, $utf8), '"kennung":\s*"([0-9a-f]{16})"').Groups[1].Value }
$offen = @(git -C $root status --porcelain -- index.html js css 2>$null)
if ($offen.Count) { "Hinweis: $($offen.Count) ausgelieferte Datei(en) sind nicht eingecheckt. Die Kennung gilt für die Arbeitskopie: alles zusammen einchecken." }
if ($alt -eq $kennung) { "version.json passt: $kennung ($($dateien.Count) Dateien)"; exit 0 }
if ($pruefen) { "version.json passt NICHT: dort $alt, die Dateien ergeben $kennung"; exit 1 }
[IO.File]::WriteAllText($ziel, "{ `"kennung`": `"$kennung`" }`r`n", $utf8)
"version.json geschrieben: $kennung ($($dateien.Count) Dateien)"
exit 0
