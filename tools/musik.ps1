# Musik vorab rechnen, messen und als WAV ablegen (ohne Zusatzprogramme: Edge ohne Fenster und ein eigener kleiner Server).
# Aufruf:  powershell -ExecutionPolicy Bypass -File tools\musik.ps1 [-stuecke zuendung,sieg] [-query "nur=gl,gr"] [-port 8260]
#   Ausgabe unter tools\out\musik\ (nicht eingecheckt): <stück>.wav, <stück>.png (Spektrogramm und Lautheit), <stück>.json, messwerte.txt
#   -query  weitere Angaben der Messseite: ebene=0|1|2 feste Ebene, nur=gl,gr nur diese Spuren (gl gr b l a p k h r c 1 3), gitarre=0,
#           probe=1 (Hörproben: Menü, Steigerung in Mission und Bosskampf)   -seite andere Seite statt der Messseite (meldet ihr Ende mit POST /post/ende)   -ziel anderer Ausgabeordner
param([string]$stuecke = "", [string]$query = "", [int]$port = 8260, [int]$warten = 600, [string]$seite = "tools/musik/messen.html", [string]$ziel = "")
[Console]::OutputEncoding = New-Object Text.UTF8Encoding($false)
$root = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot ".."))
$out = $(if ($ziel) { $ziel } else { Join-Path $PSScriptRoot "out\musik" })
New-Item -ItemType Directory -Force $out | Out-Null
$edge = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
$types = @{ '.html' = 'text/html; charset=utf-8'; '.js' = 'text/javascript; charset=utf-8'; '.css' = 'text/css; charset=utf-8' }
$l = $null
for ($i = 0; $i -lt 20 -and -not $l; $i++) { try { $x = New-Object Net.HttpListener; $x.Prefixes.Add("http://localhost:$port/"); $x.Start(); $l = $x } catch { $port++ } }
if (-not $l) { throw "Kein freier Port" }
$prof = Join-Path $out ("profil" + $port)
$url = "http://localhost:$port/$seite`?stuecke=$stuecke&$query"
$p = Start-Process -FilePath $edge -PassThru -ArgumentList @("--headless=new", "--disable-gpu", "--no-first-run", "--mute-audio", "--autoplay-policy=no-user-gesture-required", "--window-size=412,900", "--user-data-dir=`"$prof`"", "`"$url`"")
$log = New-Object Text.StringBuilder
$ende = (Get-Date).AddSeconds($warten); $fertig = $false; $fehler = $false
try {
  while (-not $fertig -and (Get-Date) -lt $ende) {
    $a = $l.BeginGetContext($null, $null)
    while (-not $a.AsyncWaitHandle.WaitOne(500)) { if ((Get-Date) -ge $ende) { break } }
    if (-not $a.IsCompleted) { break }
    $c = $l.EndGetContext($a); $path = [Uri]::UnescapeDataString($c.Request.Url.AbsolutePath).TrimStart('/')
    try {
      if ($path.StartsWith("post/") -and $c.Request.HttpMethod -eq "POST") {
        $n = [IO.Path]::GetFileName($path); $m = New-Object IO.MemoryStream; $c.Request.InputStream.CopyTo($m); $b = $m.ToArray()
        if ($n -eq "log") { $t = [Text.Encoding]::UTF8.GetString($b); $t; [void]$log.AppendLine($t); if ($t.StartsWith("FEHLER")) { $fehler = $true } }
        elseif ($n -eq "ende") { $fertig = $true }
        else { [IO.File]::WriteAllBytes((Join-Path $out $n), $b) }
      } else {
        $f = [IO.Path]::GetFullPath((Join-Path $root $path))
        if ($f.StartsWith($root + '\') -and (Test-Path -LiteralPath $f -PathType Leaf)) {
          $b = [IO.File]::ReadAllBytes($f); $e = [IO.Path]::GetExtension($f); if ($types.ContainsKey($e)) { $c.Response.ContentType = $types[$e] }
          $c.Response.Headers.Add('Cache-Control', 'no-store'); $c.Response.OutputStream.Write($b, 0, $b.Length)
        } else { $c.Response.StatusCode = 404 }
      }
    } catch { $c.Response.StatusCode = 500 } finally { $c.Response.Close() }
  }
} finally {
  $l.Stop()
  if (-not $p.HasExited) { Stop-Process -Id $p.Id -Force }
  for ($i = 0; $i -lt 8 -and (Test-Path -LiteralPath $prof); $i++) { Start-Sleep -Milliseconds 400; try { Remove-Item -LiteralPath $prof -Recurse -Force -Confirm:$false -ErrorAction Stop } catch { } }
}
[IO.File]::WriteAllText((Join-Path $out "messwerte.txt"), $log.ToString(), (New-Object Text.UTF8Encoding($false)))
if (-not $fertig) { "ZEITÜBERSCHREITUNG"; exit 1 }
if ($fehler) { exit 1 }
"Fertig: $out"
