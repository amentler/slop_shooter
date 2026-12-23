# Gegnerschau: Standbilder der Gegner und Bosse aus dem echten Spiel (Modi: schau.js). Voraussetzung: serve.ps1 läuft auf -port.
# Beispiel: schau.ps1 -name goliath -query "?m=flug&was=goliath&sim=9" ; schau.ps1 -name risse -query "?m=riss" -size "1104,1100"
param([string]$name = "schau", [string]$query = "?m=blatt", [string]$size = "390,844", [int]$port = 8080, [string]$out = "")
if (-not $out) { $out = Join-Path $PSScriptRoot "..\out\gegner" }
& (Join-Path $PSScriptRoot "..\shot.ps1") -name $name -query $query -size $size -base "http://localhost:$port/tools/gegner/schau.html" -out (Join-Path $out $name)
