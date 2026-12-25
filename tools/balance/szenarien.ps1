param([string]$query = "?m=szenarien", [int]$port = 8305, [int]$wait = 900, [string]$ziel = "")
# Lädt tools/balance/bal.html ohne Fenster in Edge und gibt das Ergebnis aus. Startet dafür einen eigenen Server (serve.ps1) auf dem
# ersten freien Port ab -port und beendet am Ende genau diesen Server und genau diesen Browser. Beide laufen mit niedriger Priorität.
# Nicht zwei Läufe gleichzeitig starten. Modi und Parameter: Kopf von szenarien.js (und bal.js). Beispiele:
#   powershell -NoProfile -ExecutionPolicy Bypass -File tools\balance\szenarien.ps1                                 alle 30, Schnellmodus
#   powershell -NoProfile -ExecutionPolicy Bypass -File tools\balance\szenarien.ps1 -query "?m=szenarien&teil=2/6"  zweiter von sechs Teilen
#   powershell -NoProfile -ExecutionPolicy Bypass -File tools\balance\szenarien.ps1 -query "?m=szenarien&nur=m11-stark&seeds=1,2,3,4,5,6"
#   -ziel   schreibt das Ergebnis in diese Datei (UTF-8) statt auf den Bildschirm
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$edge = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
if (-not (Test-Path -LiteralPath $edge)) { throw "Edge nicht gefunden: $edge" }
$root = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot "..\.."))
$tmp = Join-Path $env:TEMP ("blasta-sz-" + [guid]::NewGuid().ToString("N").Substring(0, 8))
New-Item -ItemType Directory -Force $tmp | Out-Null
$server = $null; $p = $null; $ok = $false
(Get-Process -Id $PID).PriorityClass = "BelowNormal"   # vererbt sich auf Server und Browser
function Test-Port([int]$n) { try { $c = New-Object Net.Sockets.TcpClient; $c.Connect("localhost", $n); $c.Close(); return $true } catch { return $false } }
try {
  while (Test-Port $port) { $port++ }
  $server = Start-Process powershell -ArgumentList @("-NoProfile", "-ExecutionPolicy", "Bypass", "-File", "`"$(Join-Path $root 'serve.ps1')`"", "-Port", "$port") -WindowStyle Hidden -PassThru
  for ($i = 0; $i -lt 60 -and -not (Test-Port $port); $i++) { Start-Sleep -Milliseconds 250 }
  if ($server.HasExited) { throw "Der Server auf Port $port ist nicht gestartet." }
  $dom = Join-Path $tmp "dom.txt"; $log = Join-Path $tmp "log.txt"; $uhr = [Diagnostics.Stopwatch]::StartNew()
  $p = Start-Process -FilePath $edge -PassThru -RedirectStandardOutput $dom -RedirectStandardError $log -ArgumentList @("--headless=new", "--disable-gpu", "--no-first-run", "--user-data-dir=`"$tmp\profil`"",
    "--window-size=900,900", "--virtual-time-budget=4000", "--enable-logging=stderr", "--dump-dom", "`"http://localhost:$port/tools/balance/bal.html$query`"")
  $null = $p.Handle
  if (-not $p.WaitForExit($wait * 1000)) { throw "Zeitüberschreitung nach $wait s" }
  $d = [string](Get-Content -LiteralPath $dom -Raw -Encoding UTF8)
  $aus = [Net.WebUtility]::HtmlDecode([regex]::Match($d, '(?s)<pre id="out">(.*?)</pre>').Groups[1].Value)
  $titel = [regex]::Match($d, '<title>(.*?)</title>').Groups[1].Value
  $kon = @(Select-String -LiteralPath $log -Pattern "Uncaught|SyntaxError" | Select-Object -First 3 | ForEach-Object { $_.Line }) -join " ## "
  $ok = $aus -and $titel -notmatch "FEHLER"
  if ($aus.TrimStart().StartsWith("{")) { $aus = $aus.Trim() + "`n"; if ($ziel) { "[$titel] " + [int]$uhr.Elapsed.TotalSeconds + " s" } } else { $aus = $aus + "`n`n[$titel] " + [int]$uhr.Elapsed.TotalSeconds + " s" + $(if ($kon) { " Konsole: $kon" }) }   # JSON bleibt rein
  if ($ziel) { [IO.File]::WriteAllText($ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($ziel), $aus, (New-Object Text.UTF8Encoding($false))) } else { $aus }
} finally {
  if ($p -and -not $p.HasExited) { & taskkill /PID $p.Id /T /F 2>&1 | Out-Null }
  if ($server -and -not $server.HasExited) { Stop-Process -Id $server.Id -Force }
  for ($i = 0; $i -lt 10 -and (Test-Path -LiteralPath $tmp); $i++) { try { Remove-Item -LiteralPath $tmp -Recurse -Force -Confirm:$false -ErrorAction Stop } catch { Start-Sleep -Milliseconds 400 } }
}
if (-not $ok) { exit 1 }
