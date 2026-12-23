param([string]$name, [string]$url, [int]$budget = 8000, [string]$size = "900,900", [string]$out = "")
# QM: lädt eine Seite headless (ohne Same-Origin-Schranke, damit eine Testseite das Spiel im iframe steuern kann)
# und gibt Titel und den Inhalt von <pre id="out"> aus.
# Aufruf:  qmrun.ps1 -name qm_logic -url "qm_api.html?m=logic"
#   -url   vollständige Adresse (http://… oder file:///…) oder ein Dateiname aus tools\qm\ samt Abfrage
#   -out   Ablage von Protokollen und Browserprofil; Vorgabe tools\out\qm (steht in .gitignore)
$edge = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
if (-not $out) { $out = Join-Path $PSScriptRoot "..\out\qm" }
New-Item -ItemType Directory -Force $out | Out-Null
$out = (Resolve-Path -LiteralPath $out).Path
if ($url -notmatch '^[a-z]+:') { $url = "file:///" + ($PSScriptRoot -replace '\\', '/') + "/" + $url }
$log = Join-Path $out ($name + ".log")
$domf = Join-Path $out ($name + ".dom")
$prof = Join-Path $out ("prof-" + $name)
if (Test-Path $prof) { Remove-Item -Recurse -Force $prof -Confirm:$false }
$common = @("--headless=new", "--disable-gpu", "--no-first-run", "--disable-web-security", "--disable-site-isolation-trials", "--disable-features=IsolateOrigins,site-per-process", "--allow-file-access-from-files", "--user-data-dir=`"$prof`"", "--window-size=$size", "--virtual-time-budget=$budget")
$p = Start-Process -FilePath $edge -ArgumentList ($common + @("--enable-logging=stderr", "--dump-dom", "`"$url`"")) -RedirectStandardError $log -RedirectStandardOutput $domf -PassThru
if (-not $p.WaitForExit(120000)) { Stop-Process -Id $p.Id -Force; "${name}: timeout" }
$dom = Get-Content $domf -Raw -Encoding UTF8
$title = [regex]::Match($dom, '<title>(.*?)</title>').Groups[1].Value
$pre = [regex]::Match($dom, '(?s)<pre id="out">(.*?)</pre>').Groups[1].Value
$con = (Select-String -Path $log -Pattern "Uncaught|SyntaxError" | Select-Object -First 5 | ForEach-Object { ($_.Line -replace '^.*?CONSOLE:\d+\] ', '') }) -join " ## "
"${name}: title=[" + [System.Net.WebUtility]::HtmlDecode($title) + "] console=[$con]"
[System.Net.WebUtility]::HtmlDecode($pre)
