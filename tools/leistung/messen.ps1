# Leistungsmessung mit festen Szenen (ARCHITEKTUR.md 2.12). Vergleicht zwei Stände abwechselnd im selben Lauf, damit fremde Last auf
# dem Rechner beide gleich trifft. Steuert Edge ohne Fenster über das DevTools-Protokoll: Handybild, Pixeldichte, CPU-Drosselung.
# Aufruf:  powershell -NoProfile -ExecutionPolicy Bypass -File tools\leistung\messen.ps1 [-vorher main] [-runden 3] [-drossel 4]
#   -vorher    Git-Stand, gegen den verglichen wird (leer = nur die Arbeitskopie messen)
#   -runden    Durchgänge je Szene und Stand; ausgegeben wird der Median der Durchgänge
#   -drossel   CPU-Drosselung (4 = etwa ein Mittelklassehandy)        -dichte  Pixeldichte (3)      -groesse "390,844"
#   -szenen    nur diese Szenen, durch Komma getrennt                 -bilder  Bilder je Durchgang (300)
#   -teile     Komma-Liste aus: zahl (Zähler), zeit (Logik/Zeichnen), live (echte Bildrate), speicher (neue Objekte), bild (Standbilder), schichten (Zeichenzeit ohne je eine Schicht), profil (Rechenzeit je Funktion)
#   -mission   Flugszenen in dieser Mission (0..5) statt in ihrer eigenen, z. B. für die Hintergrundwelten
#   -q         zu -skript: andere Adresszeile, z. B. "?credits=9000" für die Menüs
#   -geste     zu -skript: gilt als echte Berührung, der Ton darf anlaufen
#   -skript    statt der Szenen diese JS-Datei (ein Ausdruck, auch ein Promise) in der geladenen Seite auswerten: für Einzelversuche
#   -mods      Bewaffnung im Flug ("id:stufe,…"), z. B. "blase_streu:10,blase_streu:10,blase_streu:10,blase_streu:10,blase_streu:10"
#   -software  ohne Grafikkarte: die Zeichenzeit enthält dann das Füllen aller Flächen (strenger als jedes Handy)
# Ergebnis: Tabelle in der Ausgabe, Rohwerte und Standbilder unter tools\out\leistung\.
param([string]$vorher = "main", [int]$runden = 3, [double]$drossel = 4, [double]$dichte = 3, [string]$groesse = "390,844", [int]$bilder = 300,
      [string]$szenen = "", [string]$teile = "zahl,zeit,live,speicher", [switch]$software, [int]$port = 8260, [string]$skript = "", [string]$q = "", [switch]$geste, [string]$mods = "explosiv:3,blase_licht_streu:3,blase_flamme_kanone:3,blase_kanone_gewehr_streu:3,strahl_licht_streu:3", [string]$mission = "")
$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = New-Object Text.UTF8Encoding($false)
$root = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot "..\..")).TrimEnd('\')
$out = Join-Path $root "tools\out\leistung"
New-Item -ItemType Directory -Force $out | Out-Null
Add-Type -AssemblyName System.Web.Extensions
$json = New-Object System.Web.Script.Serialization.JavaScriptSerializer
$json.MaxJsonLength = [int]::MaxValue; $json.RecursionLimit = 5000
$teil = $teile.Split(','); $B, $H = $groesse.Split(',')

# --- Stand „vorher" auspacken (liegt unter tools\out und wird vom selben Server ausgeliefert) ---
$staende = [ordered]@{}
if ($vorher) {
  $alt = Join-Path $out "vorher"
  if (Test-Path -LiteralPath $alt) { Remove-Item -LiteralPath $alt -Recurse -Force -Confirm:$false }
  New-Item -ItemType Directory -Force $alt | Out-Null
  $zip = Join-Path $out "vorher.zip"
  & git -C $root archive --format=zip -o $zip $vorher index.html css js
  if ($LASTEXITCODE) { throw "Stand $vorher nicht gefunden" }
  Expand-Archive -LiteralPath $zip -DestinationPath $alt -Force
  $staende["vorher"] = "tools/out/leistung/vorher/index.html"
}
$staende["nachher"] = "index.html"

while ($true) { try { $l = New-Object Net.Sockets.TcpListener([Net.IPAddress]::Loopback, $port); $l.Start(); $l.Stop(); break } catch { $port++ } }
$server = Start-Process powershell -ArgumentList @("-NoProfile", "-ExecutionPolicy", "Bypass", "-File", "`"$(Join-Path $root 'serve.ps1')`"", "-Port", "$port") -WindowStyle Hidden -PassThru
$prof = Join-Path $out ("profil" + $PID)
$edge = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
$dbg = $port + 1000
$arg = @("--headless=new", "--no-first-run", "--remote-debugging-port=$dbg", "--remote-allow-origins=*", "--user-data-dir=`"$prof`"", "--window-size=$groesse", "--mute-audio", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-features=CalculateNativeWinOcclusion", "about:blank")
if ($software) { $arg = @("--disable-gpu") + $arg }
$browser = Start-Process -FilePath $edge -ArgumentList $arg -PassThru

$script:id = 0; $script:ws = $null
$buf = New-Object byte[] 1048576
function Send-Cdp([string]$m, $p = @{}) {
  $script:id++; $ich = $script:id
  $b = [Text.Encoding]::UTF8.GetBytes($json.Serialize(@{ id = $ich; method = $m; params = $p }))
  $script:ws.SendAsync((New-Object ArraySegment[byte] -ArgumentList @(, $b)), 'Text', $true, [Threading.CancellationToken]::None).Wait()
  while ($true) {
    $ms = New-Object IO.MemoryStream
    do {
      $t = $script:ws.ReceiveAsync((New-Object ArraySegment[byte] -ArgumentList @(, $buf)), [Threading.CancellationToken]::None)
      if (-not $t.Wait(240000)) { throw "Zeitüberschreitung: $m" }
      $ms.Write($buf, 0, $t.Result.Count)
    } while (-not $t.Result.EndOfMessage)
    $r = $json.DeserializeObject([Text.Encoding]::UTF8.GetString($ms.ToArray()))
    if ($r.ContainsKey("id") -and $r.id -eq $ich) { if ($r.ContainsKey("error")) { throw "$m : $($r.error.message)" }; return $r.result }
  }
}
function Invoke-Seite([string]$js) {
  $r = Send-Cdp "Runtime.evaluate" @{ expression = "Promise.resolve($js).then(function (x) { return JSON.stringify(x); })"; awaitPromise = $true; userGesture = [bool]$geste; returnByValue = $true }
  if ($r.ContainsKey("exceptionDetails")) { throw "Fehler in der Seite: $($r.exceptionDetails.exception.description)" }
  return $json.DeserializeObject($r.result.value)
}
$szenenJs = [IO.File]::ReadAllText((Join-Path $PSScriptRoot "messung.js"), [Text.Encoding]::UTF8)
$waffen = "?test=5&ship=aegis&mods=$mods&seed=1$(if ($mission) { "&mission=$mission" })"
$menue = "?ship=aegis&ships=corsair,phantom&mods=explosiv:3,blase_licht_streu:3,blase_flamme_kanone:3,laser,blase_streu:2,welle_drohne&ups=3&credits=9000"
function Open-Seite([string]$pfad, [string]$q) {
  $null = Send-Cdp "Emulation.setCPUThrottlingRate" @{ rate = 1 }
  $null = Send-Cdp "Page.navigate" @{ url = "http://localhost:$port/$pfad$q" }
  for ($i = 0; $i -lt 200; $i++) {
    Start-Sleep -Milliseconds 100
    try { if (Invoke-Seite "document.readyState === 'complete' && !!window.MESS && location.search.length > 1 && !!(window.SP && SP.save && SP.gfx.render)") { break } } catch { }
  }
  $f = Invoke-Seite "document.getElementById('err').textContent"
  if ($f) { throw "Fehlerleiste: $f" }
  $null = Send-Cdp "HeapProfiler.collectGarbage"
  $null = Send-Cdp "Emulation.setCPUThrottlingRate" @{ rate = $drossel }
}
function Show-Profil($p, [int]$n) {
  $z = @{}; $alle = 0
  foreach ($k in $p.nodes) { $alle += $k.hitCount; $z["$($k.callFrame.functionName) $(($k.callFrame.url -split "/")[-1]):$($k.callFrame.lineNumber + 1)"] += $k.hitCount }
  $z.GetEnumerator() | Sort-Object Value -Descending | Select-Object -First $n | ForEach-Object { "    {0,5:0.0} %  {1}" -f (100 * $_.Value / $alle), $_.Key }
}
function Get-Median($a) { $s = @($a | Sort-Object); return $s[[Math]::Floor(($s.Count - 1) / 2)] }
function Join-Werte($liste, [string]$feld) { return (0..2 | ForEach-Object { $i = $_; "{0:0.0}" -f [double](Get-Median @($liste | ForEach-Object { [double]$_[$feld][$i] })) }) -join " / " }

$flug = @("explosionen-10", "explosionen-20", "explosionen-40", "welle-m6", "boss-5waffen", "20-tode", "gelaende-m5"); $menues = @("werkstatt", "hangar")
if (-not $vorher) { $flug += @("gasse-m7", "boss-m7", "sturm-m8", "boss-m8", "jagd-m9", "boss-m9", "takt-m10", "boss-m10") }   # ältere Stände kennen diese Missionen nicht
if ($szenen) { $w = $szenen.Split(','); $flug = @($flug | Where-Object { $w -contains $_ }); $menues = @($menues | Where-Object { $w -contains $_ }) }
$roh = [ordered]@{}
try {
  $ziel = $null
  for ($i = 0; $i -lt 60 -and -not $ziel; $i++) { Start-Sleep -Milliseconds 250; try { $ziel = @((Invoke-RestMethod "http://127.0.0.1:$dbg/json" -TimeoutSec 2) | Where-Object { $_.type -eq "page" })[0].webSocketDebuggerUrl } catch { } }
  $script:ws = New-Object Net.WebSockets.ClientWebSocket
  $script:ws.ConnectAsync([Uri]$ziel, [Threading.CancellationToken]::None).Wait()
  $null = Send-Cdp "Page.enable"
  $null = Send-Cdp "Emulation.setDeviceMetricsOverride" @{ width = [int]$B; height = [int]$H; deviceScaleFactor = $dichte; mobile = $true }
  $null = Send-Cdp "Page.addScriptToEvaluateOnNewDocument" @{ source = $szenenJs }
  "Messung: $groesse, Dichte $dichte, CPU ${drossel}fach gedrosselt, $runden Durchgänge zu $bilder Bildern, $(if ($software) { 'ohne Grafikkarte' } else { 'mit Grafikkarte' }). Zeiten in ms: Median / 95. / 99. Perzentil."
  if ($skript) {
    foreach ($st in $staende.Keys) {
      Open-Seite $staende[$st] $(if ($q) { $q } else { $waffen })
      if ($teile -eq "profil") { $null = Send-Cdp "Profiler.enable"; $null = Send-Cdp "Profiler.start" }
      "${st}: " + $json.Serialize((Invoke-Seite ("(" + [IO.File]::ReadAllText($skript, [Text.Encoding]::UTF8) + ")")))
      if ($teile -eq "profil") { Show-Profil (Send-Cdp "Profiler.stop").profile 30 }
    }
    return
  }
  foreach ($sz in $flug) {
    $e = @{}; foreach ($st in $staende.Keys) { $e[$st] = @{ zeit = @(); live = @() } }
    foreach ($st in $staende.Keys) {
      if ($teil -contains "zahl") { Open-Seite $staende[$st] $waffen; $e[$st].zahl = Invoke-Seite "MESS.flug('$sz', $bilder, true)" }
      if ($teil -contains "speicher") {
        Open-Seite $staende[$st] $waffen; $null = Send-Cdp "Emulation.setCPUThrottlingRate" @{ rate = 1 }
        $null = Invoke-Seite "MESS.flug('$sz', 2)"
        $null = Send-Cdp "HeapProfiler.startSampling" @{ samplingInterval = 2048; includeObjectsCollectedByMajorGC = $true; includeObjectsCollectedByMinorGC = $true }
        $null = Invoke-Seite "MESS.flug('$sz', $bilder)"
        $p = Send-Cdp "HeapProfiler.stopSampling"
        $summe = 0.0; $wer = @{}; $stapel = New-Object Collections.Stack; $stapel.Push($p.profile.head)
        while ($stapel.Count) { $k = $stapel.Pop(); $f = $k.callFrame.functionName; if ($k.callFrame.url -notmatch '^$|MESS') { $summe += $k.selfSize; $wer[$f] += $k.selfSize }; foreach ($c in $k.children) { $stapel.Push($c) } }
        $e[$st].speicher = $summe / $bilder / 1024
        $e[$st].speicherWer = (($wer.GetEnumerator() | Sort-Object Value -Descending | Select-Object -First 8 | ForEach-Object { "$($_.Key) {0:0.0}" -f ($_.Value / $bilder / 1024) }) -join ", ")
      }
      if ($teil -contains "bild") {
        Open-Seite $staende[$st] $waffen; $null = Send-Cdp "Emulation.setCPUThrottlingRate" @{ rate = 1 }
        foreach ($n in 40, 118) { $r = Invoke-Seite "MESS.bild('$sz', $n)"; [IO.File]::WriteAllBytes((Join-Path $out "$sz-$n-$st.png"), [Convert]::FromBase64String($r.bild.Substring(22))); "  Bild $sz-$n-$st  $($r.ende)" }
      }
      if ($teil -contains "schichten") {
        $w = [ordered]@{}; foreach ($o in "alles", "teilchen", "leuchtscheiben", "ringe", "rauch", "bloom", "zahlen") { $w[$o] = @() }
        for ($r = 0; $r -lt $runden; $r++) { foreach ($o in @($w.Keys)) { Open-Seite $staende[$st] $waffen; $w[$o] += , (Invoke-Seite "MESS.flug('$sz', $bilder, false, false, '$o')") } }
        foreach ($o in $w.Keys) { "  {0,-8} ohne {1,-16} Zeichnen {2}" -f $st, $(if ($o -eq "alles") { "(alles an)" } else { $o }), (Join-Werte $w[$o] "zeichnen") }
      }
      if ($teil -contains "profil") {
        Open-Seite $staende[$st] $waffen; $null = Send-Cdp "Profiler.enable"; $null = Send-Cdp "Profiler.setSamplingInterval" @{ interval = 200 }; $null = Send-Cdp "Profiler.start"
        $null = Invoke-Seite "MESS.flug('$sz', $bilder, false, $(if ($software) { 'true' } else { 'false' }))"
        $p = (Send-Cdp "Profiler.stop").profile; $z = @{}; $alle = 0
        foreach ($k in $p.nodes) { $alle += $k.hitCount; $z["$($k.callFrame.functionName) $(($k.callFrame.url -split '/')[-1]):$($k.callFrame.lineNumber + 1)"] += $k.hitCount }
        "  Rechenzeit $sz ${st}:"; $z.GetEnumerator() | Sort-Object Value -Descending | Select-Object -First 22 | ForEach-Object { "    {0,5:0.0} %  {1}" -f (100 * $_.Value / $alle), $_.Key }
      }
    }
    for ($r = 0; $r -lt $runden; $r++) {
      $folge = @($staende.Keys); if ($r % 2) { [array]::Reverse($folge) }
      foreach ($st in $folge) {
        if ($teil -contains "zeit") { Open-Seite $staende[$st] $waffen; $e[$st].zeit += , (Invoke-Seite "MESS.flug('$sz', $bilder, false, $(if ($software) { 'true' } else { 'false' }))") }
        if ($teil -contains "live") { Open-Seite $staende[$st] $waffen; $e[$st].live += , (Invoke-Seite "MESS.live('$sz', 5000)") }
      }
    }
    "== $sz"
    foreach ($st in $staende.Keys) {
      $x = $e[$st]
      if ($x.zeit.Count) { "  {0,-8} Logik {1} · Zeichnen {2} · Anzeige {3} · Bild {4}" -f $st, (Join-Werte $x.zeit "logik"), (Join-Werte $x.zeit "zeichnen"), (Join-Werte $x.zeit "anzeige"), (Join-Werte $x.zeit "bild") }
      if ($x.live.Count) { "  {0,-8} Echtzeit: Bildabstand {1} · Rechenzeit {2} · {3:0.0} Bilder/s · Spielzeit x{4:0.00} · Stufe {5}" -f $st, (Join-Werte $x.live "abstand"), (Join-Werte $x.live "js"), (Get-Median @($x.live | ForEach-Object { [double]$_.fps })), (Get-Median @($x.live | ForEach-Object { [double]$_.spielzeit })), (($x.live | ForEach-Object { $_.stufe }) -join ',') }
      if ($x.zahl) { $n = $x.zahl.zahl; "  {0,-8} je Bild: {1} Zeichenaufrufe ({7} drawImage), {2} Verläufe, {3} shadowBlur, {4} Zustandswechsel, {5} Bildschirmfüllungen (davon Leuchtscheiben {12}, ganzes Bild {13}), {6} HUD-Änderungen, {8} neue Leinwände · Teilchen {9} · {10} · Ende {11}" -f $st, $n.rufe, $n.verlauf, $n.schatten, $n.zustand, $n.flaeche, $n.dom, $n.bilder, $n.leinwand, $x.zahl.teilchen, $x.zahl.px, $x.zahl.ende, $n.leucht, $n.voll }
      if ($x.speicher) { "  {0,-8} neue Objekte {1:0.0} KB je Bild ({2})" -f $st, $x.speicher, $x.speicherWer }
    }
    $roh[$sz] = $e
  }
  foreach ($sz in $menues) {
    $e = @{}; foreach ($st in $staende.Keys) { $e[$st] = @{ auf = @(); leer = @() }; if ($teil -contains "zahl") { Open-Seite $staende[$st] $menue; $e[$st].zahl = Invoke-Seite "MESS.menue('$sz', 10, true)" }
      if ($teil -contains "bild") { Open-Seite $staende[$st] $menue; $null = Invoke-Seite "MESS.menue('$sz', 1)"; Start-Sleep -Milliseconds 400; [IO.File]::WriteAllBytes((Join-Path $out "$sz-$st.png"), [Convert]::FromBase64String((Send-Cdp "Page.captureScreenshot").data)) }
      if ($teil -contains "profil") {
        Open-Seite $staende[$st] $menue; $null = Send-Cdp "Profiler.enable"; $null = Send-Cdp "Profiler.start"; $null = Invoke-Seite "MESS.menue('$sz', 30)"
        $p = (Send-Cdp "Profiler.stop").profile; $z = @{}; $alle = 0
        foreach ($k in $p.nodes) { $alle += $k.hitCount; $z["$($k.callFrame.functionName) $(($k.callFrame.url -split '/')[-1]):$($k.callFrame.lineNumber + 1)"] += $k.hitCount }
        "  Rechenzeit $sz ${st}:"; $z.GetEnumerator() | Sort-Object Value -Descending | Select-Object -First 14 | ForEach-Object { "    {0,5:0.0} %  {1}" -f (100 * $_.Value / $alle), $_.Key }
      } }
    for ($r = 0; $r -lt $runden; $r++) {
      $folge = @($staende.Keys); if ($r % 2) { [array]::Reverse($folge) }
      foreach ($st in $folge) {
        if ($teil -contains "zeit") { Open-Seite $staende[$st] $menue; $e[$st].auf += , (Invoke-Seite "MESS.menue('$sz', 25)") }
        if ($teil -contains "live") { Open-Seite $staende[$st] $menue; $e[$st].leer += , (Invoke-Seite "MESS.leer('$sz', 3000)") }
      }
    }
    "== $sz"
    foreach ($st in $staende.Keys) {
      $x = $e[$st]
      if ($x.auf.Count) { "  {0,-8} Aufbau der Ansicht {1}" -f $st, (Join-Werte $x.auf "aufbau") }
      if ($x.leer.Count) { "  {0,-8} Blättern in Echtzeit: Bildabstand {1} · {2:0.0} Bilder/s" -f $st, (Join-Werte $x.leer "abstand"), (Get-Median @($x.leer | ForEach-Object { [double]$_.fps })) }
      if ($x.zahl) { $n = $x.zahl.zahl; "  {0,-8} je Aufbau: {1} Zeichenaufrufe, {2} Verläufe, {3} shadowBlur, {4} Zustandswechsel, {5} neue Leinwände, {6} Elemente" -f $st, $n.rufe, $n.verlauf, $n.schatten, $n.zustand, $n.leinwand, $n.knoten }
    }
    $roh[$sz] = $e
  }
} finally {
  if ($script:ws) { try { $null = Send-Cdp "Browser.close" } catch { } }
  Start-Sleep -Milliseconds 800
  if (-not $browser.HasExited) { Stop-Process -Id $browser.Id -Force }
  if (-not $server.HasExited) { Stop-Process -Id $server.Id -Force }
  for ($i = 0; $i -lt 6 -and (Test-Path -LiteralPath $prof); $i++) { try { Remove-Item -LiteralPath $prof -Recurse -Force -Confirm:$false -ErrorAction Stop } catch { Start-Sleep -Milliseconds 500 } }
}
