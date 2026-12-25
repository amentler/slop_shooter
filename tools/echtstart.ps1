# Echter Start (tools\echtstart.js): lädt das Spiel in Edge ohne Fenster, steuert es über die Entwicklerschnittstelle und lässt die
# Bildschleife in echter Zeit laufen. Dauer etwa eine halbe Minute, auf einem ausgelasteten Rechner mehrere, kein Bild.
# Der Browser muss vor dem Laden nachweislich laufend Bilder liefern (Vorprüfung in aufnahme.ps1); danach wird nichts wiederholt. Gewartet wird,
# solange es vorangeht: Die Seite meldet Schritt und gelieferte Bilder (window.ECHTSTART). Als Stillstand gilt, wenn sie 60 s lang kein Bild
# liefert oder 90 s nicht antwortet; der Bericht nennt dann, wo. Ob die Spielzeit steht, prüft echtstart.js.
# Aufruf:  powershell -ExecutionPolicy Bypass -File tools\echtstart.ps1 [-base http://localhost:8080/index.html] [-objekt]
# -objekt liefert zusätzlich info (Dauer, Bilder je Sekunde, langsamste Schritte). Eigenes Browserprofil unter <out>, wird am Ende gelöscht; beendet wird nur der selbst gestartete Browser.
param([string]$base = "http://localhost:8080/index.html", [string]$out = "", [switch]$objekt)

. (Join-Path $PSScriptRoot "aufnahme.ps1")
if (-not $out) { $out = Join-Path $PSScriptRoot "out" }
New-Item -ItemType Directory -Force $out | Out-Null
$prof = Join-Path (Resolve-Path -LiteralPath $out).Path "profil-echt-$PID-$(Get-Random)"
$titel = ""; $info = ""; $timeout = $false; $uhr = [Diagnostics.Stopwatch]::StartNew(); $stand = $null; $schritt = "Browser starten"
function Get-Wert([string]$js, [int]$frist = 90000) {   # Wert eines Ausdrucks in der Seite; wirft, wenn sie so lange nicht antwortet
  $b.halt = New-Object Threading.CancellationTokenSource $frist
  try { $a = Send-Aufnahme $b 'Runtime.evaluate' @{ expression = $js; returnByValue = $true } | ConvertFrom-Json }
  catch { if ($b.halt.IsCancellationRequested) { throw "die Seite antwortet seit $($frist / 1000) s nicht (Endlosschleife?)" }; throw }
  if ($a.result.exceptionDetails) { throw "Skriptfehler: $($a.result.exceptionDetails.exception.description)" }
  return $a.result.result.value
}
$b = Start-Aufnahme $prof @()   # mit Grafikkarte: hier soll die echte Darstellung laufen
try {
  if ($b.warum) { throw $b.warum }
  $schritt = "Seite laden"; $b.halt = New-Object Threading.CancellationTokenSource 90000
  [void](Send-Aufnahme $b 'Emulation.setDeviceMetricsOverride' @{ width = 390; height = 844; deviceScaleFactor = 2; mobile = $true })
  $a = Send-Aufnahme $b 'Page.navigate' @{ url = $base } | ConvertFrom-Json
  if ($a.result.errorText) { throw "Seite nicht geladen: $($a.result.errorText)" }
  # Warten, bis alle Skripte gelaufen sind und das Menü steht: Auf einem ausgelasteten Rechner reicht keine feste Zeit
  for ($t = $uhr.Elapsed.TotalSeconds; $uhr.Elapsed.TotalSeconds - $t -lt 120;) {
    if (Get-Wert "document.readyState === 'complete' && !!(window.SP && SP.game && SP.ui && SP.ui.view && SP.ui.view())") { break }
    Start-Sleep -Milliseconds 250
  }
  $geladen = $uhr.Elapsed.TotalSeconds; $schritt = "Prüfung"
  $skript = [IO.File]::ReadAllText((Join-Path $PSScriptRoot "echtstart.js"), [Text.Encoding]::UTF8)
  [void](Get-Wert ("void " + $skript.TrimEnd().TrimEnd(';') + ".then(function (t) { ECHTSTART.ergebnis = t; }, function (e) { ECHTSTART.ergebnis = 'ECHTSTART FEHLER ' + (e && e.stack || e); })"))
  $marke = ""; $seit = $uhr.Elapsed.TotalSeconds
  while (-not $titel) {
    Start-Sleep -Milliseconds 500
    $stand = Get-Wert "JSON.stringify(ECHTSTART)" | ConvertFrom-Json
    if ($stand.ergebnis) { $titel = [string]$stand.ergebnis; break }
    if ("$($stand.bilder)" -ne $marke) { $marke = "$($stand.bilder)"; $seit = $uhr.Elapsed.TotalSeconds }
    if ($uhr.Elapsed.TotalSeconds - $seit -gt 60) { throw "seit 60 s liefert der Browser der Seite keine Bilder (requestAnimationFrame), ihre Skripte antworten noch" }
    if ($uhr.Elapsed.TotalSeconds - $geladen -gt 600) { throw "nach 600 s nicht fertig" }
  }
} catch {
  $timeout = $true; $titel = "ECHTSTART ohne Ergebnis: " + $_.Exception.Message + " (nach $([int]$uhr.Elapsed.TotalSeconds) s, "
  if ($stand) { $titel += "zuletzt gemeldet: Schritt $($stand.nr) '$($stand.schritt)', $($stand.bilder) Bilder)" } else { $titel += "beim Schritt '$schritt')" }
  $b.warum = $titel   # Der Browser antwortet nicht mehr zuverlässig: gleich hart beenden
}
finally {
  if ($b.verworfen.Count) { $titel += " (" + ($b.verworfen -join "; ") + ")" }   # gehört sichtbar ins Ergebnis
  if ($stand) {
    $dauer = $uhr.Elapsed.TotalSeconds; $lang = @($stand.weg | Sort-Object { -$_[1] } | Select-Object -First 3 | ForEach-Object { "$($_[0]) $([Math]::Round($_[1] / 1000, 1)) s/$($_[2]) Bilder" }) -join ", "
    $info = "Laden {0:n0} s, Flüge {1:n0} s, {2:n0} Bilder je Sekunde; am längsten: {3}" -f $geladen, ($dauer - $geladen), ($stand.bilder / [Math]::Max(1, $dauer - $geladen)), $lang
  }
  Stop-Aufnahme $b
  for ($i = 0; $i -lt 8 -and (Test-Path -LiteralPath $prof); $i++) { try { Remove-Item -LiteralPath $prof -Recurse -Force -Confirm:$false -ErrorAction Stop } catch { Start-Sleep -Milliseconds 400 } }
}
if ($objekt) { [pscustomobject]@{ name = "echtstart"; url = $base; title = $titel; err = ""; console = ""; timeout = $timeout; png = ""; info = $info } } else { $titel; $info }
