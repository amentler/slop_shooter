param([string]$name, [string]$query, [int]$budget = 20000, [string]$size = "1000,4000", [switch]$keep, [string]$base = "http://localhost:8080/", [string]$out = "")
# QM: baut aus der aktuellen index.html des lokalen Servers eine Testseite (gleiche Seite + Prüfskript qm_ui.js) und führt sie headless aus.
# Aufruf:  qmgame.ps1 -name qm_werk -query "?m=werk&credits=20000&view=werkstatt" [-base http://localhost:8080/.claude/worktrees/<name>/]
#   -base  Adresse, unter der der Server das Spiel ausliefert (mit Schrägstrich am Ende)
#   -out   Ablage von Testseite, Protokollen und Browserprofil; Vorgabe tools\out\qm (steht in .gitignore)
# qm_ui.js wird aus dem Ordner dieses Skripts geladen.
$edge = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
if (-not $out) { $out = Join-Path $PSScriptRoot "..\out\qm" }
New-Item -ItemType Directory -Force $out | Out-Null
$out = (Resolve-Path -LiteralPath $out).Path
$html = (Invoke-WebRequest -UseBasicParsing ($base + "index.html")).Content
$html = $html -replace '<head>', ('<head><base href="' + $base + '">')
$html = $html -replace '</body>', ('<pre id="out" style="display:none"></pre><script src="file:///' + ($PSScriptRoot -replace '\\','/') + '/qm_ui.js"></script></body>')
$page = Join-Path $out "qm_game.html"
[IO.File]::WriteAllText($page, $html, (New-Object Text.UTF8Encoding($false)))
$log = Join-Path $out ($name + ".log"); $domf = Join-Path $out ($name + ".dom"); $prof = Join-Path $out ("prof-" + $name)
if ((Test-Path $prof) -and -not $keep) { Remove-Item -Recurse -Force $prof -Confirm:$false }
$url = "file:///" + ($page -replace '\\','/') + $query
$common = @("--headless=new", "--disable-gpu", "--no-first-run", "--allow-file-access-from-files", "--user-data-dir=`"$prof`"", "--window-size=$size", "--virtual-time-budget=$budget")
$p = Start-Process -FilePath $edge -ArgumentList ($common + @("--enable-logging=stderr", "--dump-dom", "`"$url`"")) -RedirectStandardError $log -RedirectStandardOutput $domf -PassThru
if (-not $p.WaitForExit(240000)) { Stop-Process -Id $p.Id -Force; "${name}: timeout" }
$dom = Get-Content $domf -Raw -Encoding UTF8
$title = [regex]::Match($dom, '<title>(.*?)</title>').Groups[1].Value
$pre = [regex]::Match($dom, '(?s)<pre id="out"[^>]*>(.*?)</pre>').Groups[1].Value
$con = (Select-String -Path $log -Pattern "Uncaught|SyntaxError" | Select-Object -First 5 | ForEach-Object { ($_.Line -replace '^.*?CONSOLE:\d+\] ', '') }) -join " ## "
"${name}: title=[" + [System.Net.WebUtility]::HtmlDecode($title) + "] console=[$con]"
[System.Net.WebUtility]::HtmlDecode($pre)
