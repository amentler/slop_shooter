# Wertet einen Spielstand aus (Text aus „Text kopieren" oder die gespeicherte Datei) und gibt eine lesbare Übersicht aus:
# Fortschritt, Ausrüstung mit Werten, aufgezeichnete Versuche, Verlauf von Geld, Hitze, Energie und Treffern.
# Nimmt ebenso den Text aus „Bericht kopieren" und „Alle Berichte kopieren" und vergleicht ihn mit der Messung des Piloten für dasselbe Szenario
# (tools\balance\szenarien-pilot.json, neu messen: Kopf von tools\balance\szenarien.js).
# Aufruf:  powershell -ExecutionPolicy Bypass -File tools\bericht.ps1 -datei C:\...\stand.txt [-ziel uebersicht.txt]
#          powershell -ExecutionPolicy Bypass -File tools\bericht.ps1 -zwischenablage
# Steht darin eine Prüfsumme der Spielwerte, nennt er dazu den passenden Commit von origin/main (tools\bericht\stand.ps1; vorher git fetch).
# Gerechnet wird mit den Daten und Regeln dieses Arbeitsstands (js/data, js/model) in Edge ohne Fenster, ohne Server und ohne Bild.
# Nichts wird gesendet; die Zwischendateien liegen in tools\out (nicht in Git) und werden am Ende gelöscht.
# Spielstände von Spielern nie einchecken: am besten außerhalb des Projektordners oder in tools\out ablegen.
param([string]$datei = "", [switch]$zwischenablage, [string]$ziel = "")
$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$edge = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
if (-not (Test-Path -LiteralPath $edge)) { throw "Edge nicht gefunden: $edge" }
$utf8 = New-Object System.Text.UTF8Encoding($false)
. (Join-Path $PSScriptRoot "bericht\stand.ps1")

if ($zwischenablage) { $text = [string](Get-Clipboard -Raw) }
elseif ($datei) { $text = [System.IO.File]::ReadAllText((Resolve-Path -LiteralPath $datei).Path) }
else { throw "Bitte -datei <Pfad> oder -zwischenablage angeben." }
if (-not $text -or -not $text.Trim()) { throw "Der Text ist leer." }

$root = Split-Path $PSScriptRoot -Parent
$tmp = Join-Path $PSScriptRoot ("out\bericht-" + [guid]::NewGuid().ToString("N").Substring(0, 8))
New-Item -ItemType Directory -Force $tmp | Out-Null
try {
  # Dieselben Daten- und Regeldateien wie das Spiel, in derselben Reihenfolge
  $index = [System.IO.File]::ReadAllText((Join-Path $root "index.html"))
  $skripte = [regex]::Matches($index, '<script src="(js/(?:core\.js|data/[^"]+|model/[^"]+))"></script>') | ForEach-Object { $_.Value }
  $b64 = [Convert]::ToBase64String($utf8.GetBytes($text))
  $pilot = "null"; $pf = Join-Path $root "tools\balance\szenarien-pilot.json"; if (Test-Path -LiteralPath $pf) { $pilot = [System.IO.File]::ReadAllText($pf).Replace("<", "") }   # Messung des Piloten zum Vergleich
  $html = '<!DOCTYPE html><html><head><meta charset="utf-8"><base href="' + ([uri]($root + "\")).AbsoluteUri + '"><title>-</title></head><body><pre id="out"></pre><script>window.STAND="' + $b64 + '";window.PILOT=' + $pilot + ';</script>' +
    ($skripte -join "`n") + '<script src="tools/bericht/bericht.js"></script></body></html>'
  $seite = Join-Path $tmp "seite.html"
  [System.IO.File]::WriteAllText($seite, $html, $utf8)
  $dom = Join-Path $tmp "dom.txt"; $log = Join-Path $tmp "log.txt"
  $p = Start-Process -FilePath $edge -PassThru -WindowStyle Hidden -RedirectStandardOutput $dom -RedirectStandardError $log -ArgumentList @("--headless=new", "--disable-gpu", "--no-first-run",
    "--user-data-dir=`"$tmp\profil`"", "--enable-logging=stderr", "--virtual-time-budget=1000", "--dump-dom", "`"$(([uri]$seite).AbsoluteUri)`"")
  if (-not $p.WaitForExit(60000)) { Stop-Process -Id $p.Id -Force; throw "Edge hat nicht geantwortet." }
  $d = [string](Get-Content -LiteralPath $dom -Raw -Encoding UTF8)   # Edge hält die Datei nach dem Ende kurz noch offen
  $aus = [System.Net.WebUtility]::HtmlDecode([regex]::Match($d, '(?s)<pre id="out">(.*?)</pre>').Groups[1].Value)
  $ok = $d -match '<title>OK</title>'
  if (-not $aus) { $aus = "Keine Ausgabe. " + ((Select-String -LiteralPath $log -Pattern "CONSOLE" | Select-Object -First 5 | ForEach-Object { $_.Line }) -join "`n") }
} finally {
  for ($i = 0; $i -lt 8 -and (Test-Path -LiteralPath $tmp); $i++) { try { Remove-Item -LiteralPath $tmp -Recurse -Force -Confirm:$false } catch { Start-Sleep -Milliseconds 400 } }
}
# Kopierte Berichte: Commit zu den Prüfsummen suchen, je Stand eine Zeile vor der Auswertung
$da = @{}; $kopf = @()
foreach ($m in [regex]::Matches($text, '(?:Spielwerte|game values) ([0-9a-f]{8})(?:-([0-9a-f]{8}))?.*?(?:geflogen|flown) (\d{4}-\d\d-\d\d \d\d:\d\d)')) {
  $s = $m.Groups[1].Value + $m.Groups[2].Value + $m.Groups[3].Value; if ($da[$s]) { continue }; $da[$s] = 1
  try { $kopf += "Stand beim Flug vom " + $m.Groups[3].Value + ": " + (Find-Stand $m.Groups[1].Value $m.Groups[2].Value $m.Groups[3].Value $root $edge) } catch { $kopf += "Stand nicht bestimmt: " + $_.Exception.Message }
}
if ($kopf) { $aus = ($kopf -join "`n") + "`n" + $aus }
$aus = $aus -replace "`r?`n", "`r`n"
if ($ziel) { [System.IO.File]::WriteAllText($ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($ziel), $aus, $utf8) } else { [Console]::Out.WriteLine($aus) }
if (-not $ok) { exit 1 }
