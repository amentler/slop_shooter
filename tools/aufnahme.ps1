# Bildaufnahme ohne Fenster in Edge, gesteuert über die Entwicklerschnittstelle (wie echtstart.ps1). Wird eingebunden (". aufnahme.ps1"):
#   $b = Start-Aufnahme <Profilordner> [Schalter]               startet einen Browser; er taugt für beliebig viele Bilder nacheinander
#   $grund = Save-Aufnahme $b <Adresse> "520,900" <Datei.png> 1500   leer = Bild liegt vor, sonst der Grund; danach neuen Browser starten
#   Stop-Aufnahme $b                                            beendet genau diesen Browser
# Warum nicht --screenshot mit --virtual-time-budget (gemessen am 25.12.2026, Edge 159):
#   - 6 von 62 Aufrufen blieben stehen, unabhängig von der Ansicht: Die Seite war geladen und ihre virtuelle Zeit verbraucht, aber Edge bekam das
#     letzte Bild nicht mehr und wartete ohne Ende. Vorher stockte der Browser meist einige Sekunden; warum, ist nicht geklärt.
#   - Jedes Bild startete einen eigenen Browser. Bis zur ersten Anfrage an den Server vergehen dabei 5 s, auf einem ausgelasteten Rechner bis zu
#     57 s, auch bei einer leeren Seite. Eine Frist von 45 s bricht dann gesunde Läufe ab.
# Hier läuft die Seite in echter Zeit, und ein Start reicht für alle Bilder. Aufgenommen wird erst, wenn die Seite nach dem Laden $budget ms
# gelaufen ist und dabei wirklich Bilder geliefert hat.

# Vorprüfung: Edge ohne Fenster bleibt nach manchem Start ohne Bilder stehen. Der erste Reiter liefert dann ein einziges Bild und nie wieder eines,
# auch nach dem Neuladen; seine Skripte und Uhren laufen weiter. Gemessen am 25.12.2026 (Edge 159): 4 von 19 Starts mit einer leeren Seite oder
# mit index.html ohne ein einziges Skript, das Spiel ist also nicht beteiligt. Deshalb muss der Reiter vor dem Laden der Seite 3 s lang laufend
# Bilder liefern, sonst wird der Browser verworfen und ein frischer gestartet, höchstens drei. Was danach stehen bleibt, ist ein Fehler.
# Mit Vorprüfung stand das Spiel in 0 von 40 Starts, und keiner wurde verworfen: Schon das Abwarten vor dem Seitenwechsel hilft.
# $b.verworfen nennt je verworfenem Start den Grund; wer den Browser benutzt, gibt das aus.
function Start-Aufnahme([string]$prof, [string[]]$schalter = @("--disable-gpu", "--disable-3d-apis", "--hide-scrollbars")) {
  $weg = @()
  for ($versuch = 1; $versuch -le 3; $versuch++) {
    $b = Start-Browser $prof $schalter
    if (-not $b.warum) {
      try {
        $b.halt = New-Object Threading.CancellationTokenSource 70000
        $js = "new Promise(r => { let n = 0, erste = 0, letzte = 0; const ende = setTimeout(() => r('kein stetiger Bildlauf, ' + n + ' Bilder in 40 s'), 40000); (function z() { const t = performance.now(); if (!n || t - letzte > 1000) { n = 0; erste = t; } n++; letzte = t; if (n >= 30 && t - erste >= 3000) { clearTimeout(ende); r(''); } else requestAnimationFrame(z); })(); })"
        $a = Send-Aufnahme $b 'Runtime.evaluate' @{ expression = $js; awaitPromise = $true; returnByValue = $true } | ConvertFrom-Json
        $b.warum = [string]$a.result.result.value
      } catch { $b.warum = "Vorprüfung ohne Antwort: " + $_.Exception.Message }
    }
    if (-not $b.warum) { break }
    $weg += "Browserstart $versuch verworfen: $($b.warum)"
    if ($versuch -lt 3) { Stop-Aufnahme $b }
  }
  $b.verworfen = $weg
  return $b
}

function Start-Browser([string]$prof, [string[]]$schalter) {
  $edge = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
  $b = @{ prof = $prof; p = $null; ws = $null; halt = $null; nr = 0; warum = ""; verworfen = @() }
  $datei = Join-Path $prof "DevToolsActivePort"   # Port 0: Edge sucht sich einen freien und schreibt ihn hierher
  if (Test-Path -LiteralPath $datei) { Remove-Item -LiteralPath $datei -Force -Confirm:$false }
  # --disable-3d-apis: Ohne Grafikkarte gibt es ohnehin kein WebGL; so sagt Edge das sofort, statt sekundenlang auf den Grafikprozess zu warten
  $b.p = Start-Process -FilePath $edge -PassThru -ArgumentList (@("--headless=new", "--mute-audio", "--no-first-run", "--remote-debugging-port=0", "--user-data-dir=`"$prof`"", "--window-size=520,900") + $schalter + "about:blank")
  $seite = $null; $uhr = [Diagnostics.Stopwatch]::StartNew()
  while (-not $seite -and $uhr.Elapsed.TotalSeconds -lt 120) {   # üblich sind 5 s, auf einem ausgelasteten Rechner bis zu 60 s
    if ($b.p.HasExited) { $b.warum = "Browser beendete sich beim Start"; return $b }
    Start-Sleep -Milliseconds 250
    try { $port = [IO.File]::ReadAllLines($datei)[0]; $seite = (Invoke-RestMethod "http://localhost:$port/json" -TimeoutSec 5) | Where-Object { $_.type -eq 'page' } | Select-Object -First 1 } catch { }
  }
  if (-not $seite) { $b.warum = "Browser antwortet nicht"; return $b }
  try {
    $ws = New-Object Net.WebSockets.ClientWebSocket; $b.halt = New-Object Threading.CancellationTokenSource 30000
    [void]$ws.ConnectAsync([Uri]$seite.webSocketDebuggerUrl, $b.halt.Token).GetAwaiter().GetResult(); $b.ws = $ws
  } catch { $b.warum = "keine Verbindung zum Browser: " + $_.Exception.Message }
  return $b
}

# Antwort als Text: ConvertFrom-Json verträgt unter Windows PowerShell 5 keine Antworten in der Größe eines Bilds
function Send-Aufnahme($b, [string]$methode, $werte = @{}) {
  $b.nr++
  $text = @{ id = $b.nr; method = $methode; params = $werte } | ConvertTo-Json -Depth 6 -Compress
  [void]$b.ws.SendAsync((New-Object ArraySegment[byte] (, [Text.Encoding]::UTF8.GetBytes($text))), 'Text', $true, $b.halt.Token).GetAwaiter().GetResult()
  $puffer = New-Object byte[] 262144
  while ($true) {
    $strom = New-Object IO.MemoryStream
    do { $r = $b.ws.ReceiveAsync((New-Object ArraySegment[byte] (, $puffer)), $b.halt.Token).GetAwaiter().GetResult(); $strom.Write($puffer, 0, $r.Count) } while (-not $r.EndOfMessage -and $r.MessageType -ne 'Close')
    if ($r.MessageType -eq 'Close') { throw "Browser hat die Verbindung beendet" }
    $antwort = [Text.Encoding]::UTF8.GetString($strom.ToArray())
    if ($antwort.StartsWith('{"id":' + $b.nr + ',')) { if ($antwort.StartsWith('{"id":' + $b.nr + ',"error"')) { throw "${methode}: $antwort" }; return $antwort }
  }
}

function Save-Aufnahme($b, [string]$url, [string]$size, [string]$png, [int]$budget = 1500) {
  if ($b.warum) { return $b.warum }
  $schritt = "Laden"
  try {
    $b.halt = New-Object Threading.CancellationTokenSource 90000   # für das ganze Bild; üblich sind 3 bis 5 s
    $breite, $hoehe = $size.Split(",") | ForEach-Object { [int]$_ }
    [void](Send-Aufnahme $b 'Emulation.setDeviceMetricsOverride' @{ width = $breite; height = $hoehe; deviceScaleFactor = 1; mobile = $false })
    $a = Send-Aufnahme $b 'Page.navigate' @{ url = $url } | ConvertFrom-Json
    if ($a.result.errorText) { return "Seite nicht geladen: $($a.result.errorText)" }
    $schritt = "Warten auf die Seite"
    $js = "(async () => { while (document.readyState !== 'complete') await new Promise(r => setTimeout(r, 50)); const ende = performance.now() + $budget; let n = 0; await new Promise(r => { (function f() { if (n++ >= 30 && performance.now() >= ende) r(); else requestAnimationFrame(f); })(); }); return n; })()"
    $a = Send-Aufnahme $b 'Runtime.evaluate' @{ expression = $js; awaitPromise = $true; returnByValue = $true } | ConvertFrom-Json
    if ($a.result.exceptionDetails -or -not $a.result.result.value) { return "Seite lief nicht: $($a.result.exceptionDetails.exception.description)" }
    $schritt = "Aufnehmen"
    $bild = [regex]::Match((Send-Aufnahme $b 'Page.captureScreenshot' @{ format = 'png' }), '"data":"([^"]+)"').Groups[1].Value
    if (-not $bild) { return "Browser lieferte kein Bild" }
    $bytes = [Convert]::FromBase64String($bild)
    # Ein Bild in falscher Größe oder aus einer einzigen Farbe ist keines
    Add-Type -AssemblyName System.Drawing
    $strom = New-Object IO.MemoryStream (, $bytes); $karte = New-Object Drawing.Bitmap $strom
    try {
      if ($karte.Width -ne $breite -or $karte.Height -ne $hoehe) { return "Bild ist $($karte.Width) x $($karte.Height) statt $breite x $hoehe" }
      $erste = $karte.GetPixel(0, 0); $bunt = $false
      for ($y = 0; $y -lt $hoehe -and -not $bunt; $y += 7) { for ($x = 0; $x -lt $breite; $x += 7) { if ($karte.GetPixel($x, $y) -ne $erste) { $bunt = $true; break } } }
      if (-not $bunt) { return "Bild ist leer (eine einzige Farbe)" }
    } finally { $karte.Dispose(); $strom.Dispose() }
    [IO.File]::WriteAllBytes($png, $bytes)
    return ""
  } catch { $b.warum = "Zeit abgelaufen oder Verbindung verloren beim Schritt '$schritt': " + $_.Exception.Message; return $b.warum }
}

function Stop-Aufnahme($b) {
  if (-not $b) { return }
  $sauber = $b.p.HasExited
  if (-not $sauber -and $b.ws -and -not $b.warum) {
    try { $b.halt = New-Object Threading.CancellationTokenSource 10000; [void](Send-Aufnahme $b 'Browser.close') } catch { }
    $sauber = $b.p.WaitForExit(30000)
  }
  if ($b.ws) { $b.ws.Dispose() }
  if (-not $sauber) {
    if (-not $b.p.HasExited) { Stop-Process -Id $b.p.Id -Force -ErrorAction SilentlyContinue }
    Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" | Where-Object { $_.CommandLine -like "*$($b.prof)*" } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
    # Aus dem Profil eines abgeschossenen Browsers stellt Edge beim nächsten Start alle Seiten wieder her und lädt sie zusätzlich: weg damit
    for ($i = 0; $i -lt 8 -and (Test-Path -LiteralPath $b.prof); $i++) { try { Remove-Item -LiteralPath $b.prof -Recurse -Force -Confirm:$false -ErrorAction Stop } catch { Start-Sleep -Milliseconds 400 } }
  }
}
