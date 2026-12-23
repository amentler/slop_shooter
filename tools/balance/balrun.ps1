param([string]$name = "bal", [string]$query = "?m=tables", [int]$port = 8087, [int]$wait = 900)
# Starfall Protocol – lädt die Messseite tools/balance/bal.html headless in Edge und gibt Titel und Ergebnis aus.
# Voraussetzung: serve.ps1 läuft im Projektordner auf dem angegebenen Port.
# Beispiel: balrun.ps1 -name camp1 -query "?m=camp&pilot=1,2&seeds=1,2,3"
# Zwischenablage (Protokolle, Browser-Profil): Ordner aus der Umgebungsvariablen BAL_OUT, sonst der Temp-Ordner.
$edge = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
$out = if ($env:BAL_OUT) { $env:BAL_OUT } else { Join-Path $env:TEMP "starfall-bal" }
New-Item -ItemType Directory -Force $out | Out-Null
$domf = Join-Path $out ($name + ".dom"); $log = Join-Path $out ($name + ".log")
$url = "http://localhost:$port/tools/balance/bal.html" + $query
$args2 = @("--headless=new", "--disable-gpu", "--no-first-run", "--user-data-dir=`"$out\prof-$name`"", "--window-size=900,900", "--virtual-time-budget=4000", "--enable-logging=stderr", "--dump-dom", "`"$url`"")
$p = Start-Process -FilePath $edge -ArgumentList $args2 -RedirectStandardError $log -RedirectStandardOutput $domf -PassThru
if (-not $p.WaitForExit($wait * 1000)) { Stop-Process -Id $p.Id -Force; "${name}: Zeitüberschreitung nach $wait s"; exit 1 }
$dom = Get-Content $domf -Raw -Encoding UTF8
$title = [regex]::Match($dom, '<title>(.*?)</title>').Groups[1].Value
$pre = [regex]::Match($dom, '(?s)<pre id="out">(.*?)</pre>').Groups[1].Value
$con = (Select-String -Path $log -Pattern "Uncaught|SyntaxError" | Select-Object -First 3 | ForEach-Object { ($_.Line -replace '^.*?CONSOLE:\d+\] ', '') }) -join " ## "
"${name}: title=[$title] console=[$con]"
[System.Net.WebUtility]::HtmlDecode($pre)
