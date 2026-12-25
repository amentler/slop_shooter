# Echter Start (tools\echtstart.js): lädt das Spiel in Edge ohne Fenster, steuert es über die Entwicklerschnittstelle und lässt die
# Bildschleife in echter Zeit laufen. shot.ps1 rechnet dagegen mit virtueller Zeit. Dauer etwa eine halbe Minute, kein Bild.
# Aufruf:  powershell -ExecutionPolicy Bypass -File tools\echtstart.ps1 [-base http://localhost:8080/index.html] [-objekt]
# Eigenes Browserprofil unter <out>, wird am Ende gelöscht; beendet wird nur der selbst gestartete Browser.
param([string]$base = "http://localhost:8080/index.html", [string]$out = "", [switch]$objekt)

$edge = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
if (-not (Test-Path -LiteralPath $edge)) { throw "Edge nicht gefunden: $edge" }
if (-not $out) { $out = Join-Path $PSScriptRoot "out" }
New-Item -ItemType Directory -Force $out | Out-Null
$marke = "profil-echt-$PID-$(Get-Random)"
$prof = Join-Path (Resolve-Path -LiteralPath $out).Path $marke
$titel = ""; $timeout = $false; $ws = $null
$p = Start-Process -FilePath $edge -PassThru -ArgumentList @("--headless=new", "--mute-audio", "--no-first-run", "--remote-debugging-port=0", "--user-data-dir=`"$prof`"", "--window-size=390,844", "about:blank")
try {
  # Port 0: Edge sucht sich einen freien und schreibt ihn ins Profil
  $datei = Join-Path $prof "DevToolsActivePort"; $seite = $null
  for ($i = 0; $i -lt 60 -and -not $seite; $i++) {
    Start-Sleep -Milliseconds 500
    try { $port = [IO.File]::ReadAllLines($datei)[0]; $seite = (Invoke-RestMethod "http://localhost:$port/json" -TimeoutSec 3) | Where-Object { $_.type -eq 'page' } | Select-Object -First 1 } catch { }
  }
  if (-not $seite) { throw "Browser antwortet nicht" }
  $ws = New-Object Net.WebSockets.ClientWebSocket
  $halt = New-Object Threading.CancellationTokenSource 330000   # echtstart.js gibt sich für alle Flüge höchstens 240 s; davor Laden bis 60 s
  $ws.ConnectAsync([Uri]$seite.webSocketDebuggerUrl, $halt.Token).Wait()
  $script:nr = 0; $puffer = New-Object byte[] 65536
  function Send-Befehl([string]$methode, $werte) {
    $script:nr++
    $text = @{ id = $script:nr; method = $methode; params = $werte } | ConvertTo-Json -Depth 6 -Compress
    $ws.SendAsync((New-Object ArraySegment[byte] (, [Text.Encoding]::UTF8.GetBytes($text))), 'Text', $true, $halt.Token).Wait()
    # GetResult statt Result: PowerShell verschluckt bei Result den Abbruch nach Ablauf der Frist, und die Schleife liefe endlos
    while ($true) {
      $strom = New-Object IO.MemoryStream
      do { $r = $ws.ReceiveAsync((New-Object ArraySegment[byte] (, $puffer)), $halt.Token).GetAwaiter().GetResult(); $strom.Write($puffer, 0, $r.Count) } while (-not $r.EndOfMessage)
      $antwort = [Text.Encoding]::UTF8.GetString($strom.ToArray()) | ConvertFrom-Json
      if ($antwort.id -eq $script:nr) { return $antwort.result }
    }
  }
  [void](Send-Befehl 'Emulation.setDeviceMetricsOverride' @{ width = 390; height = 844; deviceScaleFactor = 2; mobile = $true })
  [void](Send-Befehl 'Page.navigate' @{ url = $base })
  # Warten, bis alle Skripte gelaufen sind und das Menü steht (höchstens 60 s): Auf einem ausgelasteten Rechner reicht keine feste Zeit
  for ($i = 0; $i -lt 240; $i++) {
    Start-Sleep -Milliseconds 250
    $da = Send-Befehl "Runtime.evaluate" @{ expression = "document.readyState === 'complete' && location.protocol !== 'about:' && !!(window.SP && SP.game && SP.ui && SP.ui.view && SP.ui.view())"; returnByValue = $true }
    if ($da.result.value -eq $true) { break }
  }
  $e = Send-Befehl 'Runtime.evaluate' @{ expression = [IO.File]::ReadAllText((Join-Path $PSScriptRoot "echtstart.js"), [Text.Encoding]::UTF8); awaitPromise = $true; returnByValue = $true }
  $titel = $(if ($e.exceptionDetails) { "ECHTSTART FEHLER " + $e.exceptionDetails.exception.description } else { [string]$e.result.value })
} catch { $timeout = $true; $titel = "ECHTSTART ohne Ergebnis: " + $_.Exception.Message }
finally {
  if ($ws) { $ws.Dispose() }
  if (-not $p.HasExited) { Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue }
  Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" | Where-Object { $_.CommandLine -like "*$marke*" } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
  for ($i = 0; $i -lt 8 -and (Test-Path -LiteralPath $prof); $i++) { try { Remove-Item -LiteralPath $prof -Recurse -Force -Confirm:$false -ErrorAction Stop } catch { Start-Sleep -Milliseconds 400 } }
}
if ($objekt) { [pscustomobject]@{ name = "echtstart"; url = $base; title = $titel; err = ""; console = ""; timeout = $timeout; png = "" } } else { $titel }
