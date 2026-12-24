# Sucht zu den Prüfsummen eines kopierten Flugberichts den Commit (eingebunden von tools\bericht.ps1).
# Der Bericht nennt zwei Summen über die Spielwerte (F.daten und F.alles in js/model/flugblatt.js). Hier wird für die Stände von origin/main vor dem Flug
# dieselbe Rechnung mit dem damaligen Code wiederholt, neueste zuerst, bis eine passt. Ergebnisse merkt sich tools\out\staende.json (nicht in Git), der erste Aufruf dauert bis zu einer Minute.
# Auch Commits eingearbeiteter Zweige zählen mit, denn die Reihe der Zusammenführungen wechselt zwischen den Rechnern.
function Get-Summen([string[]]$hashes, [string]$root, [string]$edge) {
  $tmp = Join-Path $root ("tools\out\stand-" + [guid]::NewGuid().ToString("N").Substring(0, 8)); New-Item -ItemType Directory -Force $tmp | Out-Null
  $enc = New-Object System.Text.UTF8Encoding($false); $erg = @{}
  try {
    $rahmen = foreach ($h in $hashes) {
      $d = Join-Path $tmp $h; New-Item -ItemType Directory -Force $d | Out-Null
      & git -C $root archive -o "$d.tar" $h index.html js/core.js js/data js/model
      & "$env:SystemRoot\System32\tar.exe" -xf "$d.tar" -C $d
      $skripte = [regex]::Matches([System.IO.File]::ReadAllText("$d\index.html"), '<script src="(js/(?:core\.js|data/[^"]+|model/[^"]+))"></script>') | ForEach-Object { $_.Value }
      [System.IO.File]::WriteAllText("$d\summe.html", '<!DOCTYPE html><html><head><meta charset="utf-8"></head><body>' + ($skripte -join "`n") +
        '<script>try { var F = SP.flugblatt; parent.postMessage("' + $h + '=" + F.daten() + "-" + (F.alles ? F.alles() : ""), "*"); } catch (e) { parent.postMessage("' + $h + '=-", "*"); }</script></body></html>', $enc)
      "<iframe src=`"$h/summe.html`"></iframe>"
    }
    [System.IO.File]::WriteAllText("$tmp\alle.html", '<!DOCTYPE html><html><head><meta charset="utf-8"></head><body><pre id="out"></pre><script>onmessage = function (e) { document.getElementById("out").textContent += e.data + "\n"; };</script>' + ($rahmen -join "`n") + '</body></html>', $enc)
    $p = Start-Process -FilePath $edge -PassThru -WindowStyle Hidden -RedirectStandardOutput "$tmp\dom.txt" -RedirectStandardError "$tmp\log.txt" -ArgumentList @("--headless=new", "--disable-gpu", "--no-first-run",
      "--user-data-dir=`"$tmp\profil`"", "--virtual-time-budget=3000", "--dump-dom", "`"$(([uri]"$tmp\alle.html").AbsoluteUri)`"")
    if (-not $p.WaitForExit(90000)) { & taskkill /PID $p.Id /T /F | Out-Null; return $erg }
    foreach ($m in [regex]::Matches([string](Get-Content -LiteralPath "$tmp\dom.txt" -Raw), '([0-9a-f]{40})=([0-9a-f]*)-([0-9a-f]*)')) { $erg[$m.Groups[1].Value] = $m.Groups[2].Value + "-" + $m.Groups[3].Value }
  } finally { for ($i = 0; $i -lt 8 -and (Test-Path -LiteralPath $tmp); $i++) { try { Remove-Item -LiteralPath $tmp -Recurse -Force -Confirm:$false -ErrorAction Stop } catch { Start-Sleep -Milliseconds 400 } } }
  return $erg
}
# Satz über den Stand, mit dem geflogen wurde
function Find-Stand([string]$daten, [string]$alles, [string]$zeit, [string]$root, [string]$edge) {
  $zweig = "origin/main"; & git -C $root rev-parse -q --verify $zweig | Out-Null; if (-not $?) { $zweig = "HEAD" }
  $bis = @(if ($zeit) { "--before=$zeit`:59" })
  $l = @(& git -c i18n.logOutputEncoding=UTF-8 -C $root log $zweig --date-order -n 120 @bis "--format=%H|%cd|%s" "--date=format-local:%Y-%m-%d %H:%M" -- js/core.js js/data js/model | ForEach-Object { $q = $_.Split("|", 3); [pscustomobject]@{ h = $q[0]; zeit = $q[1]; text = $q[2] } })
  $datei = Join-Path $root "tools\out\staende.json"; $merk = @{}
  if (Test-Path -LiteralPath $datei) { try { (Get-Content -LiteralPath $datei -Raw | ConvertFrom-Json).PSObject.Properties | ForEach-Object { $merk[$_.Name] = $_.Value } } catch { $merk = @{} } }
  $passt = { param($c) $s = [string]$merk[$c.h]; $t = $s.Split("-"); $s -and $t[0] -eq $daten -and (-not $alles -or -not $t[1] -or $t[1] -eq $alles) }
  $erster = -1
  for ($i = 0; $i -lt $l.Count; $i++) {
    if (-not $merk.ContainsKey($l[$i].h)) {
      $neu = @($l[$i..([Math]::Min($i + 9, $l.Count - 1))] | Where-Object { -not $merk.ContainsKey($_.h) } | ForEach-Object { $_.h }); $r = Get-Summen $neu $root $edge
      foreach ($h in $neu) { if ($r.ContainsKey($h)) { $merk[$h] = $r[$h] } }
      [System.IO.File]::WriteAllText($datei, ($merk | ConvertTo-Json), (New-Object System.Text.UTF8Encoding($false)))
    }
    if (& $passt $l[$i]) { if ($erster -lt 0) { $erster = $i } } elseif ($erster -ge 0) { break }
  }
  if ($erster -lt 0) { return "Kein Stand von $zweig vor dem Flug hat die Spielwerte $daten$(if ($alles) { "-$alles" }) (geprüft: $($l.Count)). Vielleicht fehlt ein git fetch, oder geflogen wurde ein nicht hochgeladener Stand." }
  $a = $l[$erster]; $b = $l[$i - 1]
  return "Commit $($a.h.Substring(0, 7)) vom $($a.zeit) `"$($a.text)`"" + $(if ($b.h -ne $a.h) { ", dieselben Spielwerte seit $($b.h.Substring(0, 7)) vom $($b.zeit)" }) + ". Spätere Commits bis zum Flug, die js/data und js/model nicht berühren, sind ebenso möglich."
}

