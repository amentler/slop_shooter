# Standardprüfung (ARCHITEKTUR.md 5.2): Regelprüfung (regeln.ps1), Selbsttest mit Fingerabdruck, Zeitraffer aller Missionen und des Testgeländes
# mit festem Zufall, Starts mit echter Bildschleife (echtstart.ps1), Tonprüfung, Ansichten. Je Prüfung eine Zeile OK / ABWEICHUNG / FEHLER mit Seitentitel, am Ende eine
# Gesamtzeile. Rückgabewert 0 = kein Fehler (Abweichungen von tools\soll.txt zählen nicht als Fehler, gehören aber
# begründet in den Bericht), 1 = mindestens ein Fehler.
# Aufruf:  powershell -ExecutionPolicy Bypass -File tools\pruefen.ps1 [-port 8080] [-base <Adresse>] [-file]
#                     [-merken <name>] [-vergleichen <name>] [-sollSchreiben]
#   -base          Adresse der zu prüfenden Seite. Vorgabe: die Arbeitskopie, in der dieses Skript liegt. Gesucht wird sie
#                  auf dem Server unter http://localhost:<port>/ und unter http://localhost:<port>/.claude/worktrees/<name>/.
#                  Antwortet dort kein Server oder liefert er diesen Ordner nicht aus, startet das Skript für die Dauer der
#                  Prüfung einen eigenen (serve.ps1, nächster freier Port) und beendet am Ende genau diesen Prozess;
#                  gelingt auch das nicht, wird über file:// geprüft. Ein fremder Server wird nie beendet.
#   -port          Port des lokalen Servers
#   -file          prüft Selbsttest und Werkstatt zusätzlich über file://
#   -merken        legt Titel (titel.txt) und Bilder unter tools\out\<name>\ ab
#   -vergleichen   vergleicht die Titel mit tools\out\<name>\titel.txt und meldet abweichende als ABWEICHUNG
#   -sollSchreiben schreibt Fingerabdruck und Zeitraffer-Titel dieses Laufs nach tools\soll.txt (nur ohne Fehler)
#   -bilder        auch Bilder von Selbsttest und Zeitraffern (mit -merken immer); sonst nur von den Ansichten. Alle Bilder entstehen
#                  am Stück am Ende: jede Aufnahme hält den Bildschirm wach, die Prüfungen davor nicht (siehe shot.ps1)
#   -out           Ausgabeordner für Bilder und Protokolle; Vorgabe tools\out (steht in .gitignore)
#   -teile         verteilt dieselben Prüfungen auf so viele Prozesse gleichzeitig (z. B. 6), jeder mit eigenem Server, Ausgabeordner und
#                  Browserprofil; nicht zusammen mit -merken, -vergleichen, -file. echtstart läuft danach allein (misst in echter Zeit)
#   -nur           nur diese Prüfungen, durch Komma getrennt (z. B. "selbsttest,sim-spiegelmeer")
#                  Zeitraffer heißen nach der Kennung ihrer Mission (sim-herzwerk), damit eine neue Reihenfolge keine Vergleichswerte vertauscht
# Alle Bilder nimmt ein einziger Browser nacheinander auf (aufnahme.ps1); nach einem Fehlschlag startet ein neuer.
# Verglichen wird immer gegen tools\soll.txt (eingecheckt): Fingerabdruck und Titel der Zeitraffer-Läufe.
# Nicht zwei Läufe gleichzeitig mit demselben -out (gemeinsames Browserprofil).
param([int]$port = 8080, [string]$base = "", [switch]$file, [string]$merken = "", [string]$vergleichen = "", [switch]$sollSchreiben, [switch]$bilder, [string]$out = "", [string]$nur = "", [int]$teile = 1)

$root = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot "..")).TrimEnd('\')
$shot = Join-Path $PSScriptRoot "shot.ps1"
. (Join-Path $PSScriptRoot "aufnahme.ps1")
$echt = Join-Path $PSScriptRoot "echtstart.ps1"
$regelSkript = Join-Path $PSScriptRoot "regeln.ps1"
$sollDatei = Join-Path $PSScriptRoot "soll.txt"
if (-not $out) { $out = Join-Path $PSScriptRoot "out" }
$outBasis = $out
if ($merken) { $out = Join-Path $out $merken }
New-Item -ItemType Directory -Force $out | Out-Null
$fileBase = "file:///" + ($root -replace '\\', '/') + "/index.html"
$utf8 = New-Object Text.UTF8Encoding($false)
# Titel der Seite ohne Entwicklerparameter = Spielname aus js\data\meta.js
$spielname = [regex]::Match([IO.File]::ReadAllText((Join-Path $root "js\data\meta.js"), $utf8), "\bname: '([^']+)'").Groups[1].Value

# Prüfungen: Name, Adresse hinter der Basis, Fenster, Erwartung (selftest | echt | win | laeuft | audio | ansicht), Basis (leer = Vorgabe)
$aegis = "ship=aegis&mods=supernova,photonenfaecher,napalm,kugelhagel,breit"
$strom = "eq=cooler:2,gen:2,shield:1,armor:1&eqlvl=2&wcool=1"   # ab Stufe 5: ohne Generatoren liefe die Aegis dauernd leer
$liste = @(
  @("regeln",             "", "", "regeln", ""),   # Vorgaben als Textsuche (tools\regeln.ps1), ohne Browser, zuerst: Sekunden statt Minuten bis zum ersten Befund
  @("selbsttest",         "?selftest=ohne:ansage,welten,blatt", "900,900", "selftest", ""),   # die drei langsamen Blöcke einzeln, damit kein Teil lange rechnet; zusammen dieselben Prüfungen wie ?selftest=1
  @("selbsttest-ansage",  "?selftest=nur:ansage", "900,900", "selftest", ""),
  @("selbsttest-welten",  "?selftest=nur:welten", "900,900", "selftest", ""),
  @("selbsttest-blatt",   "?selftest=nur:blatt", "900,900", "selftest", ""),
  @("sim-truemmer",         "?test=truemmer&sim=300&pilot=2&seed=2", "520,900", "win", ""),   # ohne god: Dieser Pilot gewinnt 10 von 14 Reihen; seed=1 kippte am 25.12.2026 zufällig (BALANCE.md 27)
  @("sim-nebel",            "?test=nebel&ship=corsair&mods=welle_drohne,gewehr_laser_drohne,kanone_welle,streu_lader&co=rail&eq=boost:2,gen:2,cooler:1&wcool=2&sim=400&god=1&seed=1", "520,900", "win", ""),
  @("sim-schleich",         "?test=schleich&ship=falke&mods=licht&sim=300&god=1&seed=1", "520,900", "win", ""),   # still: Der Pilot feuert nie, das Licht macht den Riesen Platz
  @("sim-zitadelle",        "?test=zitadelle&$aegis&sim=400&god=1&seed=1", "520,900", "win", ""),
  @("sim-ez-morgenstern",   "?test=ez-morgenstern&sim=400&god=1&seed=1", "520,900", "win", ""),   # fliegt die Leihmaschine
  @("sim-guertel",          "?test=guertel&ship=aegis&mods=supernova:3,photonenfaecher:3,napalm:3,kugelhagel:3,breit:3&$strom&sim=700&god=1&seed=1", "520,900", "win", ""),
  @("sim-kernschmelze",     "?test=kernschmelze&ship=aegis&mods=supernova:4,photonenfaecher:4,napalm:4,kugelhagel:4,breit:4&eq=cooler:2,gen:2,shield:1,armor:1&eqlvl=3&wcool=3&sim=500&god=1&seed=1", "520,900", "win", ""),
  @("sim-schlund",          "?test=schlund&ship=aegis&mods=supernova:5,photonenfaecher:5,napalm:5,kugelhagel:5,breit:5&eq=cooler:2,gen:2,shield:1,armor:1&eqlvl=3&wcool=3&sim=700&god=1&seed=1", "520,900", "win", ""),
  @("sim-spiegelbild",      "?test=spiegelbild&ship=aegis&mods=supernova:6,photonenfaecher:6,gauss:6,plasmasturm:6&eq=cooler:2,gen:2,shield:1,armor:1&eqlvl=3&wcool=3&sim=600&god=1&seed=1", "520,900", "win", ""),
  @("sim-echo",             "?test=echo&ship=aegis&mods=supernova:7,photonenfaecher:7,gauss:7,plasmasturm:7&eq=cooler:2,gen:2,shield:1,armor:1&eqlvl=3&wcool=3&sim=900&god=1&seed=1", "520,900", "win", ""),
  @("sim-herzwerk",         "?test=herzwerk&ship=aegis&mods=supernova:8,photonenfaecher:8,gauss:8,plasmasturm:8&eq=cooler:2,gen:2,shield:1,armor:1&eqlvl=3&wcool=3&sim=800&god=1&seed=1", "520,900", "win", ""),
  @("sim-traeger",          "?test=traeger&$aegis&$strom&sim=600&god=1&seed=1", "520,900", "win", ""),
  @("sim-spiegelmeer",      "?test=spiegelmeer&ship=aegis&mods=supernova:5,photonenfaecher:5,gauss:5&$strom&sim=700&god=1&seed=1", "520,900", "win", ""),
  @("sim-zwielicht",        "?test=zwielicht&ship=aegis&mods=supernova:5,photonenfaecher:5,gauss:5&$strom&sim=900&god=1&seed=1", "520,900", "win", ""),
  @("sim-treibjagd",        "?test=treibjagd&ship=aegis&mods=supernova:7,photonenfaecher:7,gauss:7,plasmasturm:7&eq=cooler:2,gen:2,shield:1,armor:1&eqlvl=3&wcool=3&sim=700&god=1&seed=1", "520,900", "win", ""),
  @("sim-testgelaende", "?test=test&mods=prisma,flamme,blase_drohne&sim=20&seed=1", "900,900", "laeuft", ""),
  @("echtstart",        "", "390,844", "echt", ""),
  @("audiotest",        "?audiotest=1", "900,900", "audio", ""),
  @("hangar",           "?view=hangar&credits=9999", "900,1400", "ansicht", ""),
  @("werkstatt",        "?view=werkstatt&mods=laser,streu:2,welle_drohne&ups=3&credits=5000&sel=w%7Claser:1", "900,1400", "ansicht", ""),
  @("kampagne",         "?view=kampagne&done=11", "520,900", "ansicht", ""),
  @("spielstand",       "?view=spielstand", "520,900", "ansicht", ""),
  @("startseite",       "", "520,900", "ansicht", "")
)
if ($file) {
  foreach ($c in @($liste | Where-Object { $_[0] -like "selbsttest*" })) { $liste += , @(("datei-" + $c[0]), $c[1], $c[2], "selftest", $fileBase) }
  $liste += , @("datei-werkstatt",  "?view=werkstatt&mods=laser,streu:2,welle_drohne&ups=3&credits=5000", "900,1400", "ansicht", $fileBase)
}
if ($nur) {
  $namen = @($nur.Split(",") | ForEach-Object { $_.Trim() } | Where-Object { $_ })
  $fremd = @($namen | Where-Object { $n = $_; -not ($liste | Where-Object { $_[0] -eq $n }) })
  if ($fremd.Count) { throw "Unbekannte Prüfung: $($fremd -join ', ')" }
  if ($sollSchreiben) { throw "-sollSchreiben braucht alle Prüfungen, nicht -nur." }
  $liste = @($liste | Where-Object { $namen -contains $_[0] })
}
# Schreibt tools\soll.txt aus den Titeln eines fehlerfreien Laufs (Name -> Seitentitel)
function Write-Soll($titel) {
  $zeilen = @("# Sollwerte der Standardprüfung: Fingerabdruck des Selbsttests und Seitentitel der Zeitraffer-Läufe mit festem seed.",
              "# Je Zeile: Name der Prüfung, Tabulator, Wert. Adressen und Fenstergrößen stehen in tools\pruefen.ps1.",
              "# Erneuern mit: powershell -ExecutionPolicy Bypass -File tools\pruefen.ps1 -sollSchreiben",
              "# Wer Spielwerte, Gegner oder Level ändert, erneuert diese Datei im selben Commit.",
              ("fingerabdruck`t" + [regex]::Match($titel["selbsttest"], ' FP ([0-9a-f]{8})$').Groups[1].Value))
  foreach ($k in $titel.Keys) { if ($k -like "sim-*") { $zeilen += ($k + "`t" + $titel[$k]) } }
  [IO.File]::WriteAllLines($sollDatei, $zeilen, $utf8)
}
if ($teile -gt 1) {
  if ($merken -or $vergleichen -or $file) { throw "-teile geht nicht zusammen mit -merken, -vergleichen oder -file (dort werden Prüfungen miteinander verglichen)." }
  # Reihum verteilt; je Teil ein eigener Portbereich, damit kein Teil den Server eines anderen benutzt und mit ihm verliert.
  # Prüfungen mit echter Bildschleife (echt) messen in echter Zeit und laufen deshalb allein, nachdem alle anderen Teile fertig sind:
  # Neben sieben rechnenden Browsern liefert der Browser beim ersten Start sekundenlang keine Bilder (gemessen mit -teile 8).
  $allein = @($liste | Where-Object { $_[3] -eq "echt" }); $rest = @($liste | Where-Object { $_[3] -ne "echt" })
  function Start-Teil([int]$i, $namen) {
    $o = Join-Path $out "teil$i"; New-Item -ItemType Directory -Force $o | Out-Null
    $a = @("-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", "[Console]::OutputEncoding = [Text.Encoding]::UTF8; & '$PSCommandPath' -port $($port + 100 + 30 * $i) -out '$o' -nur '$($namen -join ',')' $(if ($base) { "-base '$base'" }) $(if ($bilder) { '-bilder' }); exit `$LASTEXITCODE")
    $q = Start-Process powershell -ArgumentList $a -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $o "lauf.txt") -RedirectStandardError (Join-Path $o "fehler.txt")
    $null = $q.Handle   # sonst fehlt später der Rückgabewert
    return , @($q, $o, $namen)
  }
  $teile = [Math]::Min($teile, $rest.Count); $laeufe = @()
  for ($i = 0; $i -lt $teile; $i++) { $laeufe += , (Start-Teil $i @(for ($j = $i; $j -lt $rest.Count; $j += $teile) { $rest[$j][0] })) }
  if ($allein.Count) { $laeufe += , @($null, $teile, @($allein | ForEach-Object { $_[0] })) }   # wird erst gestartet, wenn die anderen fertig sind
  $schlecht = 0; $anders = 0; $gelaufen = 0; $gelesen = @{}
  foreach ($l in $laeufe) {
    if (-not $l[0]) { $l = Start-Teil $l[1] $l[2] }
    $l[0].WaitForExit()
    $z = @([IO.File]::ReadAllLines((Join-Path $l[1] "lauf.txt"), $utf8) | Where-Object { $_ -match '^(OK|ABWEICHUNG|FEHLER) ' }); $z
    [IO.File]::ReadAllLines((Join-Path $l[1] "lauf.txt"), $utf8) | Where-Object { $_ -match '^Hinweis: (Bild|echtstart)' }
    foreach ($q in $z) { $f = [regex]::Match($q, '^(?:OK|ABWEICHUNG)\s+(\S+)\s+\[(.*?)\](?:  <- .*)?$'); if ($f.Success) { $gelesen[$f.Groups[1].Value] = $f.Groups[2].Value } }
    $gelaufen += @($z | ForEach-Object { ($_ -split '\s+')[1] } | Select-Object -Unique).Count; $anders += @($z | Where-Object { $_ -match '^ABWEICHUNG' }).Count
    if ($l[0].ExitCode -ne 0) { $schlecht++; "Teil mit $($l[2] -join ', ') endete mit Fehler. $([IO.File]::ReadAllText((Join-Path $l[1] 'fehler.txt')))" }
  }
  if ($schlecht -or $gelaufen -ne $liste.Count) { "GESAMT: FEHLER ($schlecht Teile fehlerhaft, $gelaufen von $($liste.Count) Prüfungen gelaufen)"; exit 1 }
  if ($sollSchreiben) {
    $titel = [ordered]@{}; foreach ($c in $liste) { if (-not $gelesen[$c[0]]) { "GESAMT: FEHLER (kein Titel von $($c[0]), tools\soll.txt NICHT geschrieben)"; exit 1 }; $titel[$c[0]] = $gelesen[$c[0]] }
    Write-Soll $titel; "tools\soll.txt geschrieben."
  }
  if ($anders) { "GESAMT: OK mit $anders ABWEICHUNG(EN) von den Vergleichswerten ($gelaufen Prüfungen, $teile Teile)" } else { "GESAMT: OK ($gelaufen Prüfungen, $teile Teile)" }
  exit 0
}
# Dieser Lauf wird ein zweites Mal gerechnet; der Titel muss derselbe sein (Zeitraffer wiederholbar).
$doppelt = @("sim-traeger", "sim-zwielicht")

function Test-Antwort([string]$adresse) { try { return (Invoke-WebRequest -UseBasicParsing ($adresse + "index.html") -TimeoutSec 3).StatusCode -eq 200 } catch { return $false } }
# Liefert die Adresse genau diesen Ordner aus? Verglichen werden index.html und alle Dateien unter js\ und css\.
function Test-GleicherStand([string]$adresse) {
  $wc = New-Object Net.WebClient
  $dateien = @("index.html") + @(Get-ChildItem -LiteralPath (Join-Path $root "js"), (Join-Path $root "css") -Recurse -File | ForEach-Object { $_.FullName.Substring($root.Length + 1) -replace '\\', '/' })
  foreach ($d in $dateien) {
    try { $fern = [Convert]::ToBase64String($wc.DownloadData($adresse + $d)) } catch { return $false }
    if ($fern -ne [Convert]::ToBase64String([IO.File]::ReadAllBytes((Join-Path $root $d)))) { return $false }
  }
  return $true
}
function Remove-Profil {
  $prof = Join-Path $out "profil"
  for ($i = 0; $i -lt 5 -and (Test-Path -LiteralPath $prof); $i++) {
    try { Remove-Item -LiteralPath $prof -Recurse -Force -Confirm:$false -ErrorAction Stop } catch { Start-Sleep -Milliseconds 400 }
  }
}
function Read-Titel([string]$datei) {
  $t = @{}
  if (Test-Path -LiteralPath $datei) {
    foreach ($z in [IO.File]::ReadAllLines($datei, $utf8)) {
      if ($z -match '^\s*#' -or $z.IndexOf("`t") -lt 0) { continue }
      $p = $z.Split("`t", 2); $t[$p[0]] = $p[1]
    }
  }
  return $t
}

$server = $null
$fehler = 0; $abweichungen = 0; $browser = $null
$titel = [ordered]@{}
try {
  # --- Adresse der Arbeitskopie finden ---
  if ($base) { "Geprüft wird $base (vorgegeben)." }
  else {
    $kandidaten = @("http://localhost:$port/")
    $m = [regex]::Match($root, '\\\.claude\\worktrees\\([^\\]+)$')
    if ($m.Success) { $kandidaten += "http://localhost:$port/.claude/worktrees/$($m.Groups[1].Value)/" }
    foreach ($k in $kandidaten) { if ((Test-Antwort $k) -and (Test-GleicherStand $k)) { $base = $k + "index.html"; break } }   # index.html ausdrücklich: serve.ps1 liefert sie nur im Wurzelordner von selbst
    if ($base) { "Geprüft wird $base (vorhandener Server)." }
    else {
      # eigener Server nur für diesen Lauf, auf dem ersten Port, auf dem niemand antwortet
      for ($p = $port; $p -lt $port + 20 -and -not $base; $p++) {
        if (Test-Antwort "http://localhost:$p/") { continue }
        $server = Start-Process powershell -ArgumentList @("-NoProfile", "-ExecutionPolicy", "Bypass", "-File", "`"$(Join-Path $root 'serve.ps1')`"", "-Port", "$p") -WindowStyle Hidden -PassThru
        for ($i = 0; $i -lt 40 -and -not $server.HasExited -and -not (Test-Antwort "http://localhost:$p/"); $i++) { Start-Sleep -Milliseconds 250 }
        if (-not $server.HasExited -and (Test-GleicherStand "http://localhost:$p/")) { $base = "http://localhost:$p/index.html" }
        else { if (-not $server.HasExited) { Stop-Process -Id $server.Id -Force }; $server = $null }
      }
      if ($base) { "Geprüft wird $base (eigener Server für diesen Lauf, Prozess $($server.Id)); auf Port $port lief kein Server mit diesem Stand." }
      else { $base = $fileBase; "Geprüft wird $base - kein Server erreichbar oder startbar." }
    }
  }

  # --- Vergleichswerte ---
  $soll = Read-Titel $sollDatei
  if (-not $soll.Count) { "Hinweis: tools\soll.txt fehlt oder ist leer - kein Vergleich mit den Sollwerten." }
  $alt = @{}
  if ($vergleichen) {
    $alt = Read-Titel (Join-Path (Join-Path $outBasis $vergleichen) "titel.txt")
    if (-not $alt.Count) { "Hinweis: tools\out\$vergleichen\titel.txt fehlt - kein Vergleich mit gemerkten Titeln." }
  }

  # --- Prüfungen ---
  Remove-Profil
  foreach ($c in $liste) {
    $name = $c[0]; $art = $c[3]
    $b = $(if ($c[4]) { $c[4] } else { $base })
    $r = $(if ($art -eq "regeln") { & $regelSkript -objekt } elseif ($art -eq "echt") { & $echt -base $b -out $out -objekt } else { & $shot -name $name -query $c[1] -size $c[2] -base $b -out $out -profilBehalten -objekt -ohneBild })
    if ($r.info) { "Hinweis: echtstart, $($r.info)" }
    $warum = @(); $anders = @()
    if ($r.timeout) { $warum += "Zeitüberschreitung" }
    if ($r.err) { $warum += "Fehlerleiste: $($r.err)" }
    if ($r.console) { $warum += "Konsole: $($r.console)" }
    $wert = $r.title   # was mit soll.txt verglichen wird
    switch ($art) {
      "selftest" { $fp = [regex]::Match($r.title, ' FP ([0-9a-f]{8})$')
                   if (-not $r.title.StartsWith("SELFTEST OK")) { $warum += "Selbsttest nicht OK" }
                   elseif (-not $fp.Success) { $warum += "Fingerabdruck fehlt" }
                   $wert = $fp.Groups[1].Value }
      "win"      { if (-not $r.title.StartsWith("SIM ") -or $r.title.IndexOf('"over":"win"') -lt 0) { $warum += "kein Sieg" } }
      "laeuft"   { if (-not $r.title.StartsWith("SIM ") -or $r.title.IndexOf('"ended":false') -lt 0) { $warum += "Lauf nicht wie erwartet" } }
      "regeln"   { if (-not $r.title.StartsWith("REGELN OK")) { $warum += "neue Verstöße gegen die Vorgaben; Einzelheiten: tools\regeln.ps1" } }
      "echt"     { if (-not $r.title.StartsWith("ECHTSTART OK")) { $warum += "echter Start fehlerhaft" } }
      "audio"    { if (-not $r.title.StartsWith("AUDIOTEST OK") -or $r.title.IndexOf('"fehler":0') -lt 0) { $warum += "Tonprüfung nicht OK" } }
      "ansicht"  { if ($r.title -ne $spielname) { $warum += "Titel ist nicht der Spielname" } }
    }
    $sollName = $(if ($art -eq "selftest") { "fingerabdruck" } else { $name })
    if ($name -like "datei-selbsttest*") {
      $k = $name.Substring(6)
      if ($titel.Contains($k) -and $titel[$k] -ne $r.title) { $warum += "weicht vom Selbsttest über den Server ab" }
    }
    if ($soll.ContainsKey($sollName) -and $soll[$sollName] -ne $wert) { $anders += "soll.txt: $($soll[$sollName])" }
    if ($alt.ContainsKey($name) -and $alt[$name] -ne $r.title) { $anders += "gemerkt ($vergleichen): $($alt[$name])" }
    $titel[$name] = $r.title
    if ($doppelt -contains $name) {
      $r2 = & $shot -name ($name + "-wdh") -query $c[1] -size $c[2] -base $b -out $out -profilBehalten -objekt -ohneBild
      if ($r2.title -ne $r.title) { $warum += "zweiter Lauf liefert einen anderen Titel: $($r2.title)" }
    }
    if ($warum.Count) { $fehler++; "FEHLER      {0,-17} [{1}]  <- {2}" -f $name, $r.title, ($warum -join "; ") }
    elseif ($anders.Count) { $abweichungen++; "ABWEICHUNG  {0,-17} [{1}]  <- {2}" -f $name, $r.title, ($anders -join "; ") }
    else { "OK          {0,-17} [{1}]" -f $name, $r.title }
  }

  # --- Bilder, zuletzt und am Stück ---
  foreach ($c in $liste) {
    if ($c[3] -eq "regeln" -or (-not ($bilder -or $merken) -and $c[3] -ne "ansicht")) { continue }
    $png = Join-Path $out ($c[0] + ".png"); if (Test-Path -LiteralPath $png) { Remove-Item -LiteralPath $png -Force -Confirm:$false }
    for ($versuch = 1; $versuch -le 3; $versuch++) {   # Fehlschläge sind die Ausnahme (Messung in aufnahme.ps1) und stehen mit Grund im Protokoll
      if (-not $browser) { $browser = Start-Aufnahme (Join-Path $out "profil"); $browser.verworfen | ForEach-Object { "Hinweis: Bilder, $_" } }
      $grund = Save-Aufnahme $browser ($(if ($c[4]) { $c[4] } else { $base }) + $c[1]) $c[2] $png
      if (-not $grund) { break }
      Stop-Aufnahme $browser; $browser = $null
      if ($versuch -lt 3) { "Hinweis: Bild von $($c[0]) fehlte ($grund), Versuch $($versuch + 1) von 3." }
    }
    if ($grund -or -not (Test-Path -LiteralPath $png)) { $fehler++; "FEHLER      {0,-17} kein Bild: {1}" -f $c[0], $grund }
  }

  # --- Titel merken, Sollwerte schreiben ---
  if ($merken) {
    $zeilen = @("# Titel der Standardprüfung, geschrieben von tools\pruefen.ps1 -merken $merken. Je Zeile: Name, Tabulator, Seitentitel.")
    foreach ($k in $titel.Keys) { $zeilen += ($k + "`t" + $titel[$k]) }
    [IO.File]::WriteAllLines((Join-Path $out "titel.txt"), $zeilen, $utf8)
    "Titel und Bilder unter $out abgelegt."
  }
  if ($sollSchreiben) {
    if ($fehler) { "tools\soll.txt NICHT geschrieben: erst die Fehler beheben." }
    else {
      Write-Soll $titel
      "tools\soll.txt geschrieben."
    }
  }
} finally {
  Stop-Aufnahme $browser
  Remove-Profil
  if ($server -and -not $server.HasExited) { Stop-Process -Id $server.Id -Force; "Eigener Server (Prozess $($server.Id)) beendet." }
  $n = $liste.Count
  if ($fehler) { "GESAMT: FEHLER ($fehler von $n Prüfungen, $abweichungen Abweichungen)" }
  elseif ($abweichungen) { "GESAMT: OK mit $abweichungen ABWEICHUNG(EN) von den Vergleichswerten ($n Prüfungen)" }
  else { "GESAMT: OK ($n Prüfungen)" }
}
if ($fehler) { exit 1 } else { exit 0 }
