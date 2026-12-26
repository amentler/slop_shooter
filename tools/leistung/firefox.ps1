# Leistungsmessung in Firefox (ARCHITEKTUR.md 2.12): dort rechnet der Prozessor die 2D-Leinwand, große Flächen sind teuer. Startet eigenen Server und einen eigenen
# Firefox ohne Fenster mit leerem Profil (WebDriver BiDi) und beendet genau diese; der Firefox des Benutzers bleibt unberührt.
#   -staende  Seiten durch Komma (z. B. tools/out/leistung/vorher/index.html,index.html; „vorher" packt messen.ps1 aus)
#   -skript   JS-Dateien durch Komma, je ein Ausdruck mit MESS (messung.js); leer = Echtzeit der Szenen aus -szenen
#   -b -h -dpr  Fenster und Pixeldichte     -prefs  zusätzliche user_pref-Zeilen, z. B. user_pref('gfx.canvas.accelerated.force-enabled',true);
#   -bild     nach dem letzten Skript ein Bildschirmfoto in diese Datei
param([string]$staende="index.html",[string]$skript="",[string]$szenen="welle-m6,boss-5waffen,explosionen-20,explosionen-40",[int]$port=8290,[string]$q="?test=5&ship=aegis&mods=explosiv:3,blase_licht_streu:3,blase_flamme_kanone:3,blase_kanone_gewehr_streu:3,strahl_licht_streu:3&seed=1",[int]$b=1440,[int]$h=900,[double]$dpr=2,[string]$prefs="",[string]$bild="")
$root=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot "..\.."))
$ErrorActionPreference="Stop"; [Console]::OutputEncoding=New-Object Text.UTF8Encoding($false)
Add-Type -AssemblyName System.Web.Extensions
$json=New-Object System.Web.Script.Serialization.JavaScriptSerializer; $json.MaxJsonLength=[int]::MaxValue; $json.RecursionLimit=5000
while ($true) { try { $l = New-Object Net.Sockets.TcpListener([Net.IPAddress]::Loopback, $port); $l.Start(); $l.Stop(); break } catch { $port++ } }
$server=Start-Process powershell -ArgumentList @("-NoProfile","-ExecutionPolicy","Bypass","-File","`"$root\serve.ps1`"","-Port","$port") -WindowStyle Hidden -PassThru
$prof=Join-Path $env:TEMP ("ffprof"+$PID); New-Item -ItemType Directory -Force $prof|Out-Null
[IO.File]::WriteAllText("$prof\user.js","user_pref('browser.shell.checkDefaultBrowser',false);user_pref('datareporting.policy.dataSubmissionEnabled',false);user_pref('app.update.enabled',false);user_pref('toolkit.telemetry.reportingpolicy.firstRun',false);user_pref('browser.aboutwelcome.enabled',false);user_pref('media.volume_scale','0.0');`n$prefs")
$dbg=$port+1000
$ff=Start-Process "C:\Program Files\Mozilla Firefox\firefox.exe" -ArgumentList @("--headless","-no-remote","-profile","`"$prof`"","--remote-debugging-port","$dbg","--window-size","$b,$h","about:blank") -PassThru
$script:id=0; $buf=New-Object byte[] 1048576
function Bidi([string]$m,$p=@{}) { $script:id++; $ich=$script:id
  $x=[Text.Encoding]::UTF8.GetBytes($json.Serialize(@{id=$ich;method=$m;params=$p})); $ws.SendAsync((New-Object ArraySegment[byte] -ArgumentList @(,$x)),'Text',$true,[Threading.CancellationToken]::None).Wait()
  while($true){ $ms=New-Object IO.MemoryStream; do { $t=$ws.ReceiveAsync((New-Object ArraySegment[byte] -ArgumentList @(,$buf)),[Threading.CancellationToken]::None); if(-not $t.Wait(400000)){throw "Zeit: $m"}; $ms.Write($buf,0,$t.Result.Count)} while(-not $t.Result.EndOfMessage)
    $r=$json.DeserializeObject([Text.Encoding]::UTF8.GetString($ms.ToArray())); if($r.ContainsKey("id") -and $r.id -eq $ich){ if($r.type -eq "error"){throw "$m : $($r.message)"}; return $r.result } } }
function Js([string]$js){ $r=Bidi "script.evaluate" @{expression="Promise.resolve($js).then(function(x){return JSON.stringify(x);})";awaitPromise=$true;target=@{context=$ctx}}; if($r.type -eq "exception"){throw "JS: $($r.exceptionDetails.text)"}; return $r.result.value }
try {
  for($i=0;$i -lt 80;$i++){ Start-Sleep -Milliseconds 300; try { $ws=New-Object Net.WebSockets.ClientWebSocket; $ws.ConnectAsync([Uri]"ws://127.0.0.1:$dbg/session",[Threading.CancellationToken]::None).Wait(); if($ws.State -eq 'Open'){break} } catch {} }
  $null=Bidi "session.new" @{capabilities=@{}}
  $ctx=(Bidi "browsingContext.getTree").contexts[0].context
  $null=Bidi "script.addPreloadScript" @{functionDeclaration="function(){"+[IO.File]::ReadAllText("$root\tools\leistung\messung.js",[Text.Encoding]::UTF8)+"}"}
  $null=Bidi "browsingContext.setViewport" @{context=$ctx;viewport=@{width=$b;height=$h};devicePixelRatio=$dpr}
  $laeufe=@(); if($skript){ $skript.Split(',') | %{ $laeufe+=("("+[IO.File]::ReadAllText($_,[Text.Encoding]::UTF8)+")") } } else { $szenen.Split(',') | %{ $laeufe+="MESS.live('$_',4000).then(function(x){return '${_}: '+x.fps+' B/s, Bildabstand '+x.abstand.join('/')+', Rechenzeit '+x.js.join('/')+' ms, Spielzeit x'+x.spielzeit+', Stufe '+x.stufe+', Breite '+document.getElementById('cv').width;})" } }
  foreach($js in $laeufe) { foreach($st in $staende.Split(',')) { $null=Bidi "browsingContext.navigate" @{context=$ctx;url="http://localhost:$port/$st$q";wait="complete"}; Start-Sleep -Milliseconds 800; "${st} :: "+(Js $js) } }
  if($bild){ [IO.File]::WriteAllBytes($bild,[Convert]::FromBase64String((Bidi "browsingContext.captureScreenshot" @{context=$ctx}).data)) }
} finally { try{ $null=Bidi "browser.close" }catch{}; Start-Sleep 1; Get-CimInstance Win32_Process -Filter "ParentProcessId=$($ff.Id)" | %{ try{Stop-Process -Id $_.ProcessId -Force}catch{} }; try{ if(-not $ff.HasExited){Stop-Process -Id $ff.Id -Force} }catch{}; if(-not $server.HasExited){Stop-Process -Id $server.Id -Force}; Start-Sleep 1; try{Remove-Item -Recurse -Force $prof -Confirm:$false}catch{} }
