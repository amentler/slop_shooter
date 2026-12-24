# Lädt das Spiel ohne Fenster in Edge, macht ein Bild und meldet Seitentitel, Fehlerleiste und Konsolenfehler.
# Aufruf:  powershell -ExecutionPolicy Bypass -File tools\shot.ps1 -name werkstatt -query "?view=werkstatt" [-size "900,1400"] [-port 8080]
#   -name      Name der Ausgabedateien (<name>.png, <name>.dom, <name>.log)
#   -query     alles hinter der Adresse, z. B. "?test=0&sim=300&god=2&seed=1"
#   -size      Fenstergröße "Breite,Höhe"
#   -port      Port des lokalen Servers (serve.ps1); gilt nur, wenn -base fehlt
#   -base      Adresse der Seite, z. B. "file:///C:/…/index.html" oder "http://localhost:8080/.claude/worktrees/<name>/index.html"
#              (serve.ps1 liefert index.html nur im Wurzelordner von selbst); Vorgabe http://localhost:<port>/
#   -out       Ausgabeordner; Vorgabe tools\out (steht in .gitignore)
#   -budget    virtuelle Zeit in ms, die die Seite nach dem Laden weiterläuft
#   -ohneBild  nur Titel und Fehler, kein Bild (halbe Laufzeit)
#   -nurBild   nur das Bild, kein Titel und keine Fehler (Gegenstück zu -ohneBild, siehe pruefen.ps1)
#   -profilBehalten  das Browserprofil am Ende nicht löschen (für mehrere Aufrufe hintereinander, siehe pruefen.ps1)
#   -objekt    Ergebnis als Objekt (name, url, title, err, console, timeout, png) statt als Textzeile
# Jedes Bildschirmfoto hält den Bildschirm des Rechners für einen Moment wach (Edge fordert ihn während der Aufnahme an) und setzt
# damit die Frist bis zum Ausschalten zurück; --dump-dom und Ton tun das nicht. Bilder deshalb sparsam und am Stück aufnehmen.
# Alle Aufrufe teilen sich ein Browserprofil (<out>\profil). Deshalb nicht zwei Aufrufe gleichzeitig mit demselben -out.
param([string]$name = "shot", [string]$query = "", [string]$size = "520,900", [int]$port = 8080, [string]$base = "",
      [string]$out = "", [int]$budget = 1500, [switch]$ohneBild, [switch]$nurBild, [switch]$profilBehalten, [switch]$objekt)

$edge = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
if (-not (Test-Path -LiteralPath $edge)) { throw "Edge nicht gefunden: $edge" }
if (-not $out) { $out = Join-Path $PSScriptRoot "out" }
if (-not $base) { $base = "http://localhost:$port/" }
New-Item -ItemType Directory -Force $out | Out-Null
$out = (Resolve-Path -LiteralPath $out).Path

$png = Join-Path $out ($name + ".png")
$log = Join-Path $out ($name + ".log")
$domf = Join-Path $out ($name + ".dom")
$prof = Join-Path $out "profil"
$url = $base + $query
foreach ($f in @($png, $log, $domf)) { if (Test-Path -LiteralPath $f) { Remove-Item -LiteralPath $f -Force -Confirm:$false } }

$common = @("--headless=new", "--disable-gpu", "--no-first-run", "--user-data-dir=`"$prof`"", "--window-size=$size", "--virtual-time-budget=$budget")
$timeout = $false
if (-not $ohneBild) {
  $p = Start-Process -FilePath $edge -ArgumentList ($common + @("--screenshot=`"$png`"", "`"$url`"")) -PassThru
  # Üblich sind 5 bis 20 s. Bleibt Edge hängen, hilft nur ein neuer Versuch (pruefen.ps1 wiederholt)
  if (-not $p.WaitForExit(45000)) { Stop-Process -Id $p.Id -Force; $timeout = $true }
}
if (-not $nurBild) {
  $p = Start-Process -FilePath $edge -ArgumentList ($common + @("--enable-logging=stderr", "--dump-dom", "`"$url`"")) -RedirectStandardError $log -RedirectStandardOutput $domf -PassThru
  # Der Selbsttest rechnet auf einem ausgelasteten Rechner rund zwei Minuten
  if (-not $p.WaitForExit(360000)) { Stop-Process -Id $p.Id -Force; $timeout = $true }
}

$dom = ""
if (Test-Path -LiteralPath $domf) { $dom = [string](Get-Content -LiteralPath $domf -Raw -Encoding UTF8) }
$title = [System.Net.WebUtility]::HtmlDecode([regex]::Match($dom, '(?s)<title>(.*?)</title>').Groups[1].Value)
$err = [System.Net.WebUtility]::HtmlDecode([regex]::Match($dom, '(?s)<div id="err"[^>]*>(.*?)</div>').Groups[1].Value)
$con = ""
if (Test-Path -LiteralPath $log) {
  $con = (Select-String -LiteralPath $log -Pattern "Uncaught|SyntaxError" | Select-Object -First 3 | ForEach-Object { ($_.Line -replace '^.*?CONSOLE:\d+\] ', '') }) -join " ## "
}

if (-not $profilBehalten -and (Test-Path -LiteralPath $prof)) {
  # Edge gibt das Profil manchmal erst kurz nach dem Ende frei
  for ($i = 0; $i -lt 5 -and (Test-Path -LiteralPath $prof); $i++) {
    try { Remove-Item -LiteralPath $prof -Recurse -Force -Confirm:$false -ErrorAction Stop } catch { Start-Sleep -Milliseconds 400 }
  }
}

if ($objekt) {
  [pscustomobject]@{ name = $name; url = $url; title = $title; err = $err; console = $con; timeout = $timeout; png = $(if ($ohneBild) { "" } else { $png }) }
} else {
  "${name}: title=[$title] err=[$err] console=[$con]" + $(if ($timeout) { " TIMEOUT" } else { "" })
}
