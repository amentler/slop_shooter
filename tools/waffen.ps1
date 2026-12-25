param([string]$nur = "", [switch]$schreiben, [int]$wait = 300)
# Waffenprüfung: schießt mit jeder der rund 1550 Waffen auf fünf Aufbauten und meldet neue Doppelgänger, Fusionen unter ihrer Zutat und grobe Ausreißer
# (Regeln: Kopf von tools\waffen\pruefung.js). Rechnet rund eine Minute in einem Edge ohne Fenster, direkt aus dem Ordner, ohne Server.
# Bekanntes steht in tools\waffen\bekannt.txt (Art, Kennung, Tabulator dazwischen). Neues macht den Lauf rot; was dort steht und nicht mehr auftritt, wird genannt,
# damit die Liste kürzer wird. Rückgabewert 0 = nichts Neues, 1 = Neues oder Fehler.
#   powershell -ExecutionPolicy Bypass -File tools\waffen.ps1                          alle
#   powershell -ExecutionPolicy Bypass -File tools\waffen.ps1 -nur "kanone_eis,kanone"  nur diese, ohne Ausreißer
#   -schreiben   schreibt die Liste aus diesem Lauf neu; nur nach Ansehen der Meldungen und mit Begründung im Commit
[Console]::OutputEncoding = [Text.Encoding]::UTF8
$edge = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
if (-not (Test-Path -LiteralPath $edge)) { throw "Edge nicht gefunden: $edge" }
$root = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot "..")).TrimEnd('\')
$liste = Join-Path $PSScriptRoot "waffen\bekannt.txt"
$utf8 = New-Object Text.UTF8Encoding($false)
$tmp = Join-Path $env:TEMP ("blasta-waffen-" + [guid]::NewGuid().ToString("N").Substring(0, 8))
New-Item -ItemType Directory -Force $tmp | Out-Null
(Get-Process -Id $PID).PriorityClass = "BelowNormal"   # vererbt sich auf den Browser
$p = $null; $rot = $true
try {
  $html = [IO.File]::ReadAllText((Join-Path $root "index.html"), $utf8)
  $html = $html.Replace("<head>", "<head><base href=`"file:///" + ($root -replace '\\', '/') + "/`">").Replace("</body>", "<script src=`"tools/waffen/pruefung.js`"></script></body>")
  $seite = Join-Path $tmp "seite.html"; [IO.File]::WriteAllText($seite, $html, $utf8)
  $dom = Join-Path $tmp "dom.txt"; $log = Join-Path $tmp "log.txt"; $uhr = [Diagnostics.Stopwatch]::StartNew()
  $url = "file:///" + ($seite -replace '\\', '/') + $(if ($nur) { "?nur=" + $nur } else { "" })
  $p = Start-Process -FilePath $edge -PassThru -RedirectStandardOutput $dom -RedirectStandardError $log -ArgumentList @("--headless=new", "--disable-gpu", "--no-first-run", "--allow-file-access-from-files",
    "--user-data-dir=`"$tmp\profil`"", "--window-size=520,900", "--virtual-time-budget=60000", "--enable-logging=stderr", "--dump-dom", "`"$url`"")
  $null = $p.Handle
  if (-not $p.WaitForExit($wait * 1000)) { throw "Zeitüberschreitung nach $wait s" }
  $m = [regex]::Match([string](Get-Content -LiteralPath $dom -Raw -Encoding UTF8), '(?s)@@A@@(.*?)@@Z@@')
  if (-not $m.Success) { throw ("Kein Ergebnis. " + (@(Select-String -LiteralPath $log -Pattern "Uncaught|SyntaxError" | Select-Object -First 3 | ForEach-Object { $_.Line }) -join " ## ")) }
  $o = [Net.WebUtility]::HtmlDecode($m.Groups[1].Value) | ConvertFrom-Json
  if ($o.fehler) { throw $o.fehler }
  $da = @{}; foreach ($f in $o.funde) { $da[$f[0] + "`t" + $f[1]] = $f[2] }
  if ($schreiben -and -not $nur) {
    $kopf = @("# Bekannte Befunde von tools\waffen.ps1: Art, Tabulator, Kennung. Die Liste soll nur kürzer werden; warum etwas bleibt, steht in BALANCE.md 30.")
    [IO.File]::WriteAllText($liste, (($kopf + @($da.Keys | Sort-Object)) -join "`r`n") + "`r`n", $utf8)
  }
  $kennt = @{}; if (Test-Path -LiteralPath $liste) { foreach ($z in [IO.File]::ReadAllLines($liste, $utf8)) { if ($z -and -not $z.StartsWith("#")) { $kennt[$z] = $true } } }
  $neu = @($da.Keys | Where-Object { -not $kennt[$_] } | Sort-Object); $weg = @($kennt.Keys | Where-Object { -not $da.ContainsKey($_) } | Sort-Object)
  foreach ($k in $neu) { "NEU   " + $k.Split("`t")[0].PadRight(11) + $da[$k] + "   [" + $k.Split("`t")[1] + "]" }
  if (-not $nur) { foreach ($k in $weg) { "WEG   " + ($k -replace "`t", " ") + " (kann aus der Liste)" } }
  $z = @("doppel", "unter", "ausreisser") | ForEach-Object { $a = $_; $a + " " + @($da.Keys | Where-Object { $_.StartsWith($a + "`t") }).Count }
  $rot = $neu.Count -gt 0
  "WAFFEN: " + $(if ($rot) { "NEUES ($($neu.Count))" } else { "OK" }) + " · $($o.n) Waffen · " + ($z -join " · ") + " · $([int]$uhr.Elapsed.TotalSeconds) s"
} catch { "WAFFEN: FEHLER · " + $_.Exception.Message; $rot = $true
} finally {
  if ($p -and -not $p.HasExited) { & taskkill /PID $p.Id /T /F 2>&1 | Out-Null }
  for ($i = 0; $i -lt 10 -and (Test-Path -LiteralPath $tmp); $i++) { try { Remove-Item -LiteralPath $tmp -Recurse -Force -Confirm:$false -ErrorAction Stop } catch { Start-Sleep -Milliseconds 400 } }
}
if ($rot) { exit 1 }
