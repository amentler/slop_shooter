# Bilder und Messwerte der Hintergrundwelten aus dem echten Spiel (mit Grafikkarte, eigener Server, eigenes Edge ohne Fenster).
# Aufruf:  powershell -NoProfile -ExecutionPolicy Bypass -File tools\welten\bilder.ps1 [-welten truemmer,nebel] [-wann 0.05,0.5,boss,blitz]
#   -nackt  nur die Kulisse, ohne Figuren und Anzeige
#   -groesse "390,844" -dichte 2   Fenster und Pixeldichte      -ohne   Ersatzweg ohne WebGL
# Ergebnis: tools\out\welten\<welt>-<wann>.png und je Bild eine Zeile mit Leuchtdichte und Kontrast; reihe.png zeigt alle nebeneinander.
param([string]$welten = "truemmer,nebel,zitadelle", [string]$wann = "0.05,0.5,boss", [string]$groesse = "390,844", [double]$dichte = 2, [switch]$ohne, [switch]$nackt, [string]$zusatz = "", [int]$port = 8340)
$ErrorActionPreference = "Stop"; [Console]::OutputEncoding = New-Object Text.UTF8Encoding($false)
$root = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot "..\..")).TrimEnd('\'); $out = Join-Path $root "tools\out\welten"; New-Item -ItemType Directory -Force $out | Out-Null
Add-Type -AssemblyName System.Web.Extensions; Add-Type -AssemblyName System.Drawing
$json = New-Object System.Web.Script.Serialization.JavaScriptSerializer; $json.MaxJsonLength = [int]::MaxValue
while ($true) { try { $l = New-Object Net.Sockets.TcpListener([Net.IPAddress]::Loopback, $port); $l.Start(); $l.Stop(); break } catch { $port++ } }
$server = Start-Process powershell -ArgumentList @("-NoProfile", "-ExecutionPolicy", "Bypass", "-File", "`"$root\serve.ps1`"", "-Port", "$port") -WindowStyle Hidden -PassThru
$prof = Join-Path $out ("profil" + $PID); $dbg = $port + 1000; $B, $H = $groesse.Split(',')
$browser = Start-Process "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" -ArgumentList @("--headless=new", "--no-first-run", "--remote-debugging-port=$dbg", "--remote-allow-origins=*", "--user-data-dir=`"$prof`"", "--window-size=$groesse", "--mute-audio", "about:blank") -PassThru
$script:id = 0; $buf = New-Object byte[] 1048576
function Send-Cdp([string]$m, $p = @{}) {
  $script:id++; $ich = $script:id; $x = [Text.Encoding]::UTF8.GetBytes($json.Serialize(@{ id = $ich; method = $m; params = $p }))
  $ws.SendAsync((New-Object ArraySegment[byte] -ArgumentList @(, $x)), 'Text', $true, [Threading.CancellationToken]::None).Wait()
  while ($true) {
    $ms = New-Object IO.MemoryStream
    do { $t = $ws.ReceiveAsync((New-Object ArraySegment[byte] -ArgumentList @(, $buf)), [Threading.CancellationToken]::None); if (-not $t.Wait(240000)) { throw "Zeit: $m" }; $ms.Write($buf, 0, $t.Result.Count) } while (-not $t.Result.EndOfMessage)
    $r = $json.DeserializeObject([Text.Encoding]::UTF8.GetString($ms.ToArray())); if ($r.ContainsKey("id") -and $r.id -eq $ich) { if ($r.ContainsKey("error")) { throw $r.error.message }; return $r.result }
  }
}
function Invoke-Seite([string]$js) { $r = Send-Cdp "Runtime.evaluate" @{ expression = "Promise.resolve($js).then(function (x) { return JSON.stringify(x); })"; awaitPromise = $true; returnByValue = $true }; if ($r.ContainsKey("exceptionDetails")) { throw "Seite: $($r.exceptionDetails.exception.description)" }; return $r.result.value }
$dateien = @()
try {
  $ziel = $null; for ($i = 0; $i -lt 60 -and -not $ziel; $i++) { Start-Sleep -Milliseconds 250; try { $ziel = @((Invoke-RestMethod "http://127.0.0.1:$dbg/json" -TimeoutSec 2) | Where-Object { $_.type -eq "page" })[0].webSocketDebuggerUrl } catch { } }
  $ws = New-Object Net.WebSockets.ClientWebSocket; $ws.ConnectAsync([Uri]$ziel, [Threading.CancellationToken]::None).Wait()
  $null = Send-Cdp "Page.enable"; $null = Send-Cdp "Emulation.setDeviceMetricsOverride" @{ width = [int]$B; height = [int]$H; deviceScaleFactor = $dichte; mobile = $false }
  $null = Send-Cdp "Page.addScriptToEvaluateOnNewDocument" @{ source = [IO.File]::ReadAllText((Join-Path $PSScriptRoot "schau.js"), [Text.Encoding]::UTF8) }
  foreach ($w in $welten.Split(',')) { foreach ($z in $wann.Split(',')) {
    $null = Send-Cdp "Page.navigate" @{ url = "http://localhost:$port/index.html?ship=aegis&mods=blase_streu:2,welle$zusatz" }
    for ($i = 0; $i -lt 100; $i++) { Start-Sleep -Milliseconds 120; try { if ((Invoke-Seite "document.readyState === 'complete' && location.search.length > 1 && !!window.SCHAU && !!SP.save") -eq "true") { break } } catch { } }
    if ($ohne) { $null = Invoke-Seite "SP.gfx.leucht.webgl(false)" }
    $a = $(if ($z -eq "boss") { "'boss'" } elseif ($z -eq "blitz") { "0.6, true" } else { $z })
    "{0,-10} {1,-6} {2}" -f $w, $z, (Invoke-Seite "SCHAU('$w', $a)")
    $f = Invoke-Seite "document.getElementById('err').textContent"; if ($f -ne '""') { "FEHLERLEISTE $f" }
    if ($nackt) { $null = Invoke-Seite "['cv','leucht','hud'].forEach(function (i) { const e = document.getElementById(i); if (e) e.style.visibility = 'hidden'; })" }
    Start-Sleep -Milliseconds 700; $d = Join-Path $out "$w-$z$(if ($ohne) { '-ohne' })$(if ([int]$B -gt 700) { '-pc' }).png"; $dateien += $d
    [IO.File]::WriteAllBytes($d, [Convert]::FromBase64String((Send-Cdp "Page.captureScreenshot").data))
  } }
  $n = $dateien.Count; $bb = [int]([int]$B * 0.92); $hh = [int]([int]$H * 0.92); $r = New-Object Drawing.Bitmap (($bb + 6) * $n), $hh; $gr = [Drawing.Graphics]::FromImage($r); $gr.InterpolationMode = 'HighQualityBicubic'
  for ($i = 0; $i -lt $n; $i++) { $q = [Drawing.Image]::FromFile($dateien[$i]); $gr.DrawImage($q, $i * ($bb + 6), 0, $bb, $hh); $q.Dispose() }
  $r.Save((Join-Path $out "reihe.png")); $gr.Dispose(); $r.Dispose()
} finally {
  if ($ws) { try { $null = Send-Cdp "Browser.close" } catch { } }; Start-Sleep -Milliseconds 700
  if (-not $browser.HasExited) { Stop-Process -Id $browser.Id -Force }; if (-not $server.HasExited) { Stop-Process -Id $server.Id -Force }
  for ($i = 0; $i -lt 6 -and (Test-Path -LiteralPath $prof); $i++) { try { Remove-Item -LiteralPath $prof -Recurse -Force -Confirm:$false -ErrorAction Stop } catch { Start-Sleep -Milliseconds 400 } }
}
