/* Waffen: Grundschuss, Basiswaffen, von Hand definierte Fusionen und die Regelwerte der erzeugten Fusionen.
   Die erzeugten Fusionen selbst legt js/model/catalog.js beim Laden an. */
(function () {
  'use strict';
  const SP = window.SP;

  /* ---------- Waffen ----------
     Alle Waffen leiten sich vom Grundschuss ab (WEAPON_BASE); m verändert ihr Profil:
       form   – Geschossart: bullet | orb | flame | beam | front (Stoßwelle, Regeln in SP.STOSS)
       dmg, rate, speed, size, range, width – Multiplikatoren
       count, arc, jitter, pierce, burn     – Zuschläge
       explode – Explosionsradius
       heat   – Hitzefaktor (siehe SP.HEAT)
       wave, homing – Eigenschaft der Basiswaffen Pendellauf (Kennung welle) und Suchdrohnen (rocket: Raketen gibt es nicht mehr)
       frost  – Kälte je Treffer (Strahl: je Sekunde), chain – Sprünge auf weitere Gegner, hold – Sekunden, die ein Treffer das
                Ziel festhält (Werte der Zustände: SP.ZUSTAND in balance.js, Programm: js/game/states.js)
       prall  – so oft prallt der Schuss auf Stufe 1 ab: von Gegnern, Gelände, seitlichem und oberem Rand; Strahlen knicken ab, Fronten kehren um
                (Werte SP.GUMMI, Programm js/game/gummi.js), sprung = so viel weiter sucht er danach sein nächstes Ziel
       ring   – jeder Treffer löst eine Ringwelle mit diesem Radius aus, blend = Sekunden, die der Treffer das Ziel blendet (es feuert
                nicht), fern = die Welle geht vom Ziel aus (alles drei: js/game/fronts.js)
       form 'aura' – wirkt nur am eigenen Schiff (rohe Stoffe)
     art    = Rolle einer Basiswaffe: 'traeger' schießt allein brauchbar · 'roh' Rohstoff, allein praktisch nutzlos ·
              'form' Formgeber, allein sichtbar, aber schwach. Der Wert von Rohstoff und Formgeber steckt in der Fusion.
     kern   = Profil, das eine Basiswaffe in ihre erzeugten Fusionen einbringt (sonst m): ein Profil oder die Kennung einer
              anderen Waffe. So bleiben Fusionen stark, obwohl die Zutat allein schwach ist.
     grund  = Fusion, die in älteren Kennungen als Zutat steckt (laser in rail, breit, …) und dort wie eine Basiswaffe zählt.
     zutat  = Fusion, die der Händler wie eine Basiswaffe aus dem Lager verbaut (andere fertige Fusionen rührt er nicht an).
     unlock = Anzahl abgeschlossener Missionen, ab der die Basiswaffe kaufbar ist und droppt.
     from   = Fusionsrezept (Basiswaffen); weitere Wege, etwa über Licht statt Laser, ergänzt js/model/catalog.js.
     einzel = true: von Hand gebaute Waffe (Signaturwaffen). from nennt beliebig viele Basiswaffen; sie bestimmen Aussehen, Eigenschaften
              und Preis. Sie entsteht nur aus genau diesem Satz, auf jedem Weg, und behält ihre eigenen Werte (kein Erbe).
     color  = [Hauptfarbe, Kernfarbe, Glutfarbe] – jede Waffe hat eine eigene Hauptfarbe; Kern (sonst Weiß) und Glut
              (sonst Rot) sind optional. Die Form der Geschosse ergibt sich aus den enthaltenen Basiswaffen (drawShot).
     rainbow = Farbe wechselt laufend.
     Die Reihenfolge der Einträge trägt Bedeutung (Sortierung im Inventar, Wahl des Fusionswegs) und darf nicht
     geändert werden; Neues kommt ans Ende seiner Gruppe.                                                        */
  SP.WEAPON_BASE = { dmg: 10, rate: 3, speed: 560, jitter: 0.012, crit: 0.05 };   // Grundschuss: Schaden, Schüsse/s, Geschosstempo, Streuung, Krit-Chance ohne Schiff

  SP.START_WEAPON = 'blase';   // damit beginnt jeder neue Spielstand; sie feuert auch, wenn alle Fassungen leer sind
  /* Kennungen, die es nicht mehr gibt: alt → neu, gleiche Stufe und Upgrades. Gilt überall, wo ein Waffenschlüssel gelesen
     wird (SP.parseKey, SP.migrateId), auch in alten Spielständen. */
  SP.WEAPON_ALIAS = { pistole: 'blase' };
  SP.MODULES = {
    /* Basis – Läufe */
    kanone: { name: 'Schnellfeuer', art: 'traeger', price: 1200, unlock: 0, color: ['#4d8dff', '#dbe8ff'],
      desc: 'Fast doppelte Schussfrequenz, dafür schwächere Einzeltreffer.',
      m: { rate: 1.9, dmg: 0.62, jitter: 0.04 } },
    gewehr: { art: 'form', name: 'Scharfschützen\u00ADgewehr', /* \u00AD = weiches Trennzeichen: bricht nur in schmalen Kacheln um */ price: 1200, unlock: 0, color: ['#66ff5a', '#eaffd0'],
      desc: 'Formgeber: ein seltener, dünner Schuss, der selbst auf den nächsten Gegner in der Nähe zielt und ein Ziel durchschlägt. Allein schwach; in einer Fusion zielt die ganze Waffe selbst.',
      m: { speed: 2.4, dmg: 2.2, rate: 0.2, pierce: 1, heat: 2 }, kern: { speed: 2.4, dmg: 4.5, rate: 0.2, pierce: 1, heat: 4 } },
    streu: { name: 'Streulauf', art: 'form', price: 1200, unlock: 0, color: ['#cf6bff', '#f3e0ff'],
      desc: 'Formgeber: drei schwache Kügelchen im Fächer. Allein kaum eine Waffe; in einer Fusion verschießt die ganze Waffe einen Fächer.',
      m: { count: 2, arc: 0.34, dmg: 0.16, heat: 0.45 }, kern: { count: 2, arc: 0.34, dmg: 0.6 } },
    laser: { name: 'Laser', from: ['strahl', 'licht'], grund: true, zutat: true, color: ['#ff2e4d'],
      desc: 'Gebündeltes Licht: ein Dauerstrahl, der zwei Ziele durchdringt und das dritte trifft.',
      m: { form: 'beam', dmg: 1.45, pierce: 2 } },
    /* Basis – Munition */
    /* Startwaffe: Schaden, Schussfolge und Hitze je Sekunde der früheren Pistole (37 × 1,11/s, 5,1/s) */
    blase: { name: 'Energieblase', art: 'traeger', price: 500, unlock: 0, color: ['#4de4ff', '#dcfaff'],
      desc: 'Startwaffe: gut eine große Energiekugel pro Sekunde, geradeaus. Wer trifft, zerstört fast alles mit einem Treffer und streift, was dicht daneben fliegt.',
      m: { form: 'orb', dmg: 3.7, speed: 0.65, size: 2, rate: 0.37, explode: 24, heat: 1.64 } },
    flamme: { name: 'Feuer', art: 'roh', price: 500, unlock: 0, color: ['#ff7a1a', '#ffe14d', '#ff2e1a'],
      desc: 'Rohstoff: Flammen züngeln um das eigene Schiff; nur wer es berührt, brennt. Mit der Energieblase wird daraus eine Rakete, mit dem Energiestrahl ein Flammenwerfer.',
      m: { form: 'aura', dmg: 0.2, rate: 0.7, burn: 3 }, kern: 'flammenwerfer' },

    /* Fusionen */
    sturm: { name: 'Sturmgewehr', from: ['kanone', 'gewehr'], color: ['#45ff8a', '#ffffff'],
      desc: 'Superschnelles Gewehr: hohe Frequenz, schnelle durchschlagende Geschosse.',
      m: { form: 'bullet', rate: 1.8, dmg: 1.05, speed: 1.9, pierce: 1, jitter: 0.03 } },
    flak: { name: 'Flak-Batterie', from: ['kanone', 'streu'], color: ['#a9b4ff', '#eef0ff'],
      desc: 'Schneller Splitterfächer, dessen Geschosse beim Einschlag detonieren.',
      m: { form: 'bullet', rate: 1.7, count: 2, arc: 0.38, dmg: 0.5, explode: 22, heat: 0.77 } },
    puls: { name: 'Pulslaser', from: ['kanone', 'laser'], color: ['#df9bff', '#f6e6ff'],
      desc: 'Rasend schnelle Laserimpulse, durchschlagen ein Ziel.',
      m: { form: 'bullet', rate: 2.4, dmg: 0.75, speed: 2.4, pierce: 1 } },
    brand: { name: 'Brandgeschosse', from: ['kanone', 'flamme'], color: ['#ff6a1f', '#ffffff', '#ff5a1a'],
      desc: 'Schnellfeuer mit brennenden Geschossen – starker Schaden über Zeit.',
      m: { form: 'bullet', rate: 1.8, dmg: 0.9, burn: 14 } },
    repet: { name: 'Plasma-Repetierer', from: ['kanone', 'blase'], color: ['#2ef0ff', '#e0ffff'],
      desc: 'Energieblasen in schneller Folge.',
      m: { form: 'orb', rate: 1.6, dmg: 1.15, size: 1.3, speed: 0.9, explode: 18 } },
    splitter: { name: 'Splitterlauf', from: ['gewehr', 'streu'], color: ['#b8ffb0', '#ffffff'],
      desc: 'Enger Fächer aus drei schnellen, durchschlagenden Geschossen.',
      m: { form: 'bullet', count: 2, arc: 0.22, dmg: 0.75, speed: 1.8, pierce: 1 } },
    rail: { name: 'Railgun', from: ['gewehr', 'laser'], color: ['#9d6bff', '#e6dcff'],
      desc: 'Schuss, schneller als das Auge: trifft jeden auf seiner Bahn einmal mit voller Wucht.',
      m: { form: 'beam', dmg: 1.7, pierce: 99, width: 1.7 } },
    lanze: { name: 'Thermallanze', from: ['gewehr', 'flamme'], color: ['#ffd21a', '#ffffff', '#ff5a1a'],
      desc: 'Gebündelter Flammenstrahl mit mehr als doppelter Reichweite.',
      m: { form: 'flame', dmg: 0.42, rate: 5, speed: 0.75, range: 1.7, jitter: 0.05, burn: 8 } },
    ion: { name: 'Ionenlanze', from: ['gewehr', 'blase'], color: ['#2effc0', '#e0fff5'],
      desc: 'Schnelle, schwere Energieladung, die mehrere Ziele durchschlägt.',
      m: { form: 'orb', speed: 1.5, dmg: 2.2, pierce: 3, rate: 0.8, size: 1.5 } },
    breit: { name: 'Breitbandstrahl', from: ['streu', 'laser'], color: ['#ff3dd0', '#ffe6fa'],
      desc: 'Drei breite Strahlen, die alles in ihrer Bahn gleichzeitig treffen.',
      m: { form: 'beam', count: 2, arc: 0.24, dmg: 0.6, width: 3.2, pierce: 99, heat: 0.36 } },
    feuersturm: { name: 'Feuersturm', from: ['streu', 'flamme'], color: ['#ff8a3d', '#ffe14d', '#ff2e6a'],
      desc: 'Weiter Flammenkegel, ideal gegen Schwärme auf kurze Distanz.',
      m: { form: 'flame', count: 2, arc: 0.7, dmg: 0.2, rate: 5, speed: 0.6, jitter: 0.12, burn: 6, heat: 0.87 } },
    schrot: { name: 'Plasmaschrot', from: ['streu', 'blase'], color: ['#5a7dff', '#dce6ff'],
      desc: 'Fächer aus drei Energieblasen.',
      m: { form: 'orb', count: 2, arc: 0.4, dmg: 0.85, rate: 0.85, speed: 0.85, size: 1.6, explode: 20, heat: 0.75 } },
    hitze: { name: 'Hitzestrahl', from: ['laser', 'flamme'], color: ['#ff3d2e', '#ffd23d', '#ff8a1a'],
      desc: 'Laserstrahl, der sein Ziel dauerhaft in Brand setzt.',
      m: { form: 'beam', dmg: 1.6, burn: 16 } },
    photon: { name: 'Photonen\u00ADgeschoss', from: ['laser', 'blase'], color: ['#dff0ff', '#6ab8ff'],
      desc: 'Gleißende Lichtkugel, sehr schnell, durchdringt alle Ziele.',
      m: { form: 'orb', speed: 2, dmg: 2, pierce: 99, size: 1.4, rate: 0.9 } },
    explosiv: { name: 'Brandrakete', from: ['flamme', 'blase'], color: ['#ff7a2e', '#ffffff', '#ff6a1a'],
      desc: 'Ungesteuerte Rakete: fliegt geradeaus, explodiert mit großem Radius und setzt ihr Ziel in Brand.',
      m: { form: 'bullet', dmg: 1.9, rate: 0.85, size: 1.4, explode: 70, burn: 5, heat: 1.45 } },

    /* Dreifach-Fusionen: from nennt die drei Basismodule. Herstellbar aus einer beliebigen
       Zweier-Fusion dieser Module plus dem fehlenden dritten Basismodul.                    */
    kugelhagel: { name: 'Kugelhagel', from: ['kanone', 'gewehr', 'streu'], color: ['#a8ffc8', '#ffffff'],
      desc: 'Sturmgewehr im Dreierfächer: schnell, präzise, durchschlagend.',
      m: { form: 'bullet', rate: 1.8, count: 2, arc: 0.22, dmg: 0.6, speed: 1.8, pierce: 1, heat: 0.75 } },
    gauss: { name: 'Gauss-Repetierer', from: ['kanone', 'gewehr', 'laser'], color: ['#c04dff', '#f0dcff'],
      desc: 'Extrem schnelle Laserimpulse, die mehrere Ziele durchschlagen.',
      m: { form: 'bullet', rate: 2.6, dmg: 1.0, speed: 2.6, pierce: 3 } },
    drachen: { name: 'Drachenatem-Gewehr', from: ['kanone', 'gewehr', 'flamme'], color: ['#ff7038', '#d8ffd0', '#ff5a1a'],
      desc: 'Schnelle, durchschlagende Brandgeschosse mit starkem Feuerschaden.',
      m: { form: 'bullet', rate: 1.8, dmg: 1.25, speed: 1.9, pierce: 1, burn: 18 } },
    ionensturm: { name: 'Ionensturm', from: ['kanone', 'gewehr', 'blase'], color: ['#2effe6', '#ffffff'],
      desc: 'Ionenlanzen in schneller Folge.',
      m: { form: 'orb', rate: 1.8, dmg: 1.42, speed: 1.8, pierce: 3, size: 1.3, heat: 0.89 } },
    pulsfaecher: { name: 'Pulsfächer', from: ['kanone', 'streu', 'laser'], color: ['#d56bff', '#f6e6ff'],
      desc: 'Dreierfächer aus rasenden Laserimpulsen.',
      m: { form: 'bullet', rate: 2.2, count: 2, arc: 0.3, dmg: 0.5, speed: 2.4, pierce: 1, heat: 0.67 } },
    brandhagel: { name: 'Brandhagel', from: ['kanone', 'streu', 'flamme'], color: ['#ff5f1f', '#ffffff', '#ff6a1a'],
      desc: 'Flak-Fächer, dessen Splitter detonieren und Gegner in Brand setzen.',
      m: { form: 'bullet', rate: 1.7, count: 2, arc: 0.38, dmg: 0.5, burn: 12, explode: 24, heat: 0.67 } },
    plasmasturm: { name: 'Plasmasturm', from: ['kanone', 'streu', 'blase'], color: ['#4d6aff', '#e0e6ff'],
      desc: 'Schneller Fächer aus Energieblasen.',
      m: { form: 'orb', rate: 1.8, count: 2, arc: 0.4, dmg: 0.584, size: 1.3, speed: 0.9, explode: 20, heat: 0.475 } },
    thermopuls: { name: 'Thermopuls', from: ['kanone', 'laser', 'flamme'], color: ['#ff7440', '#dbe8ff', '#ff5a1a'],
      desc: 'Laserimpulse im Schnellfeuer, die ihr Ziel entzünden.',
      m: { form: 'bullet', rate: 2.4, dmg: 0.8, speed: 2.4, pierce: 1, burn: 18 } },
    photonenbombe: { name: 'Photonenbombe', from: ['kanone', 'laser', 'blase'], color: ['#ffffff', '#3dc8ff'],
      desc: 'Photonenladungen in rascher Folge, die mit großem Radius detonieren.',
      m: { form: 'orb', rate: 1.3, dmg: 2.0, speed: 1.6, size: 1.7, explode: 80 } },
    napalm: { name: 'Napalmwerfer', from: ['kanone', 'flamme', 'blase'], color: ['#ff5f24', '#a9ffd0', '#ff5a1a'],
      desc: 'Explosivgeschosse im Schnellfeuer mit kräftiger Brandwirkung.',
      m: { form: 'bullet', rate: 1.5, dmg: 1.35, size: 1.3, explode: 65, burn: 10 } },
    prisma: { name: 'Prismen-Railgun', from: ['gewehr', 'streu', 'laser'], color: ['#ff9df0', '#ffffff'], rainbow: true,
      desc: 'Drei Railgun-Schüsse im Fächer, jeder trifft alles auf seiner Bahn einmal.',
      m: { form: 'beam', count: 2, arc: 0.3, dmg: 0.85, pierce: 99, heat: 0.6 } },
    drachenfaecher: { name: 'Drachenfächer', from: ['gewehr', 'streu', 'flamme'], color: ['#ffc21a', '#ffffff', '#ff2e6a'],
      desc: 'Drei weitreichende Flammenlanzen im Fächer.',
      m: { form: 'flame', count: 2, arc: 0.5, dmg: 0.22, rate: 5, speed: 0.75, range: 1.6, jitter: 0.06, burn: 8, heat: 0.76 } },
    ionenfaecher: { name: 'Ionenfächer', from: ['gewehr', 'streu', 'blase'], color: ['#4dffd0', '#ffffff'],
      desc: 'Drei schnelle Ionenladungen, die mehrere Ziele durchschlagen.',
      m: { form: 'orb', count: 2, arc: 0.3, dmg: 1.2, rate: 0.85, speed: 1.4, pierce: 3, size: 1.4, heat: 0.9 } },
    sonnenlanze: { name: 'Sonnenlanze', from: ['gewehr', 'laser', 'flamme'], color: ['#ffe14d', '#ffffff', '#ff5a1a'],
      desc: 'Railgun-Schuss durch alles auf seiner Bahn, der jedes getroffene Ziel entzündet.',
      m: { form: 'beam', dmg: 2.25, pierce: 99, width: 1.5, burn: 18 } },
    photonenlanze: { name: 'Photonenlanze', from: ['gewehr', 'laser', 'blase'], color: ['#c8dcff', '#9d6bff'],
      desc: 'Gewaltige Lichtladung mit extremem Tempo, durchdringt alle Ziele.',
      m: { form: 'orb', speed: 2.4, dmg: 2.9, pierce: 99, size: 1.8, rate: 0.9, heat: 1.4 } },
    panzerbrecher: { name: 'Panzerbrecher', from: ['gewehr', 'flamme', 'blase'], color: ['#ff7a4d', '#3db8ff', '#ff6a1a'],
      desc: 'Schweres Hochgeschwindigkeitsgeschoss, das durchschlägt und explodiert.',
      m: { form: 'bullet', speed: 1.8, dmg: 2.8, rate: 0.8, pierce: 1, explode: 60, burn: 8, size: 1.4, heat: 2.15 } },
    glutvorhang: { name: 'Glutvorhang', from: ['streu', 'laser', 'flamme'], color: ['#ff5a3d', '#ff5ad9', '#ffb01a'],
      desc: 'Drei breite Strahlen, die alles in ihrer Bahn treffen und in Brand setzen.',
      m: { form: 'beam', count: 2, arc: 0.24, width: 3.5, dmg: 0.65, pierce: 99, burn: 14, heat: 0.36 } },
    photonenfaecher: { name: 'Photonenfächer', from: ['streu', 'laser', 'blase'], color: ['#f0f8ff', '#cf6bff'],
      desc: 'Drei Photonengeschosse gleichzeitig, jedes durchdringt alle Ziele.',
      m: { form: 'orb', count: 2, arc: 0.32, speed: 2, dmg: 1.15, pierce: 99, size: 1.3, rate: 0.9, heat: 0.92 } },
    streubomben: { name: 'Streubomben', from: ['streu', 'flamme', 'blase'], color: ['#ff8a5a', '#6a8cff', '#ff6a1a'],
      desc: 'Fächer aus drei Explosivgeschossen.',
      m: { form: 'bullet', count: 2, arc: 0.4, dmg: 0.85, rate: 0.85, explode: 55, burn: 5, size: 1.3 } },
    supernova: { name: 'Supernova', from: ['laser', 'flamme', 'blase'], color: ['#eaf2ff', '#ff7a2e', '#ff5a1a'],
      desc: 'Weißglühende Lichtkugel: durchdringt alles, detoniert bei jedem Treffer und verbrennt.',
      m: { form: 'orb', speed: 1.6, dmg: 2.2, rate: 0.9, pierce: 99, size: 1.6, explode: 50, burn: 14 } },

    /* Basiswaffen mit kombinierbarer Eigenschaft (Wellenbahn, Rakete, Zielsuche). Ihre Fusionen mit allen anderen
       Waffen werden nach festen Regeln erzeugt. */
    welle: { name: 'Pendellauf', art: 'form', price: 1500, unlock: 0, color: ['#3dffd0'],
      desc: 'Formgeber: schwache Geschosse in Schlangenlinien. In einer Fusion bestreicht die ganze Waffe eine breite Bahn.',
      m: { wave: 1, dmg: 0.52, rate: 0.9, heat: 0.7 }, kern: { wave: 1, dmg: 0.85, rate: 1.3 } },
    drohne: { name: 'Suchdrohnen', art: 'form', price: 2000, unlock: 1, color: ['#8e86ff', '#ffffff'],
      desc: 'Formgeber: kleine, schwache Drohnen, die sich ihr Ziel selbst suchen. In einer Fusion sucht die ganze Waffe.',
      m: { homing: 1, dmg: 0.8, rate: 0.5, speed: 0.55, size: 1, heat: 0.8 }, kern: { homing: 1, dmg: 0.85, rate: 0.7, speed: 0.55, size: 1.2 } },
    /* Kanone: lädt sich sichtbar auf (charge) und wird von Hand ausgelöst – ein einzelnes, sehr starkes Geschoss.
       Ihre Eigenschaft „aufladend" lässt sich mit jeder anderen Waffe kombinieren: die Fusion ist deren Superwaffe
       (Regeln in SP.TRAITS.base.lader, Programm in js/model/catalog.js). */
    lader: { name: 'Kanone', art: 'form', price: 2000, unlock: 0, color: ['#9fd0ff', '#ffffff', '#3d7dff'],
      desc: 'Formgeber: lädt sich sichtbar auf und feuert auf Knopfdruck einen kleinen Schuss. Ihr Wert steckt in der Fusion: Sie macht aus fast jeder Waffe deren Superwaffe.',
      m: { charge: 1, dmg: 3.6, rate: 0.13, speed: 0.9, size: 1.8, pierce: 1, heat: 4 } },

    /* ---------- Energiestrahl, Rohstoffe und ihre Zweier ---------- */
    strahl: { name: 'Energiestrahl', art: 'traeger', price: 1500, unlock: 1, color: ['#3de0ff', '#f0fdff'],
      desc: 'Dauerstrahl geradeaus: trifft sofort, solange du unter dem Ziel bleibst, und endet am ersten Gegner.',
      m: { form: 'beam', dmg: 1.2 } },
    eis: { name: 'Eis', art: 'roh', price: 500, unlock: 1, color: ['#a8f0ff', '#ffffff', '#5ab8ff'],
      desc: 'Rohstoff: Reif überzieht das eigene Schiff; nur wer es berührt, wird langsamer. In einer Fusion friert die Waffe Gegner ein.',
      m: { form: 'aura', dmg: 0.1, rate: 0.7, frost: 1 } },
    blitz: { name: 'Elektro', art: 'roh', price: 500, unlock: 0, color: ['#d9b3ff', '#ffffff', '#8a5aff'],
      desc: 'Rohstoff: Funken laufen über das eigene Schiff und tun fast nichts. In einer Fusion springt der Schuss von Gegner zu Gegner.',
      m: { form: 'aura', dmg: 0.15, rate: 0.7 } },
    licht: { name: 'Licht', art: 'roh', price: 500, unlock: 0, color: ['#fff6c0', '#ffffff'],
      desc: 'Rohstoff: ein schwaches Leuchten um das eigene Schiff. In einer Fusion durchdringt der Schuss seine Ziele.',
      m: { form: 'aura', dmg: 0.05, rate: 0.7 } },
    flammenwerfer: { name: 'Flammenwerfer', from: ['flamme', 'strahl'], zutat: true, color: ['#ff9a2e', '#ffe14d', '#ff2e1a'],
      desc: 'Kurze Reichweite, trifft alles im Kegel und setzt Gegner in Brand.',
      m: { form: 'flame', dmg: 0.3, rate: 5, speed: 0.6, jitter: 0.2, burn: 6 } },
    impuls: { name: 'Impulslauf', from: ['kanone', 'strahl'], color: ['#5ac8ff', '#ffffff'],
      desc: 'Der Strahl in Stücken: zwei Reihen schneller Impulse nebeneinander.',
      m: { form: 'bullet', count: 1, arc: 0, rate: 1.5, dmg: 0.62, speed: 2.2, jitter: 0.004, heat: 0.62 } },
    zielstrahl: { name: 'Zielstrahl', from: ['gewehr', 'strahl'], color: ['#4dffa0', '#f0fff6'],
      desc: 'Dünner Strahl, der selbst auf den nächsten Gegner in der Nähe schwenkt und ein Ziel durchdringt.',
      m: { form: 'beam', dmg: 1.5, width: 0.7, pierce: 1 } },
    strahlfaecher: { name: 'Strahlenfächer', from: ['streu', 'strahl'], color: ['#7a9dff', '#ffe0f7'],
      desc: 'Drei dünne Strahlen im Fächer, jeder endet an seinem ersten Ziel.',
      m: { form: 'beam', count: 2, arc: 0.36, dmg: 0.62, width: 0.8, heat: 0.45 } },
    berststrahl: { name: 'Berststrahl', from: ['blase', 'strahl'], color: ['#8dffe0', '#fff8d6'],
      desc: 'Blasen laufen im Strahl mit und platzen am Ziel: Dauerschaden mit kleinen Explosionen.',
      m: { form: 'beam', dmg: 1.45, explode: 48 } },
    frostkugel: { name: 'Frostkugel', from: ['blase', 'eis'], color: ['#7ad8ff', '#ffffff', '#3d8aff'],
      desc: 'Große Eiskugel: Der erste Treffer bremst, der zweite friert das Ziel ein.',
      m: { form: 'orb', dmg: 4.2, speed: 0.7, size: 2.1, rate: 0.38, frost: 2, heat: 2.2 } },
    froststrahl: { name: 'Froststrahl', from: ['strahl', 'eis'], color: ['#b0e4ff', '#ffffff', '#3d8aff'],
      desc: 'Eisiger Dauerstrahl: bremst sofort und friert ein, was zwei Sekunden darin bleibt.',
      m: { form: 'beam', dmg: 1.5, frost: 2 } },
    frosthagel: { name: 'Frosthagel', from: ['kanone', 'eis'], color: ['#8af0f0', '#ffffff', '#3d8aff'],
      desc: 'Schnelle Eissplitter: viele kleine Treffer bremsen und frieren nach und nach ein.',
      m: { form: 'bullet', rate: 1.9, dmg: 0.8, jitter: 0.04, frost: 0.5 } },
    elektroschuss: { name: 'Elektroschuss', from: ['blase', 'blitz'], color: ['#c58cff', '#ffffff', '#8a5aff'],
      desc: 'Trifft, hält das Ziel kurz fest und springt sofort auf einen weiteren Gegner über.',
      m: { form: 'orb', dmg: 4.0, speed: 1, size: 1.6, rate: 0.4, chain: 1, hold: 0.6, heat: 2.1 } },
    lichtbogen: { name: 'Lichtbogen', from: ['strahl', 'blitz'], color: ['#a86aff', '#f6eaff', '#8a5aff'],
      desc: 'Knisternder Strahl, der vom Ziel auf zwei weitere Gegner überspringt.',
      m: { form: 'beam', dmg: 1.4, chain: 2 } },
    funkenhagel: { name: 'Funkenhagel', from: ['kanone', 'blitz'], color: ['#e08cff', '#ffffff', '#8a5aff'],
      desc: 'Schnellfeuer aus Funken: jeder Treffer springt auf einen Nachbarn über.',
      m: { form: 'bullet', rate: 1.9, dmg: 0.74, jitter: 0.04, chain: 1 } },
    kanone_blase_strahl: { name: 'Berstimpulse', from: ['kanone', 'blase', 'strahl'], color: ['#5affc8', '#ffffff'],
      desc: 'Zwei Reihen schneller Impulse, jeder platzt am Ziel.',
      m: { form: 'bullet', count: 1, arc: 0, rate: 1.5, dmg: 0.68, speed: 2.2, jitter: 0.004, size: 1.3, explode: 36, heat: 0.62 } },
    stoss: { name: 'Stoßwelle', art: 'traeger', price: 1500, unlock: 1, color: ['#6cf5b8', '#f0fff8'],
      desc: 'Breite Druckfront: trifft alles vor dir einmal und wirft kleine Gegner zurück, verebbt aber nach kurzer Strecke. Am härtesten ganz nah.',
      m: { form: 'front', dmg: 5.5, rate: 0.24, arc: 1.5 } },

    /* ---------- Gummigeschoss und seine von Hand gebauten Fusionen (Werte des Abprallens: SP.GUMMI) ---------- */
    gummi: { name: 'Gummigeschoss', art: 'form', price: 1500, unlock: 1, color: ['#93ff4d', '#f4ffe0', '#2fd46a'],
      desc: 'Formgeber: ein zäher Gummiball, der von Gegnern, Wänden und vom Bildrand abprallt und dabei jedes Mal schwächer wird. Allein schwach; in einer Fusion prallt die ganze Waffe ab.',
      m: { prall: 2, dmg: 1.15, rate: 0.4, speed: 0.95, size: 1.5, heat: 0.8 }, kern: { prall: 2, dmg: 1.2, rate: 0.8, speed: 0.95, size: 1.5 } },
    kanone_gummi: { name: 'Flummihagel', from: ['kanone', 'gummi'], color: ['#6fe0ff', '#f4ffe0'],
      desc: 'Schnellfeuer aus kleinen Flummis: Was nicht trifft, kommt von der Wand zurück.',
      m: { prall: 2, rate: 1.9, dmg: 0.67, jitter: 0.07, speed: 0.95, size: 1.3, heat: 0.9 } },
    gewehr_gummi: { name: 'Querschläger', from: ['gewehr', 'gummi'], color: ['#6bff8c', '#ffffff'],
      desc: 'Schneller Schuss, der selbst zielt und nach jedem Abprall weit springt: gleich zum nächsten Gegner.',
      m: { prall: 3, sprung: 2, speed: 2, dmg: 2.6, rate: 0.46, pierce: 1, heat: 1.6 } },
    streu_gummi: { name: 'Flummiregen', from: ['streu', 'gummi'], color: ['#b79bff', '#f4ffe0'],
      desc: 'Drei Flummis im weiten Fächer, die zwischen Rändern und Gegnern umherspringen.',
      m: { prall: 3, count: 2, arc: 0.7, dmg: 0.46, rate: 0.85, speed: 0.95, size: 1.3, heat: 0.55 } },
    laser_gummi: { name: 'Spiegelstrahl', from: ['laser', 'gummi'], color: ['#ff5a6e', '#eaffd8'],
      desc: 'Dauerstrahl, der an seinem letzten Ziel und am Rand abknickt und zum nächsten Gegner weiterläuft.',
      m: { form: 'beam', prall: 2, dmg: 1.4, pierce: 2 } },
    blase_gummi: { name: 'Riesenflummi', from: ['blase', 'gummi'], color: ['#5affd0', '#f4ffe0'],
      desc: 'Große, schwere Kugel, die von Gegner zu Gegner springt und bei jedem Aufprall platzt, ohne zu vergehen.',
      m: { form: 'orb', prall: 3, dmg: 3.95, rate: 0.37, speed: 0.75, size: 2.2, explode: 26, heat: 1.75 } },
    flamme_gummi: { name: 'Springfeuer', from: ['flamme', 'gummi'], color: ['#ff6a24', '#fff2d0', '#ff7a1a'],
      desc: 'Brennender Gummiball: zündet jeden an, von dem er abprallt.',
      m: { prall: 3, dmg: 1.45, rate: 0.85, speed: 1, size: 1.6, burn: 12, heat: 1.1 } },
    welle_gummi: { name: 'Zickzack', from: ['welle', 'gummi'], color: ['#4dffb0', '#f4ffe0'],
      desc: 'Fliegt in Schlangenlinien und schlägt an jedem Rand einen Haken: bestreicht das ganze Feld.',
      m: { prall: 3, wave: 1, dmg: 1.05, rate: 1.05, speed: 0.9, size: 1.3 } },
    drohne_gummi: { name: 'Springteufel', from: ['drohne', 'gummi'], color: ['#7db0ff', '#f4ffe0'],
      desc: 'Hüpfende Drohne: prallt vom Ziel ab, dreht bei und sucht sich das nächste.',
      m: { prall: 3, homing: 1, dmg: 0.95, rate: 0.7, speed: 0.65, size: 1.4 } },
    strahl_gummi: { name: 'Knickstrahl', from: ['strahl', 'gummi'], color: ['#5affe0', '#f4ffe0'],
      desc: 'Dauerstrahl, der am ersten Gegner nicht endet, sondern abknickt und den nächsten trifft.',
      m: { form: 'beam', prall: 2, dmg: 1.27 } },
    eis_gummi: { name: 'Eispuck', from: ['eis', 'gummi'], color: ['#8fe8ff', '#ffffff', '#3d8aff'],
      desc: 'Harte Eisscheibe, die von Bande zu Bande gleitet: Jeder Aufprall bremst, der zweite friert ein.',
      m: { prall: 3, dmg: 2, rate: 0.6, speed: 1.05, size: 1.7, frost: 1.2, heat: 1.3 } },
    blitz_gummi: { name: 'Blitzball', from: ['blitz', 'gummi'], color: ['#b88cff', '#f4ffe0', '#8a5aff'],
      desc: 'Geladener Gummiball: schockt jeden Getroffenen, der Blitz springt weiter, und der Ball prallt zum nächsten Gegner ab.',
      m: { prall: 3, dmg: 1.75, rate: 0.62, speed: 1, size: 1.7, chain: 1, hold: 0.5, heat: 1.3 } },
    stoss_gummi: { name: 'Echowelle', from: ['stoss', 'gummi'], color: ['#7dff9d', '#f4ffe0'],
      desc: 'Druckfront, die am Ende ihres Wegs oder am Bildrand umkehrt und auf dem Rückweg noch einmal trifft.',
      m: { form: 'front', prall: 1, dmg: 5.85, rate: 0.24, arc: 1.5 } },
    kanone_streu_gummi: { name: 'Flipper', from: ['kanone', 'streu', 'gummi'], color: ['#8fa8ff', '#f4ffe0'],
      desc: 'Ein Dauerregen kleiner Kugeln, der jede Gasse von Wand zu Wand füllt.',
      m: { prall: 3, count: 2, arc: 0.6, rate: 1.7, dmg: 0.42, speed: 1.1, size: 1.3, jitter: 0.05, heat: 0.55 } },
    kanone_blitz_gummi: { name: 'Knisterhagel', from: ['kanone', 'blitz', 'gummi'], color: ['#cf9bff', '#f4ffe0', '#8a5aff'],
      desc: 'Schnellfeuer aus geladenen Flummis: Jeder Treffer lähmt kurz, springt über und prallt ab.',
      m: { prall: 2, rate: 1.9, dmg: 0.72, jitter: 0.06, speed: 1, size: 1.3, chain: 1, hold: 0.25, heat: 0.95 } },
    gewehr_laser_gummi: { name: 'Spiegelschiene', from: ['gewehr', 'laser', 'gummi'], color: ['#8a8cff', '#eaffd8'],
      desc: 'Railgun, deren Schuss am Rand umknickt und noch jeden trifft, den er vorher verfehlt hat.',
      m: { form: 'beam', prall: 3, sprung: 2, dmg: 1.6, pierce: 99, width: 1.6 } },
    blase_flamme_gummi: { name: 'Hüpfbombe', from: ['blase', 'flamme', 'gummi'], color: ['#ff7436', '#eaffd8', '#ff6a1a'],
      desc: 'Springende Brandbombe: explodiert bei jedem Aufprall auf einen Gegner und hüpft weiter.',
      m: { prall: 3, dmg: 1.8, rate: 0.8, speed: 0.85, size: 1.8, explode: 58, burn: 5, heat: 1.45 } },
    laser_blase_gummi: { name: 'Discokugel', from: ['laser', 'blase', 'gummi'], color: ['#e6f6ff', '#93ff4d'],
      desc: 'Lichtkugel, die durch alle Gegner fliegt und nur an den Rändern abprallt: Sie durchquert das Feld mehrmals.',
      m: { form: 'orb', prall: 4, speed: 1.7, dmg: 1.7, rate: 0.85, pierce: 99, size: 1.6 } },
    blase_blitz_gummi: { name: 'Gewitterball', from: ['blase', 'blitz', 'gummi'], color: ['#a08cff', '#f4ffe0', '#8a5aff'],
      desc: 'Schwere geladene Kugel: schockt lange, springt über und rollt von Gegner zu Gegner.',
      m: { form: 'orb', prall: 4, dmg: 4, rate: 0.39, speed: 0.95, size: 2, explode: 26, chain: 1, hold: 0.7, heat: 1.95 } },
    strahl_blitz_gummi: { name: 'Zuckstrahl', from: ['strahl', 'blitz', 'gummi'], color: ['#b07aff', '#f4ffe0', '#8a5aff'],
      desc: 'Knisternder Strahl, der von Gegner zu Gegner knickt, jeden kurz lähmt und an jedem Knick überspringt.',
      m: { form: 'beam', prall: 2, dmg: 1.33, chain: 2, hold: 0.4 } }
  };
  SP.ART = { traeger: { name: 'Träger', text: 'Träger: schießt allein brauchbar' },
    roh: { name: 'Rohstoff', text: 'Rohstoff: allein nutzlos, wirkt erst in einer Fusion' },
    form: { name: 'Formgeber', text: 'Formgeber: schwach allein, formt andere Waffen' } };

  /* Einzelne Werte erzeugter Fusionen, die sonst ihrem Nachbarn zu sehr glichen (js/model/catalog.js legt sie über das Profil) */
  SP.EIGENHEIT = {
    kanone_streu_strahl: { speed: 1.8 },          // Streu-Impulslauf: langsamer als der Impulslauf, dafür ein Fächer
    gewehr_drohne_lader_strahl: { width: 3 },      // breiter als die gleiche Waffe mit Laser
    kanone_laser_drohne_lader: { speed: 1.9 },     // schneller als mit Energiestrahl
    kanone_lader_strahl: { size: 1.8 },            // dickere Impulse als mit Laser
    kanone_streu_blase_lader: { explode: 36 }      // die Energieblase bringt die stärkere Explosion
  };

  /* Reihenfolge der Basiswaffen in den IDs erzeugter Fusionen (kanone_welle, gewehr_laser_drohne, …). Diese IDs stehen in
     Spielständen: die Reihenfolge nie ändern, neue Basiswaffen nur hinten ergänzen. */
  SP.BASE_ORDER = ['kanone', 'gewehr', 'streu', 'laser', 'blase', 'flamme', 'welle', 'drohne', 'lader', 'strahl', 'eis', 'blitz', 'licht', 'stoss', 'gummi'];

  /* Regelwerte der erzeugten Fusionen (das Programm dazu steht in js/model/catalog.js).
     base – je Basiswaffe mit kombinierbarer Eigenschaft: pre = Namensvorsatz, tip = Halbsatz der Beschreibung, dazu Faktoren:
       welle:  dmg = Schadensfaktor; tipBeam = Beschreibung bei Strahlen.
       drohne: dmg = Schadensfaktor zielsuchender Geschosse, dmgAim = Schadensfaktor selbst ausrichtender Strahlen und Flammen,
               explode = Faktor auf den Explosionsradius, speed = Tempofaktor für Geschosse und Blasen; tipAim = Beschreibung bei
               Strahlen und Flammen (sie richten sich selbst aus).
     solo – Namen der Fusionen, die nur aus diesen Basiswaffen bestehen (ohne Kern). */
  /* Scharfschützengewehr und jede Fusion, in der es steckt: zielt beim Abfeuern selbst auf den nächsten Gegner im Umkreis
     radius (logische Einheiten um die Mündung) und hält bei Geschossen vor; ohne Ziel geht der Schuss geradeaus. Das
     Geschoss fliegt danach gerade – es lenkt nicht. */
  SP.AIM = { radius: 200 };
  /* Railgun: jede Strahlwaffe mit Scharfschützengewehr und Laser (w.rail). Statt eines Dauerstrahls einzelne Schüsse: rate je
     Sekunde bei gleichem Schaden je Sekunde; jeder trifft im selben Augenblick alles auf seiner Bahn bis zum Bildrand oder Gelände,
     jeden Gegner einmal und voll. Die Spur danach ist reine Darstellung: trail Sekunden sichtbar (foe = Spur eines Gegners),
     höchstens max zugleich; überzählige verblassen in fade Sekunden. */
  SP.RAIL = { rate: 0.7, trail: 1.7, foe: 0.8, max: 14, fade: 0.2 };
  /* Stoßwelle (form 'front', js/game/fronts.js): eine Bogenfront läuft von der Mündung aus und trifft jeden Gegner auf ihrem Weg genau
     einmal. reach = Reichweite in Spieleinheiten (× m.range), rand = Anteil des Schadens, der am Ende der Reichweite bleibt, folge =
     Abstand mehrerer Wellen in Sekunden, wellen = so viele Fronts je Salve laufen höchstens (sonst Bündel), pendel = Schwenk der Dünung (Bogenmaß), glut = Sekunden, die der Weg einer Feuerwalze nachbrennt,
     fern = so weit sucht ein Fernbeben sein Ziel, max = Fronts zugleich.
     stoss: Rückstoß. px = so weit fliegt ein kleiner Gegner (Radius bis klein) auf Stufe 1, je Stufe um stufe mehr, bei aufladenden × lade
     (je Ausbaustufe), bei Ringwellen × ring, höchstens max. mittel, gross = Anteil bei mittleren (bis Radius mitte) und Elite, bei großen.
     rate = je Sekunde ausgeglittener Anteil; muede = jeder Stoß macht den nächsten schwächer, das lässt je Sekunde um erholt nach;
     prall = Schadensanteil, wenn ein Geschleuderter gegen Wand oder Nachbarn kracht; schuss = bis zu diesem Radius löscht eine Schockwelle Gegnergeschosse.
     ring: Ringwelle beim Einschlag (m.ring = Radius): Anteil dmg des Treffers, höchstens alle takt Sekunden je Waffe (Strahl: strahl) */
  /* Wachstum mit der Waffenstufe, linear bis Stufe 10. flamme, front = Reichweite dort im Verhältnis zu Stufe 1; deckel = weiter (in
     Spieleinheiten) trägt das Wachstum nicht. Aufladende Waffen wachsen schon mit ihrer Ausbaustufe: Dort gilt der größere Wert, nicht beide.
     kette = so viele Sprünge macht ein Kettenblitz auf Stufe 10 (je Sprung mehr auf Stufe 1 einer mehr, höchstens ketteMax). */
  /* Flammen fliegen als Feuerzungen: takt-mal je Sekunde eine Reihe, der Schaden je Sekunde und die Hitze verteilen sich gleichmäßig darauf
     (auch bei Waffen, deren Salven mit der Stufe seltener werden). breit = Öffnung (Bogenmaß) einer Flamme ohne Fächer auf Stufe 1 und 10, eng = Anteil
     davon mit Scharfschützengewehr; je = eine Zunge je so viel Breite am Ende der Flamme, höchstens max. Jede zweite Reihe fliegt um eine halbe
     Lücke versetzt. */
  SP.FLAMME = { takt: 6, breit: [0.08, 0.62], eng: 0.25, je: 58, max: 7 };
  SP.FLAMME_BREMSE = 1.6;   // je Sekunde verliert eine Flamme diesen Anteil ihres Tempos
  SP.WUCHS = { flamme: 1.8, front: 1.4, deckel: 540, kette: 8, ketteMax: 9 };
  SP.STOSS = { reach: 270, rand: 0.6, folge: 0.13, wellen: 5, pendel: 0.5, glut: 0.9, fern: 430, max: 40,
    stoss: { px: 80, stufe: 0.09, lade: [1.4, 1.6, 1.8], ring: 0.6, max: 240, klein: 16, mitte: 18, mittel: 0.5, gross: 0.14, rate: 7, muede: 1.1, erholt: 0.7, prall: 0.3, schuss: 6 },
    ring: { dmg: 0.5, takt: 0.22, strahl: 0.45, speed: 330 } };
  /* Grundsatz: Je mehr die Waffe selbst zielt, desto schwächer der einzelne Treffer – reine Geschickwaffen (Energieblase,
     Schnellfeuer, Kanone) treffen am härtesten, selbst ausrichtende (Scharfschützengewehr, Such-Strahlen und -Flammen)
     schwächer, zielsuchende Geschosse am schwächsten. */
  /* Erbe: Verlöre eine Fusion eine Eigenschaft ihrer Zutaten, bekommt sie diese schwach zurück (js/model/traits.js): Untergrenze des
     Profilfelds und, wo es Schaden bringt, ein kleiner Abzug beim Treffer. */
  SP.ERBE = { durch: { pierce: 1, dmg: 0.94 }, expl: { explode: 24, dmg: 0.96 }, gross: { size: 1.3, width: 1.3 }, tempo: { speed: 1.35, range: 1.35 }, streu: { count: 1, arc: 0.16 }, halt: { hold: 0.15 }, kalt: { frost: 0.15 }, prall: { prall: 1 }, kette: { chain: 1 }, blend: { blend: 0.6 } };
  /* Abprallen (m.prall, js/game/gummi.js). schaden = Anteil, der nach jedem Abprall bleibt; wieder = Anteil an einem Gegner, den derselbe Schuss
     schon getroffen hat (sonst pendelte er zwischen Boss und Rand); weite = so weit weg darf das nächste Ziel liegen, eng = so weit nach hinten darf
     der Schuss dafür abknicken (Kosinus zur Flächennormalen); stufen = alle so viele Waffenstufen ein Abpraller mehr, max = höchstens so viele je
     Geschossart; flamme = Sekunden, die eine Flamme je Abprall länger brennt; viele = ab so vielen Geschossen im Bild prallt ein neues nur noch
     einmal ab; zeigen = so viele Abpraller je Zehntelsekunde bekommen einen Ring; kette = höchstens so weit springt ein Blitz nach dem Abprall */
  SP.GUMMI = { schaden: 0.75, wieder: 0.3, weite: 260, eng: -0.35, stufen: 3, max: { bullet: 5, orb: 5, flame: 3, beam: 3, front: 2 }, flamme: 0.12, viele: 130, zeigen: 3, kette: 1 };
  SP.HOMING_DMG = 0.55;   // Schadensfaktor zielsuchender Geschosse
  SP.SCHWENK = 0.13;      // Sekunden, in denen ein Dauerstrahl, der sich selbst ausrichtet, zum nächsten Ziel schwenkt
  SP.AIMING_DMG = 0.7;    // Schadensfaktor von Strahlen und Flammen, die sich selbst ausrichten
  /* Farben eigener Projektile. Gold (Münzen) und Rot bis Magenta (Gegnerschüsse) sind tabu; Strahlen und Flammen sind frei. Jeder Eintrag:
     Farbton von, bis -> neuer Farbton von, bis. Frei bleiben Glut (15–23) und Lindgrün über Blau bis Violett (95–290). matt = bis zu
     dieser Buntheit (0–255) gilt eine Farbe als Weiß. glut = zusätzlich für Projektile mit
     Feuer: Grün neben dem Glutschweif ergäbe im Leuchten Gold. Angewandt in SP.shotColor (catalog.js). */
  SP.PROJEKTIL = { matt: 14, tabu: [[23, 45, 17, 23], [45, 95, 95, 112], [290, 325, 265, 289], [325, 375, 15, 21]],
    glut: [[23, 170, 16, 23]] };

  SP.TRAITS = {
    base: {
      welle:  { pre: 'Pendel-', dmg: 1.15, such: 2,   // such = so viel weiter schlagen zielsuchende Geschosse aus
         tip: 'fliegt in Schlangenlinien', tipBeam: 'der Strahl schwenkt hin und her', tipRail: 'die Schussbahn schwenkt hin und her' },
      drohne: { pre: 'Such-', dmg: SP.HOMING_DMG, dmgAim: SP.AIMING_DMG, explode: 0.75, speed: 0.75, tip: 'sucht sich das Ziel selbst', tipAim: 'richtet sich selbst auf das nächste Ziel',
        zwei: { arc: 0.16, dmg: 0.55, heat: 0.5, width: 0.7 }, tipZwei: 'teilt sich in zwei und richtet sich selbst auf das nächste Ziel' },
      /* aufladend (Kanone): macht aus jeder Basiswaffe und jeder Zweier-Fusion deren Superwaffe – gleiche Art, aber als
         aufgeladener, von Hand ausgelöster Schuss.
           time     – Ladezeit in Sekunden für eine Waffe von der Stärke des Grundschusses; sie wächst mit der Wurzel der Stärke
                      (Schaden × Schussfrequenz × Geschosse der Automatik-Waffe), begrenzt auf timeMin..timeMax
           bonus    – eine Ladung enthält den Schaden, den die Automatik-Waffe in der Ladezeit macht, mal bonus
           heat     – Hitze einer Ladung im Verhältnis zur Hitze der Automatik-Waffe in der Ladezeit (fällt beim Auslösen an)
           Form der Entladung nach Art der Waffe:
           beam     – Strahl: burst Sekunden lang, width-mal so breit; durchdringt alles, wenn schon die Automatik-Waffe durchdringt;
                      mit Streulauf streu Strahlen im Fächer arc
           flame    – Feuerstoß: salvo Stöße kurz nacheinander mit count zusätzlichen Flammen, größer und weiter
           nova     – mit Streulauf: count Geschosse rundum; mit Schnellfeuer dazu zwei Ringe kurz nacheinander, jeder mit so vielen Geschossen wie im Feld zwei
           hail     – mit Schnellfeuer: salvo Schüsse kurz nacheinander; mit Pendellauf oder Suchdrohnen dazu halb so viele Doppelschüsse
           swarm    – mit Suchdrohnen: count Geschosse im Fächer arc
           druck    – Stoßwelle: bildschirmbreite Front mit Öffnung arc (mit Scharfschützengewehr eng), Reichweite × range; Schnellfeuer,
                      Streulauf und Suchdrohnen geben so viele Wellen dazu. ring = Faktor auf den Radius von Ringwellen
           front    – mit Pendellauf: count Geschosse im Fächer arc
           single   – sonst ein einzelner großer Schuss: size-mal so groß, pierce zusätzliche Durchschläge, Explosionsradius × blast
           gap      – Abstand der Schüsse einer Salve in Sekunden
           tiers    – Ausbaustufen ab Waffenstufe from: size (Größe/Breite), more (Faktor auf Geschosszahl bzw. Salve),
                      blast (Faktor auf den Explosionsradius, mindestens blastMin), burst (Faktor auf die Strahldauer),
                      time und heat (Ladezeit und Hitze wachsen mit), after (Nachexplosionen je Treffer, je afterDmg des
                      Treffers), burn (Brand je Sekunde als Anteil des Trefferschadens) */
      lader: { pre: 'Super-', tip: 'lädt sich auf und entlädt sich auf Knopfdruck mit einem Vielfachen der Wirkung',
        time: 3, timeMin: 2.4, timeMax: 6, bonus: 1.25, heat: 0.8, gap: 0.05,
        beam: { burst: 1, width: 1.8, streu: 3, arc: 0.3 }, flame: { salvo: 8, count: 4, size: 1.6, range: 1.4, arc: 0.5 },
        nova: { count: 24, zwei: 16 }, hail: { salvo: 12, jitter: 0.08 }, swarm: { count: 8, arc: 1.6 }, front: { count: 7, arc: 0.9 },
        druck: { arc: 3, range: 2.4, eng: 0.75, speed: 1.4, size: 1.8, kanone: 3, streu: 2, drohne: 5, ring: 1.6 },
        single: { size: 1.8, pierce: 3, blast: 1.6 },
        tiers: [
          { from: 4, size: 1.25, more: 1.5, blast: 1.35, blastMin: 40, burst: 1.3, time: 1.15, heat: 1.15, after: 0, afterDmg: 0, burn: 0 },
          { from: 7, size: 1.5, more: 2, blast: 1.8, blastMin: 70, burst: 1.8, time: 1.3, heat: 1.3, after: 3, afterDmg: 0.35, burn: 0.12 }
        ] }
    },
    /* Fusionen aus vier Basiswaffen (ohne Superwaffen, die wachsen schon mit ihrem Kern): such = Schadensfaktor der
       zielsuchenden, plus = so viel stärker als ihre stärkste Zutat ist jede andere mindestens */
    tint: 0.4,   // so weit verschieben die hinzugekommenen Zutaten zusammen die Farbe einer erzeugten Fusion zu ihrer eigenen
    vierer: { such: 1.4, plus: 1.1 },
    /* Formgeber auf einer fertigen Fusion (Vierer ohne Welle, Zielsuche und Aufladen, dazu Fusionen mit Energiestrahl, Eis und Elektro; js/model/catalog.js): Faktoren auf ihr
       Profil, plus = Zuschläge */
    formen: {
      streu:  { pre: 'Streu-', tip: 'drei auf einmal im Fächer', dmg: 0.43, heat: 0.55, arc: 0.36, plus: { count: 2 } },
      gewehr: { pre: 'Ziel-', tip: 'zielt selbst auf den nächsten Gegner in der Nähe', dmg: 1.2, speed: 1.6, plus: { pierce: 1 } },
      kanone: { pre: 'Schnell-', tip: 'in doppelter Folge', dmg: 0.65, rate: 2, heat: 0.7 }
    },
    /* Fusionen der Stoßwelle. Mit Energieblase oder Energiestrahl bleibt die andere Waffe, was sie ist, und jeder Treffer löst eine
       Ringwelle aus (ring). Sonst wird die Zutat Teil der Front: Faktoren auf ihr Profil, plus = Zuschläge, min = Mindestwerte,
       setzt = feste Werte. name = Hauptwort (das der vordersten Zutat in dieser Liste gewinnt), pre = Vorsilbe der übrigen */
    ring: { pre: 'Beben-', tip: 'jeder Treffer löst eine Ringwelle aus, die Umstehende trifft und zurückwirft', radius: 78, strahl: 64, dmg: 0.97 },
    front: {
      gewehr: { name: 'Druckspeer', pre: 'Ziel-', color: '#8dff9e', tip: 'schmal, zielt selbst und reicht viel weiter', dmg: 1.25, arc: 0.3, range: 1.55, speed: 1.6, min: { pierce: 1 } },
      streu:  { name: 'Brandung', pre: 'Streu-', color: '#a98cff', tip: 'drei Wellen kurz nacheinander', dmg: 0.42, heat: 0.4, plus: { count: 2 } },
      drohne: { name: 'Fernbeben', pre: 'Fern-', color: '#7f8cff', tip: 'bricht beim nächsten Gegner aus statt am Schiff', dmg: 0.6, range: 0.42, heat: 0.9, setzt: { fern: 1 } },
      flamme: { name: 'Feuerwalze', pre: 'Feuer-', color: '#ff6a24', tip: 'setzt alles in Brand; ihr Weg glüht nach', speed: 0.8, plus: { burn: 9 } },
      laser:  { name: 'Blendwelle', pre: 'Licht-', color: '#e8fbff', tip: 'blitzschnell; Geblendete feuern nicht', dmg: 1.1, speed: 2.4, min: { pierce: 2 }, setzt: { blend: 1.3 } },
      eis:    { name: 'Frostwelle', pre: 'Frost-', color: '#7fe4ff', tip: 'bremst alles, die zweite Welle friert ein', dmg: 1.08, setzt: { frost: 2 } },
      blitz:  { name: 'Impulswelle', pre: 'Blitz-', color: '#b07cff', tip: 'hält Gegner kurz fest und springt am Rand der Welle über', dmg: 1.06, setzt: { chain: 1, hold: 0.6 } },
      welle:  { name: 'Dünung', pre: 'Pendel-', color: '#3df0d8', tip: 'schwappt von einer Seite zur anderen', dmg: 1.2, arc: 0.85, setzt: { wave: 1 } },
      kanone: { name: 'Trommelwelle', pre: 'Schnell-', color: '#6aa8ff', tip: 'kleinere Wellen in doppelter Folge', dmg: 0.6, rate: 2, heat: 0.6, range: 0.85 }
    },
    /* Gummigeschoss auf jeder anderen Waffe (wo kein Handeintrag steht): Sie behält ihr Profil und prallt ab. prall = Abpraller auf Stufe 1, dmg =
       Schadensfaktor, plus und such = Zuschlag der Vierer (wie vierer), je Geschossart Vorsatz und Halbsatz. schock = Mindestwerte jeder Fusion, in der
       Gummi und Elektro stecken: Sie lähmt, springt über und prallt ab. */
    gummi: { prall: 2, front: 1, dmg: 0.88, such: 1.25, schock: { chain: 1, hold: 0.25 }, farbe: { kanone_streu_flamme_gummi: '#ff8a4a' },   // farbe: sonst gliche sie einer Zutat
      art: { schuss: ['Prall-', 'prallt von Gegnern, Wänden und Bildrand ab'], beam: ['Knick-', 'knickt am letzten Ziel und am Rand ab und läuft zum nächsten Gegner weiter'],
        flame: ['Prall-', 'die Flammen schlagen von Gegnern und Wänden zurück'], front: ['Echo-', 'kehrt am Ende ihres Wegs um und trifft noch einmal'] } },
    /* Eis oder Elektro auf einer fertigen Waffe (wo kein Handeintrag und kein Formgeber greift). frost = Kälte je Sekunde bei der Schussfolge
       des Grundschusses, von frostMin bis frostMax je Treffer (Strahl: je Sekunde); chain = Sprünge, chainBeam beim Strahl */
    stoff: {
      eis: { pre: 'Frost-', tip: 'bremst Gegner und friert sie nach und nach ein', dmg: 0.95, frost: 0.8, frostMin: 0.4, frostMax: 2 },
      blitz: { pre: 'Blitz-', tip: 'springt von Gegner zu Gegner', dmg: 0.95, chain: 1, chainBeam: 2 }
    },
    /* Eigennamen erzeugter Fusionen; ohne Eintrag heißt eine Superwaffe „Super-" + Name der Waffe, aus der sie entsteht. */
    /* Eigennamen erzeugter Fusionen; ohne Eintrag heißt eine Waffe nach ihrem Kern mit Vorsilben. Wer auf einer benannten Waffe
       aufbaut, erbt deren Namen (Blizzard -> Super-Blizzard). */
    names: { streu_lader: 'Nova-Salve', kanone_lader: 'Geschosshagel', gewehr_lader: 'Präzisionsschuss', laser_lader: 'Laserkanone', blase_lader: 'Plasmakanone',
      flamme_lader: 'Feuerstoß', welle_lader: 'Natternfächer', drohne_lader: 'Drohnenschwarm', blase_flamme_lader: 'Sprengkopf',
      kanone_gewehr_eis: 'Eisnagler', kanone_gewehr_blitz: 'Blitznagler', kanone_streu_eis: 'Hagelsturm', kanone_streu_blitz: 'Funkenregen', kanone_blase_eis: 'Schneetreiben',
      kanone_blase_blitz: 'Kugelblitz', kanone_flamme_welle: 'Feuerschlangen', kanone_flamme_lader: 'Meteorschauer', kanone_flamme_blitz: 'Zündfunken', kanone_welle_drohne: 'Natternschwarm',
      kanone_drohne_lader: 'Hornissennest', kanone_drohne_eis: 'Eishornissen', kanone_drohne_blitz: 'Blitzhornissen', kanone_eis_blitz: 'Graupelschauer',
      gewehr_streu_eis: 'Eissplitter', gewehr_streu_blitz: 'Blitzgabel', gewehr_laser_welle: 'Wanderschiene', gewehr_laser_drohne: 'Falkenauge', gewehr_laser_lader: 'Donnerkeil',
      gewehr_laser_eis: 'Gletscherspalter', gewehr_laser_blitz: 'Blitzschiene', gewehr_welle_drohne: 'Kobra', gewehr_welle_lader: 'Sensenwurf', gewehr_drohne_lader: 'Habichtstoß',
      gewehr_drohne_eis: 'Eisfalke', gewehr_drohne_blitz: 'Blitzfalke', gewehr_lader_eis: 'Eiszapfen', gewehr_lader_blitz: 'Blitzschlag', gewehr_eis_blitz: 'Frostblitz',
      streu_laser_drohne: 'Suchscheinwerfer', streu_laser_lader: 'Sonnenaufgang', streu_laser_eis: 'Nordlicht', streu_laser_blitz: 'Blitzgitter', streu_blase_eis: 'Schneesturm',
      streu_blase_blitz: 'Gewitterwolke', streu_flamme_lader: 'Flammenwand', streu_flamme_blitz: 'Feuergewitter', streu_welle_drohne: 'Schlangennest', streu_eis_blitz: 'Blizzard',
      laser_blase_lader: 'Sternengeburt', laser_blase_eis: 'Eisstern', laser_blase_blitz: 'Quantenfunke', laser_flamme_lader: 'Sonneneruption', laser_flamme_blitz: 'Plasmabogen', laser_eis_blitz: 'Polarlicht',
      blase_welle_drohne: 'Quallenschwarm', blase_lader_eis: 'Eiskomet', blase_lader_blitz: 'Gewitterkugel', blase_eis_blitz: 'Sturmkugel', flamme_welle_drohne: 'Drachenzunge', flamme_lader_blitz: 'Höllengewitter',
      welle_lader_eis: 'Eisbrandung', welle_lader_blitz: 'Blitzbrandung', welle_eis_blitz: 'Froststrom', drohne_lader_eis: 'Eiswespen', drohne_lader_blitz: 'Blitzwespen', drohne_eis_blitz: 'Eiselfen', lader_eis_blitz: 'Winterdonner',
      kanone_flamme_welle_drohne: 'Feuernattern', kanone_gewehr_streu_lader: 'Stahlgewitter', kanone_streu_welle_drohne: 'Natterngrube', kanone_streu_flamme_lader: 'Feuerregen', kanone_welle_drohne_lader: 'Vipernsalve',
      kanone_laser_blase_flamme: 'Sternenregen', kanone_blase_flamme_lader: 'Vulkanausbruch', kanone_streu_eis_blitz: 'Hagelgewitter',
      gewehr_streu_laser_drohne: 'Argusaugen', gewehr_streu_laser_lader: 'Himmelsspalter', gewehr_laser_blase_flamme: 'Sternenbrecher', gewehr_laser_welle_drohne: 'Königskobra', gewehr_laser_lader_eis: 'Eisbrecher',
      gewehr_laser_lader_blitz: 'Donnergott', gewehr_laser_eis_blitz: 'Polarschiene', gewehr_welle_drohne_lader: 'Basilisk', gewehr_lader_eis_blitz: 'Götterfunken',
      streu_laser_blase_flamme: 'Sternenstaub', streu_laser_eis_blitz: 'Aurora', streu_blase_flamme_drohne: 'Phönixschwarm', streu_blase_flamme_lader: 'Weltenbrand', streu_blase_flamme_blitz: 'Donnerbomben',
      streu_blase_lader_eis: 'Lawine', streu_flamme_welle_drohne: 'Drachenbrut', streu_welle_drohne_lader: 'Medusa', streu_lader_eis_blitz: 'Eiszeit',
      laser_blase_flamme_welle: 'Sonnenwind', laser_blase_flamme_drohne: 'Wandelstern', laser_blase_flamme_lader: 'Urknall', laser_welle_drohne_lader: 'Lichtschlangen', laser_lader_eis_blitz: 'Polarsturm',
      blase_flamme_lader_blitz: 'Gewitterbombe', blase_welle_drohne_lader: 'Quallenflut', blase_lader_eis_blitz: 'Gletscherbombe', flamme_welle_drohne_lader: 'Drachenzorn', welle_drohne_lader_strahl: 'Strahlentanz',
      blase_stoss: 'Bebenkugel', strahl_stoss: 'Resonanzstrahl', lader_stoss: 'Schockwelle', blase_lader_stoss: 'Weltenbeben', lader_strahl_stoss: 'Posaune',
      kanone_lader_stoss: 'Donnerwalze', gewehr_lader_stoss: 'Rammstoß', streu_lader_stoss: 'Tsunami', laser_lader_stoss: 'Lichtflut', flamme_lader_stoss: 'Flammenmeer',
      welle_lader_stoss: 'Sturmflut', drohne_lader_stoss: 'Seebeben', lader_eis_stoss: 'Eisflut', lader_blitz_stoss: 'Magnetsturm', eis_blitz_stoss: 'Polarwelle', flamme_blitz_stoss: 'Gluthauch',
      kanone_streu_stoss: 'Wellenschlag', gewehr_streu_stoss: 'Rammbock', streu_flamme_stoss: 'Lavabrandung', streu_eis_stoss: 'Eisgang', streu_blitz_stoss: 'Spannungsflut', streu_drohne_stoss: 'Nachbeben',
      lader_gummi: 'Abrissbirne', kanone_gewehr_gummi: 'Irrläufer', kanone_laser_gummi: 'Lichtflipper', kanone_blase_gummi: 'Blasenflipper', kanone_flamme_gummi: 'Funkenflug', kanone_drohne_gummi: 'Hüpfhornissen', kanone_lader_gummi: 'Flummilawine', kanone_eis_gummi: 'Hagelschlag', kanone_welle_gummi: 'Tollhaus',
      gewehr_streu_gummi: 'Karambolage', gewehr_blase_gummi: 'Billardstoß', gewehr_flamme_gummi: 'Drachenecho', gewehr_lader_gummi: 'Meisterstoß', gewehr_eis_gummi: 'Eisqueue', gewehr_blitz_gummi: 'Schocksprung', gewehr_drohne_gummi: 'Springfalke',
      streu_laser_gummi: 'Spiegelkabinett', streu_blase_gummi: 'Bällebad', streu_flamme_gummi: 'Feuerkarussell', streu_lader_gummi: 'Flummi-Nova', streu_drohne_gummi: 'Springflut', streu_eis_gummi: 'Eisgestöber', streu_blitz_gummi: 'Blitzgestöber',
      laser_flamme_gummi: 'Brennspiegel', laser_lader_gummi: 'Spiegelkanone', laser_eis_gummi: 'Eiskristallstrahl', laser_blitz_gummi: 'Blitzkaskade', blase_drohne_gummi: 'Springblase', blase_lader_gummi: 'Planetenbillard', blase_eis_gummi: 'Schneelawine',
      flamme_lader_gummi: 'Magmaball', flamme_blitz_gummi: 'Zündball', welle_drohne_gummi: 'Irrwisch', drohne_lader_gummi: 'Heuschrecken', drohne_eis_gummi: 'Eisfloh', drohne_blitz_gummi: 'Elmsfeuer', lader_eis_gummi: 'Gletscherkugel', lader_blitz_gummi: 'Donnerball',
      lader_strahl_gummi: 'Knickkanone', eis_blitz_gummi: 'Frostschocker', blitz_stoss_gummi: 'Donnerecho', lader_stoss_gummi: 'Widerhall', eis_stoss_gummi: 'Eisecho', flamme_stoss_gummi: 'Feuerecho', streu_stoss_gummi: 'Vielfachecho', blase_stoss_gummi: 'Paukenball',
      kanone_streu_blitz_gummi: 'Funkenflipper', streu_blase_blitz_gummi: 'Gewitterbad', gewehr_laser_blitz_gummi: 'Blitzableiter', blase_lader_blitz_gummi: 'Donnerbirne', blase_flamme_blitz_gummi: 'Schockbombe' },
    solo: { welle_drohne: 'Pendeldrohne' }
  };
})();
