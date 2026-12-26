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
     start  = so viel mal mehr Schaden macht die Waffe allein auf Stufe 1. Der Zuschlag läuft bis zur Höchststufe aus, die bleibt also gleich;
              Fusionen kennen ihn nicht.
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

  /* Startausrüstung jedes neuen Spielstands, Eintrag i sitzt in Fassung i der Vanguard: Dauerfeuer und ein Schuss, der von selbst lädt und über seinen Waffenknopf auslöst.
     Mission 1 wird nur damit gemessen (js/tests/startwaffen.js). START_WEAPON feuert auch, wenn alle Fassungen leer sind. */
  SP.START_WEAPON = 'kanone'; SP.START_GEAR = ['kanone:1', 'lader:1'];
  /* Kennungen, die es nicht mehr gibt: alt → neu, gleiche Stufe und Upgrades. Gilt überall, wo ein Waffenschlüssel gelesen
     wird (SP.parseKey, SP.migrateId), auch in alten Spielständen. */
  SP.WEAPON_ALIAS = { pistole: 'blase' };
  SP.MODULES = {
    /* Basis – Läufe */
    kanone: { name: 'Rapid Fire', art: 'traeger', price: 1200, unlock: 0, color: ['#4d8dff', '#dbe8ff'],
      desc: 'Starter weapon: nearly six shots per second, straight ahead. Weak single hits, but they never stop coming.',
      m: { rate: 1.9, dmg: 0.62, jitter: 0.04 }, start: 1.62 },
    gewehr: { art: 'form', name: 'Sniper Rifle', /* \u00AD = weiches Trennzeichen: bricht nur in schmalen Kacheln um */ price: 1200, unlock: 0, color: ['#66ff5a', '#eaffd0'],
      desc: 'Shaper: a slow, thin shot that aims itself at the nearest enemy close by and pierces one target. Weak on its own; in a fusion the whole weapon aims itself.',
      m: { speed: 2.4, dmg: 2.2, rate: 0.2, pierce: 1, heat: 2 }, kern: { speed: 2.4, dmg: 4.5, rate: 0.2, pierce: 1, heat: 4 } },
    streu: { name: 'Scattergun', art: 'form', price: 1200, unlock: 0, color: ['#cf6bff', '#f3e0ff'],
      desc: 'Shaper: three weak pellets in a fan. Hardly a weapon on its own; in a fusion the whole weapon fires a fan.',
      m: { count: 2, arc: 0.34, dmg: 0.16, heat: 0.45 }, kern: { count: 2, arc: 0.34, dmg: 0.6 } },
    laser: { name: 'Laser', from: ['strahl', 'licht'], grund: true, zutat: true, color: ['#ff2e4d'],
      desc: 'Focused light: a continuous beam that pierces two targets and hits the third.',
      m: { form: 'beam', dmg: 1.45, pierce: 2 } },
    /* Basis – Munition */
    /* Startwaffe: Schaden, Schussfolge und Hitze je Sekunde der früheren Pistole (37 × 1,11/s, 5,1/s) */
    blase: { name: 'Energy Orb', art: 'traeger', price: 500, unlock: 0, color: ['#4de4ff', '#dcfaff'],
      desc: 'Starter weapon: just over one big energy ball per second, straight ahead. A hit destroys almost anything and grazes whatever flies close by.',
      m: { form: 'orb', dmg: 3.7, speed: 0.65, size: 2, rate: 0.37, explode: 24, heat: 1.64 } },
    flamme: { name: 'Fire', art: 'roh', price: 500, unlock: 0, color: ['#ff7a1a', '#ffe14d', '#ff2e1a'],
      desc: 'Element: flames lick around your own ship; only what touches it burns. With the Energy Orb it becomes a rocket, with the Energy Beam a flamethrower.',
      m: { form: 'aura', dmg: 0.2, rate: 0.7, burn: 3 }, kern: 'flammenwerfer' },

    /* Fusionen */
    sturm: { name: 'Assault Rifle', from: ['kanone', 'gewehr'], color: ['#45ff8a', '#ffffff'],
      desc: 'Ultra-fast rifle: high rate of fire, quick piercing rounds.',
      m: { form: 'bullet', rate: 1.8, dmg: 1.05, speed: 1.9, pierce: 1, jitter: 0.03 } },
    flak: { name: 'Flak Battery', from: ['kanone', 'streu'], color: ['#a9b4ff', '#eef0ff'],
      desc: 'Quick fan of shrapnel that detonates on impact.',
      m: { form: 'bullet', rate: 1.7, count: 2, arc: 0.38, dmg: 0.5, explode: 22, heat: 0.77 } },
    puls: { name: 'Pulse Laser', from: ['kanone', 'laser'], color: ['#df9bff', '#f6e6ff'],
      desc: 'Blazing-fast laser pulses that pierce one target.',
      m: { form: 'bullet', rate: 2.4, dmg: 0.75, speed: 2.4, pierce: 1 } },
    brand: { name: 'Incendiary Rounds', from: ['kanone', 'flamme'], color: ['#ff6a1f', '#ffffff', '#ff5a1a'],
      desc: 'Rapid fire with burning rounds – strong damage over time.',
      m: { form: 'bullet', rate: 1.8, dmg: 0.9, burn: 14 } },
    repet: { name: 'Plasma Repeater', from: ['kanone', 'blase'], color: ['#2ef0ff', '#e0ffff'],
      desc: 'Energy orbs in quick succession.',
      m: { form: 'orb', rate: 1.6, dmg: 1.15, size: 1.3, speed: 0.9, explode: 18 } },
    splitter: { name: 'Splinter Barrel', from: ['gewehr', 'streu'], color: ['#b8ffb0', '#ffffff'],
      desc: 'Tight fan of three fast, piercing rounds.',
      m: { form: 'bullet', count: 2, arc: 0.22, dmg: 0.75, speed: 1.8, pierce: 1 } },
    rail: { name: 'Railgun', from: ['gewehr', 'laser'], color: ['#9d6bff', '#e6dcff'],
      desc: 'A shot faster than the eye: hits everything in its path once at full power.',
      m: { form: 'beam', dmg: 1.7, pierce: 99, width: 1.7 } },
    lanze: { name: 'Thermal Lance', from: ['gewehr', 'flamme'], color: ['#ffd21a', '#ffffff', '#ff5a1a'],
      desc: 'Focused jet of flame with more than twice the range.',
      m: { form: 'flame', dmg: 0.42, rate: 5, speed: 0.75, range: 1.7, jitter: 0.05, burn: 8 } },
    ion: { name: 'Ion Lance', from: ['gewehr', 'blase'], color: ['#2effc0', '#e0fff5'],
      desc: 'Fast, heavy energy charge that pierces several targets.',
      m: { form: 'orb', speed: 1.5, dmg: 2.2, pierce: 3, rate: 0.8, size: 1.5 } },
    breit: { name: 'Broadband Beam', from: ['streu', 'laser'], color: ['#ff3dd0', '#ffe6fa'],
      desc: 'Three wide beams that hit everything in their path at once.',
      m: { form: 'beam', count: 2, arc: 0.24, dmg: 0.6, width: 3.2, pierce: 99, heat: 0.36 } },
    feuersturm: { name: 'Firestorm', from: ['streu', 'flamme'], color: ['#ff8a3d', '#ffe14d', '#ff2e6a'],
      desc: 'Wide cone of flame, ideal against swarms at short range.',
      m: { form: 'flame', count: 2, arc: 0.7, dmg: 0.2, rate: 5, speed: 0.6, jitter: 0.12, burn: 6, heat: 0.87 } },
    schrot: { name: 'Plasma Shot', from: ['streu', 'blase'], color: ['#5a7dff', '#dce6ff'],
      desc: 'Fan of three energy orbs.',
      m: { form: 'orb', count: 2, arc: 0.4, dmg: 0.85, rate: 0.85, speed: 0.85, size: 1.6, explode: 20, heat: 0.75 } },
    hitze: { name: 'Heat Ray', from: ['laser', 'flamme'], color: ['#ff3d2e', '#ffd23d', '#ff8a1a'],
      desc: 'Laser beam that sets its target ablaze for good.',
      m: { form: 'beam', dmg: 1.6, burn: 16 } },
    photon: { name: 'Photon Bolt', from: ['laser', 'blase'], color: ['#dff0ff', '#6ab8ff'],
      desc: 'Dazzling ball of light, very fast, pierces all targets.',
      m: { form: 'orb', speed: 2, dmg: 2, pierce: 99, size: 1.4, rate: 0.9 } },
    explosiv: { name: 'Fire Rocket', from: ['flamme', 'blase'], color: ['#ff7a2e', '#ffffff', '#ff6a1a'],
      desc: 'Unguided rocket: flies straight, explodes in a large radius and sets its target on fire.',
      m: { form: 'bullet', dmg: 1.9, rate: 0.85, size: 1.4, explode: 70, burn: 5, heat: 1.45 } },

    /* Dreifach-Fusionen: from nennt die drei Basismodule. Herstellbar aus einer beliebigen
       Zweier-Fusion dieser Module plus dem fehlenden dritten Basismodul.                    */
    kugelhagel: { name: 'Bullet Hail', from: ['kanone', 'gewehr', 'streu'], color: ['#a8ffc8', '#ffffff'],
      desc: 'Assault rifle in a triple fan: fast, precise, piercing.',
      m: { form: 'bullet', rate: 1.8, count: 2, arc: 0.22, dmg: 0.6, speed: 1.8, pierce: 1, heat: 0.75 } },
    gauss: { name: 'Gauss Repeater', from: ['kanone', 'gewehr', 'laser'], color: ['#c04dff', '#f0dcff'],
      desc: 'Extremely fast laser pulses that pierce several targets.',
      m: { form: 'bullet', rate: 2.6, dmg: 1.0, speed: 2.6, pierce: 3 } },
    drachen: { name: 'Dragonbreath Rifle', from: ['kanone', 'gewehr', 'flamme'], color: ['#ff7038', '#d8ffd0', '#ff5a1a'],
      desc: 'Fast, piercing incendiary rounds with strong fire damage.',
      m: { form: 'bullet', rate: 1.8, dmg: 1.25, speed: 1.9, pierce: 1, burn: 18 } },
    ionensturm: { name: 'Ion Storm', from: ['kanone', 'gewehr', 'blase'], color: ['#2effe6', '#ffffff'],
      desc: 'Ion lances in quick succession.',
      m: { form: 'orb', rate: 1.8, dmg: 1.42, speed: 1.8, pierce: 3, size: 1.3, heat: 0.89 } },
    pulsfaecher: { name: 'Pulse Fan', from: ['kanone', 'streu', 'laser'], color: ['#d56bff', '#f6e6ff'],
      desc: 'Triple fan of blazing-fast laser pulses.',
      m: { form: 'bullet', rate: 2.2, count: 2, arc: 0.3, dmg: 0.5, speed: 2.4, pierce: 1, heat: 0.67 } },
    brandhagel: { name: 'Fire Hail', from: ['kanone', 'streu', 'flamme'], color: ['#ff5f1f', '#ffffff', '#ff6a1a'],
      desc: 'Flak fan whose shrapnel detonates and sets enemies on fire.',
      m: { form: 'bullet', rate: 1.7, count: 2, arc: 0.38, dmg: 0.5, burn: 12, explode: 24, heat: 0.67 } },
    plasmasturm: { name: 'Plasma Storm', from: ['kanone', 'streu', 'blase'], color: ['#4d6aff', '#e0e6ff'],
      desc: 'Quick fan of energy orbs.',
      m: { form: 'orb', rate: 1.8, count: 2, arc: 0.4, dmg: 0.584, size: 1.3, speed: 0.9, explode: 20, heat: 0.475 } },
    thermopuls: { name: 'Thermopulse', from: ['kanone', 'laser', 'flamme'], color: ['#ff7440', '#dbe8ff', '#ff5a1a'],
      desc: 'Rapid laser pulses that ignite their target.',
      m: { form: 'bullet', rate: 2.4, dmg: 0.8, speed: 2.4, pierce: 1, burn: 18 } },
    photonenbombe: { name: 'Photon Bomb', from: ['kanone', 'laser', 'blase'], color: ['#ffffff', '#3dc8ff'],
      desc: 'Photon charges in quick succession that detonate in a large radius.',
      m: { form: 'orb', rate: 1.3, dmg: 2.0, speed: 1.6, size: 1.7, explode: 80 } },
    napalm: { name: 'Napalm Launcher', from: ['kanone', 'flamme', 'blase'], color: ['#ff5f24', '#a9ffd0', '#ff5a1a'],
      desc: 'Rapid explosive rounds with a strong burn effect.',
      m: { form: 'bullet', rate: 1.5, dmg: 1.35, size: 1.3, explode: 65, burn: 10 } },
    prisma: { name: 'Prism Railgun', from: ['gewehr', 'streu', 'laser'], color: ['#ff9df0', '#ffffff'], rainbow: true,
      desc: 'Three railgun shots in a fan; each hits everything in its path once.',
      m: { form: 'beam', count: 2, arc: 0.3, dmg: 0.85, pierce: 99, heat: 0.6 } },
    drachenfaecher: { name: 'Dragon Fan', from: ['gewehr', 'streu', 'flamme'], color: ['#ffc21a', '#ffffff', '#ff2e6a'],
      desc: 'Three long-range lances of flame in a fan.',
      m: { form: 'flame', count: 2, arc: 0.5, dmg: 0.22, rate: 5, speed: 0.75, range: 1.6, jitter: 0.06, burn: 8, heat: 0.76 } },
    ionenfaecher: { name: 'Ion Fan', from: ['gewehr', 'streu', 'blase'], color: ['#4dffd0', '#ffffff'],
      desc: 'Three fast ion charges that pierce several targets.',
      m: { form: 'orb', count: 2, arc: 0.3, dmg: 1.2, rate: 0.85, speed: 1.4, pierce: 3, size: 1.4, heat: 0.9 } },
    sonnenlanze: { name: 'Solar Lance', from: ['gewehr', 'laser', 'flamme'], color: ['#ffe14d', '#ffffff', '#ff5a1a'],
      desc: 'Railgun shot through everything in its path that ignites every target it hits.',
      m: { form: 'beam', dmg: 2.25, pierce: 99, width: 1.5, burn: 18 } },
    photonenlanze: { name: 'Photon Lance', from: ['gewehr', 'laser', 'blase'], color: ['#c8dcff', '#9d6bff'],
      desc: 'Massive charge of light at extreme speed, pierces all targets.',
      m: { form: 'orb', speed: 2.4, dmg: 2.9, pierce: 99, size: 1.8, rate: 0.9, heat: 1.4 } },
    panzerbrecher: { name: 'Tank Buster', from: ['gewehr', 'flamme', 'blase'], color: ['#ff7a4d', '#3db8ff', '#ff6a1a'],
      desc: 'Heavy high-velocity round that pierces and explodes.',
      m: { form: 'bullet', speed: 1.8, dmg: 2.8, rate: 0.8, pierce: 1, explode: 60, burn: 8, size: 1.4, heat: 2.15 } },
    glutvorhang: { name: 'Ember Curtain', from: ['streu', 'laser', 'flamme'], color: ['#ff5a3d', '#ff5ad9', '#ffb01a'],
      desc: 'Three wide beams that hit everything in their path and set it on fire.',
      m: { form: 'beam', count: 2, arc: 0.24, width: 3.5, dmg: 0.65, pierce: 99, burn: 14, heat: 0.36 } },
    photonenfaecher: { name: 'Photon Fan', from: ['streu', 'laser', 'blase'], color: ['#f0f8ff', '#cf6bff'],
      desc: 'Three photon bolts at once, each piercing all targets.',
      m: { form: 'orb', count: 2, arc: 0.32, speed: 2, dmg: 1.15, pierce: 99, size: 1.3, rate: 0.9, heat: 0.92 } },
    streubomben: { name: 'Cluster Bombs', from: ['streu', 'flamme', 'blase'], color: ['#ff8a5a', '#6a8cff', '#ff6a1a'],
      desc: 'Fan of three explosive rounds.',
      m: { form: 'bullet', count: 2, arc: 0.4, dmg: 0.85, rate: 0.85, explode: 55, burn: 5, size: 1.3 } },
    supernova: { name: 'Supernova', from: ['laser', 'flamme', 'blase'], color: ['#eaf2ff', '#ff7a2e', '#ff5a1a'],
      desc: 'White-hot ball of light: pierces everything, detonates on every hit and burns.',
      m: { form: 'orb', speed: 1.6, dmg: 2.2, rate: 0.9, pierce: 99, size: 1.6, explode: 50, burn: 14 } },

    /* Basiswaffen mit kombinierbarer Eigenschaft (Wellenbahn, Rakete, Zielsuche). Ihre Fusionen mit allen anderen
       Waffen werden nach festen Regeln erzeugt. */
    welle: { name: 'Weaver', art: 'form', price: 1500, unlock: 0, color: ['#3dffd0'],
      desc: 'Shaper: weak shots in winding lines. In a fusion the whole weapon sweeps a wide path.',
      m: { wave: 1, dmg: 0.52, rate: 0.9, heat: 0.7 }, kern: { wave: 1, dmg: 0.85, rate: 1.3 } },
    drohne: { name: 'Seeker Drones', art: 'form', price: 2000, unlock: 1, color: ['#8e86ff', '#ffffff'],
      desc: 'Shaper: small, weak drones that find their own target. In a fusion the whole weapon seeks.',
      m: { homing: 1, dmg: 0.8, rate: 0.5, speed: 0.55, size: 1, heat: 0.8 }, kern: { homing: 1, dmg: 0.85, rate: 0.7, speed: 0.55, size: 1.2 } },
    /* Kanone: lädt sich sichtbar auf (charge) und wird von Hand ausgelöst – ein einzelnes, sehr starkes Geschoss.
       Ihre Eigenschaft „aufladend" lässt sich mit jeder anderen Waffe kombinieren: die Fusion ist deren Superwaffe
       (Regeln in SP.TRAITS.base.lader, Programm in js/model/catalog.js). */
    lader: { name: 'Cannon', art: 'form', price: 2000, unlock: 0, color: ['#9fd0ff', '#ffffff', '#3d7dff'],
      desc: 'Starter weapon and shaper: charges on its own; tap its button to fire one heavy, piercing shot. In a fusion it turns almost any weapon into its super weapon.',
      m: { charge: 1, dmg: 10, rate: 0.13, speed: 1.15, size: 2.6, pierce: 1, heat: 3 }, start: 1.45, kern: { charge: 1, dmg: 3.6, rate: 0.13, speed: 0.9, size: 1.8, pierce: 1, heat: 4 } },

    /* ---------- Energiestrahl, Rohstoffe und ihre Zweier ---------- */
    strahl: { name: 'Energy Beam', art: 'traeger', price: 1500, unlock: 1, color: ['#3de0ff', '#f0fdff'],
      desc: 'Continuous beam straight ahead: hits instantly as long as you stay below the target, and ends at the first enemy.',
      m: { form: 'beam', dmg: 1.2 } },
    eis: { name: 'Ice', art: 'roh', price: 500, unlock: 1, color: ['#a8f0ff', '#ffffff', '#5ab8ff'],
      desc: 'Element: frost covers your own ship; only what touches it is slowed. In a fusion the weapon freezes enemies.',
      m: { form: 'aura', dmg: 0.1, rate: 0.7, frost: 1 } },
    blitz: { name: 'Electro', art: 'roh', price: 500, unlock: 0, color: ['#d9b3ff', '#ffffff', '#8a5aff'],
      desc: 'Element: sparks run across your own ship and do next to nothing. In a fusion the shot jumps from enemy to enemy.',
      m: { form: 'aura', dmg: 0.15, rate: 0.7 } },
    licht: { name: 'Light', art: 'roh', price: 500, unlock: 0, color: ['#fff6c0', '#ffffff'],
      desc: 'Element: a faint glow around your own ship. In a fusion the shot pierces its targets.',
      m: { form: 'aura', dmg: 0.05, rate: 0.7 } },
    flammenwerfer: { name: 'Flamethrower', from: ['flamme', 'strahl'], zutat: true, color: ['#ff9a2e', '#ffe14d', '#ff2e1a'],
      desc: 'Short range, hits everything in the cone and sets enemies on fire.',
      m: { form: 'flame', dmg: 0.3, rate: 5, speed: 0.6, jitter: 0.2, burn: 6 } },
    impuls: { name: 'Impulse Barrel', from: ['kanone', 'strahl'], color: ['#5ac8ff', '#ffffff'],
      desc: 'The beam in pieces: two rows of fast pulses side by side.',
      m: { form: 'bullet', count: 1, arc: 0, rate: 1.5, dmg: 0.62, speed: 2.2, jitter: 0.004, heat: 0.62 } },
    zielstrahl: { name: 'Aiming Beam', from: ['gewehr', 'strahl'], color: ['#4dffa0', '#f0fff6'],
      desc: 'Thin beam that swings to the nearest enemy close by on its own and pierces one target.',
      m: { form: 'beam', dmg: 1.5, width: 0.7, pierce: 1 } },
    strahlfaecher: { name: 'Beam Fan', from: ['streu', 'strahl'], color: ['#7a9dff', '#ffe0f7'],
      desc: 'Three thin beams in a fan, each ending at its first target.',
      m: { form: 'beam', count: 2, arc: 0.36, dmg: 0.62, width: 0.8, heat: 0.45 } },
    berststrahl: { name: 'Burst Beam', from: ['blase', 'strahl'], color: ['#8dffe0', '#fff8d6'],
      desc: 'Bubbles travel along the beam and burst on the target: continuous damage with small explosions.',
      m: { form: 'beam', dmg: 1.45, explode: 48 } },
    frostkugel: { name: 'Frost Orb', from: ['blase', 'eis'], color: ['#7ad8ff', '#ffffff', '#3d8aff'],
      desc: 'Big ball of ice: the first hit slows, the second freezes the target.',
      m: { form: 'orb', dmg: 4.2, speed: 0.7, size: 2.1, rate: 0.38, frost: 2, heat: 2.2 } },
    froststrahl: { name: 'Frost Beam', from: ['strahl', 'eis'], color: ['#b0e4ff', '#ffffff', '#3d8aff'],
      desc: 'Icy continuous beam: slows instantly and freezes whatever stays in it for two seconds.',
      m: { form: 'beam', dmg: 1.5, frost: 2 } },
    frosthagel: { name: 'Frost Hail', from: ['kanone', 'eis'], color: ['#8af0f0', '#ffffff', '#3d8aff'],
      desc: 'Fast ice splinters: many small hits gradually slow and freeze.',
      m: { form: 'bullet', rate: 1.9, dmg: 0.8, jitter: 0.04, frost: 0.5 } },
    elektroschuss: { name: 'Electro Shot', from: ['blase', 'blitz'], color: ['#c58cff', '#ffffff', '#8a5aff'],
      desc: 'Hits, briefly holds the target and jumps straight to another enemy.',
      m: { form: 'orb', dmg: 4.0, speed: 1, size: 1.6, rate: 0.4, chain: 1, hold: 0.6, heat: 2.1 } },
    lichtbogen: { name: 'Arc Light', from: ['strahl', 'blitz'], color: ['#a86aff', '#f6eaff', '#8a5aff'],
      desc: 'Crackling beam that jumps from its target to two more enemies.',
      m: { form: 'beam', dmg: 1.4, chain: 2 } },
    funkenhagel: { name: 'Spark Hail', from: ['kanone', 'blitz'], color: ['#e08cff', '#ffffff', '#8a5aff'],
      desc: 'Rapid fire of sparks: every hit jumps to a neighbor.',
      m: { form: 'bullet', rate: 1.9, dmg: 0.74, jitter: 0.04, chain: 1 } },
    kanone_blase_strahl: { name: 'Burst Pulses', from: ['kanone', 'blase', 'strahl'], color: ['#5affc8', '#ffffff'],
      desc: 'Two rows of fast pulses, each bursting on the target.',
      m: { form: 'bullet', count: 1, arc: 0, rate: 1.5, dmg: 0.68, speed: 2.2, jitter: 0.004, size: 1.3, explode: 36, heat: 0.62 } },
    stoss: { name: 'Shockwave', art: 'traeger', price: 1500, unlock: 1, color: ['#6cf5b8', '#f0fff8'],
      desc: 'Wide pressure front: hits everything ahead of you once and throws small enemies back, but fades after a short distance. Hits hardest up close.',
      m: { form: 'front', dmg: 5.5, rate: 0.24, arc: 1.5 } },

    /* ---------- Gummigeschoss und seine von Hand gebauten Fusionen (Werte des Abprallens: SP.GUMMI) ---------- */
    gummi: { name: 'Rubber Ball', art: 'form', price: 1500, unlock: 1, color: ['#93ff4d', '#f4ffe0', '#2fd46a'],
      desc: 'Shaper: a tough rubber ball that bounces off enemies, walls and the screen edge, getting weaker each time. Weak on its own; in a fusion the whole weapon bounces.',
      m: { prall: 2, dmg: 1.15, rate: 0.4, speed: 0.95, size: 1.5, heat: 0.8 }, kern: { prall: 2, dmg: 1.2, rate: 0.8, speed: 0.95, size: 1.5 } },
    kanone_gummi: { name: 'Bouncy Hail', from: ['kanone', 'gummi'], color: ['#6fe0ff', '#f4ffe0'],
      desc: 'Rapid fire of small bouncy balls: whatever misses comes back off the wall.',
      m: { prall: 2, rate: 1.9, dmg: 0.67, jitter: 0.07, speed: 0.95, size: 1.3, heat: 0.9 } },
    gewehr_gummi: { name: 'Ricochet', from: ['gewehr', 'gummi'], color: ['#6bff8c', '#ffffff'],
      desc: 'Fast shot that aims itself and leaps far after every bounce: straight to the next enemy.',
      m: { prall: 3, sprung: 2, speed: 2, dmg: 2.6, rate: 0.46, pierce: 1, heat: 1.6 } },
    streu_gummi: { name: 'Bouncy Rain', from: ['streu', 'gummi'], color: ['#b79bff', '#f4ffe0'],
      desc: 'Three bouncy balls in a wide fan, leaping between edges and enemies.',
      m: { prall: 3, count: 2, arc: 0.7, dmg: 0.46, rate: 0.85, speed: 0.95, size: 1.3, heat: 0.55 } },
    laser_gummi: { name: 'Mirror Beam', from: ['laser', 'gummi'], color: ['#ff5a6e', '#eaffd8'],
      desc: 'Continuous beam that bends at its last target and at the edge and runs on to the next enemy.',
      m: { form: 'beam', prall: 2, dmg: 1.4, pierce: 2 } },
    blase_gummi: { name: 'Giant Bouncer', from: ['blase', 'gummi'], color: ['#5affd0', '#f4ffe0'],
      desc: 'Big, heavy ball that jumps from enemy to enemy and bursts on every impact without breaking up.',
      m: { form: 'orb', prall: 3, dmg: 3.95, rate: 0.37, speed: 0.75, size: 2.2, explode: 26, heat: 1.75 } },
    flamme_gummi: { name: 'Leaping Fire', from: ['flamme', 'gummi'], color: ['#ff6a24', '#fff2d0', '#ff7a1a'],
      desc: 'Burning rubber ball: ignites everyone it bounces off.',
      m: { prall: 3, dmg: 1.45, rate: 0.85, speed: 1, size: 1.6, burn: 12, heat: 1.1 } },
    welle_gummi: { name: 'Zigzag', from: ['welle', 'gummi'], color: ['#4dffb0', '#f4ffe0'],
      desc: 'Flies in winding lines and hooks sharply at every edge: sweeps the whole field.',
      m: { prall: 3, wave: 1, dmg: 1.05, rate: 1.05, speed: 0.9, size: 1.3 } },
    drohne_gummi: { name: 'Jack-in-the-Box', from: ['drohne', 'gummi'], color: ['#7db0ff', '#f4ffe0'],
      desc: 'Hopping drone: bounces off its target, turns around and seeks the next one.',
      m: { prall: 3, homing: 1, dmg: 0.95, rate: 0.7, speed: 0.65, size: 1.4 } },
    strahl_gummi: { name: 'Bent Beam', from: ['strahl', 'gummi'], color: ['#5affe0', '#f4ffe0'],
      desc: 'Continuous beam that doesn\'t end at the first enemy but bends and hits the next.',
      m: { form: 'beam', prall: 2, dmg: 1.27 } },
    eis_gummi: { name: 'Ice Puck', from: ['eis', 'gummi'], color: ['#8fe8ff', '#ffffff', '#3d8aff'],
      desc: 'Hard disc of ice that glides from edge to edge: every impact slows, the second freezes.',
      m: { prall: 3, dmg: 2, rate: 0.6, speed: 1.05, size: 1.7, frost: 1.2, heat: 1.3 } },
    blitz_gummi: { name: 'Lightning Ball', from: ['blitz', 'gummi'], color: ['#b88cff', '#f4ffe0', '#8a5aff'],
      desc: 'Charged rubber ball: shocks everyone it hits, the lightning jumps on, and the ball bounces to the next enemy.',
      m: { prall: 3, dmg: 1.75, rate: 0.62, speed: 1, size: 1.7, chain: 1, hold: 0.5, heat: 1.3 } },
    stoss_gummi: { name: 'Echo Wave', from: ['stoss', 'gummi'], color: ['#7dff9d', '#f4ffe0'],
      desc: 'Pressure front that turns around at the end of its path or at the screen edge and hits again on the way back.',
      m: { form: 'front', prall: 1, dmg: 5.85, rate: 0.24, arc: 1.5 } },
    kanone_streu_gummi: { name: 'Pinball', from: ['kanone', 'streu', 'gummi'], color: ['#8fa8ff', '#f4ffe0'],
      desc: 'A steady rain of small balls that fills every lane from wall to wall.',
      m: { prall: 3, count: 2, arc: 0.6, rate: 1.7, dmg: 0.42, speed: 1.1, size: 1.3, jitter: 0.05, heat: 0.55 } },
    kanone_blitz_gummi: { name: 'Crackle Hail', from: ['kanone', 'blitz', 'gummi'], color: ['#cf9bff', '#f4ffe0', '#8a5aff'],
      desc: 'Rapid fire of charged bouncy balls: every hit stuns briefly, jumps over and bounces off.',
      m: { prall: 2, rate: 1.9, dmg: 0.72, jitter: 0.06, speed: 1, size: 1.3, chain: 1, hold: 0.25, heat: 0.95 } },
    gewehr_laser_gummi: { name: 'Mirror Rail', from: ['gewehr', 'laser', 'gummi'], color: ['#8a8cff', '#eaffd8'],
      desc: 'Railgun whose shot bends at the edge and still hits everyone it missed before.',
      m: { form: 'beam', prall: 3, sprung: 2, dmg: 1.6, pierce: 99, width: 1.6 } },
    blase_flamme_gummi: { name: 'Hopping Bomb', from: ['blase', 'flamme', 'gummi'], color: ['#ff7436', '#eaffd8', '#ff6a1a'],
      desc: 'Bouncing firebomb: explodes on every impact with an enemy and hops on.',
      m: { prall: 3, dmg: 1.8, rate: 0.8, speed: 0.85, size: 1.8, explode: 58, burn: 5, heat: 1.45 } },
    laser_blase_gummi: { name: 'Disco Ball', from: ['laser', 'blase', 'gummi'], color: ['#e6f6ff', '#93ff4d'],
      desc: 'Ball of light that flies through all enemies and bounces only off the edges: it crosses the field several times.',
      m: { form: 'orb', prall: 4, speed: 1.7, dmg: 1.7, rate: 0.85, pierce: 99, size: 1.6 } },
    blase_blitz_gummi: { name: 'Thunder Ball', from: ['blase', 'blitz', 'gummi'], color: ['#a08cff', '#f4ffe0', '#8a5aff'],
      desc: 'Heavy charged ball: long shock, jumps over and rolls from enemy to enemy.',
      m: { form: 'orb', prall: 4, dmg: 4, rate: 0.39, speed: 0.95, size: 2, explode: 26, chain: 1, hold: 0.7, heat: 1.95 } },
    strahl_blitz_gummi: { name: 'Twitch Beam', from: ['strahl', 'blitz', 'gummi'], color: ['#b07aff', '#f4ffe0', '#8a5aff'],
      desc: 'Crackling beam that bends from enemy to enemy, briefly stunning each and jumping over at every bend.',
      m: { form: 'beam', prall: 2, dmg: 1.33, chain: 2, hold: 0.4 } }
  };
  SP.ART = { traeger: { name: 'Core', text: 'Core: shoots well enough on its own' },
    roh: { name: 'Element', text: 'Element: useless alone, only works in a fusion' },
    form: { name: 'Shaper', text: 'Shaper: weak alone, shapes other weapons' } };

  /* Einzelne Werte erzeugter Fusionen, die sonst ihrem Nachbarn zu sehr glichen (js/model/catalog.js legt sie über das Profil) */
  SP.EIGENHEIT = {
    kanone_streu_strahl: { speed: 1.8 },          // Streu-Impulslauf: langsamer als der Impulslauf, dafür ein Fächer
    gewehr_drohne_lader_strahl: { width: 3 },      // breiter als die gleiche Waffe mit Laser
    kanone_laser_drohne_lader: { speed: 1.9 },     // schneller als mit Energiestrahl
    kanone_lader_strahl: { size: 1.8 },            // dickere Impulse als mit Laser
    kanone_streu_blase_lader: { explode: 36 },     // die Energieblase bringt die stärkere Explosion
    kanone_laser_drohne: { arc: 0.7 },             // Zange: beide Bolzen gehen weit auseinander und schließen sich um das Ziel
    kanone_gewehr_laser_drohne: { arc: 0.1, speed: 2.3 },   // dagegen ein enges, schnelles Paar
    gewehr_flamme_lader: { arc: 0.16, range: 2.6 },         // Lanze: ein schmaler, langer Feuerstoß
    gewehr_streu_flamme_lader: { arc: 1.3 }        // Fächer: breit und kürzer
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
     zehrt: Jeder Getroffene nimmt der Front Kraft, der n-te danach bekommt noch 1 / (1 + zehrt · n) des Schadens; lade = bei aufladenden. Ein einzelner Gegner
     bekommt alles, die zwanzig hinter ihm nicht mehr jeder das Volle. m.zehrt an der Waffe geht vor (Beute der Bosse: 0).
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
  SP.STOSS = { reach: 270, rand: 0.6, folge: 0.13, wellen: 5, pendel: 0.5, glut: 0.9, fern: 430, max: 40, zehrt: 0.17, lade: 0.35,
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
  /* Dazu für jede Waffe mit lenkenden Geschossen, auch die von Hand gebauten (SP.buildWeapon): Sie treffen fast immer, gerade Waffen im Flug nur
     zu 20 bis 30 %. Wer selbst zielt, soll bei gleichem Aufwand etwas mehr Schaden ans Ziel bringen (BALANCE.md 22.5). */
  SP.SUCH_SCHADEN = 0.85;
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
      welle:  { pre: 'Weaving ', dmg: 1.15, such: 2,   // such = so viel weiter schlagen zielsuchende Geschosse aus; gerade Pendler schneiden ihre Mittellinie genau am vordersten Gegner darauf (combat.js)
         tip: 'flies in winding lines', tipBeam: 'the beam swings back and forth', tipRail: 'the line of fire swings back and forth' },
      drohne: { pre: 'Seeker ', dmg: SP.HOMING_DMG, dmgAim: SP.AIMING_DMG, explode: 0.75, speed: 0.75, tip: 'finds its own target', tipAim: 'aims itself at the nearest target',
        zwei: { arc: 0.16, dmg: 0.55, heat: 0.5, width: 0.7 }, tipZwei: 'splits in two and aims itself at the nearest target' },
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
           nova     – mit Streulauf: count Geschosse rundum; mit Schnellfeuer dazu zwei Ringe kurz nacheinander, jeder mit so vielen Geschossen wie im Feld zwei;
                      nach wende Sekunden, höchstens nach raus px, knickt jedes auf seinen nächsten Gegner in weite px ein und fliegt schub-mal so schnell weiter (js/game/wende.js)
           hail     – mit Schnellfeuer: salvo Schüsse kurz nacheinander; mit Pendellauf oder Suchdrohnen dazu halb so viele Doppelschüsse; dmg = Zuschlag, weil die kleinen Schüsse weder so groß sind noch so weit durchschlagen wie ein einzelner
           swarm    – mit Suchdrohnen: count Geschosse im Fächer arc; nach wende Sekunden stürzen sie sich auf ihr Ziel; such = Faktor auf den Schaden jeder aufgeladenen Salve aus lenkenden Geschossen
           druck    – Stoßwelle: bildschirmbreite Front mit Öffnung arc (mit Scharfschützengewehr eng), Reichweite × range; Schnellfeuer,
                      Streulauf und Suchdrohnen geben so viele Wellen dazu. ring = Faktor auf den Radius von Ringwellen.
                      Mit Schnellfeuer rollt die Salve: Die erste Welle bricht nach dem Anteil 1 − roll ihres Wegs, jede weitere später; ihr Weg ist naeher-mal so lang. Als Fernbeben ist sie stattdessen beben-mal so weit.
                      Mit Streulauf bricht sie in einer Reihe: Wellen nebeneinander, reihe px auseinander, fast zugleich
           front    – mit Pendellauf: count Geschosse im Fächer arc, nach wende Sekunden knicken sie wie die Nova ein
           single   – sonst ein einzelner großer Schuss: size-mal so groß, pierce zusätzliche Durchschläge, Explosionsradius × blast
           gap      – Abstand der Schüsse einer Salve in Sekunden
           tiers    – Ausbaustufen ab Waffenstufe from: size (Größe/Breite), more (Faktor auf Geschosszahl bzw. Salve),
                      blast (Faktor auf den Explosionsradius, mindestens blastMin), burst (Faktor auf die Strahldauer),
                      time und heat (Ladezeit und Hitze wachsen mit), after (Nachexplosionen je Treffer, je afterDmg des
                      Treffers), burn (Brand je Sekunde als Anteil des Trefferschadens) */
      lader: { pre: 'Super ', tip: 'charges up and unleashes many times the effect at the push of a button',
        tipRoll: ' Every wave rolls farther than the last.', tipReihe: ' The waves break side by side in a broad rank.',
        time: 3, timeMin: 2.4, timeMax: 6, bonus: 1.25, heat: 0.8, gap: 0.05,
        beam: { burst: 1, width: 1.8, streu: 3, arc: 0.3 }, flame: { salvo: 8, count: 4, size: 1.6, range: 1.4, arc: 0.5 },
        nova: { count: 24, zwei: 16, wende: 0.26, raus: 140, weite: 620, schub: 1.25 }, hail: { salvo: 12, jitter: 0.08, dmg: 1.2 }, swarm: { count: 8, arc: 1.6, such: 1.4, wende: 0.3 }, front: { count: 7, arc: 0.9, wende: 0.34 },
        druck: { arc: 3, range: 2.4, eng: 0.75, speed: 1.4, size: 1.8, kanone: 3, streu: 2, drohne: 5, ring: 1.6, roll: 0.5, naeher: 0.88, beben: 1.6, reihe: 62 },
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
    /* Boden: Keine erzeugte Fusion macht weniger Schaden je Sekunde als ihre stärkste Zutat mit einem Baustein weniger, gleicher Geschossart und gleichem Aufladen
       (nach dem Erbe, js/model/traits.js). plus = so viel mehr mindestens; gummi, ziel = Anteil, der reicht, wenn der fehlende Baustein das Gummigeschoss ist
       oder Suchdrohnen auf Strahl und Flamme; such = dasselbe für zielsuchende Geschosse, die etwas schwächer bleiben sollen (dazu SP.SUCH_SCHADEN). */
    boden: { plus: 1.04, gummi: 0.93, ziel: 0.9, such: 0.75 },
    /* Formgeber auf einer fertigen Fusion (Vierer ohne Welle, Zielsuche und Aufladen, dazu Fusionen mit Energiestrahl, Eis und Elektro; js/model/catalog.js): Faktoren auf ihr
       Profil, plus = Zuschläge */
    formen: {
      streu:  { pre: 'Scatter ', tip: 'three at once in a fan', dmg: 0.43, heat: 0.55, arc: 0.36, plus: { count: 2 } },
      gewehr: { pre: 'Aimed ', tip: 'aims itself at the nearest enemy close by', dmg: 1.2, speed: 1.6, plus: { pierce: 1 } },
      kanone: { pre: 'Rapid ', tip: 'at twice the rate', dmg: 0.65, rate: 2, heat: 0.7 }
    },
    /* Fusionen der Stoßwelle. Mit Energieblase oder Energiestrahl bleibt die andere Waffe, was sie ist, und jeder Treffer löst eine
       Ringwelle aus (ring). Sonst wird die Zutat Teil der Front: Faktoren auf ihr Profil, plus = Zuschläge, min = Mindestwerte,
       setzt = feste Werte. name = Hauptwort (das der vordersten Zutat in dieser Liste gewinnt), pre = Vorsilbe der übrigen */
    ring: { pre: 'Quake ', tip: 'every hit sets off a ring wave that strikes those nearby and throws them back', radius: 78, strahl: 64, dmg: 0.97 },
    front: {
      gewehr: { name: 'Pressure Lance', pre: 'Aimed ', color: '#8dff9e', tip: 'narrow, aims itself and reaches much farther', dmg: 1.25, arc: 0.3, range: 1.55, speed: 1.6, min: { pierce: 1 } },
      streu:  { name: 'Breakers', pre: 'Scatter ', color: '#a98cff', tip: 'three waves in short succession', dmg: 0.42, heat: 0.4, plus: { count: 2 } },
      drohne: { name: 'Remote Quake', pre: 'Remote ', color: '#7f8cff', tip: 'erupts at the nearest enemy instead of at the ship', dmg: 0.6, range: 0.42, heat: 0.9, setzt: { fern: 1 } },
      flamme: { name: 'Fire Roller', pre: 'Fire ', color: '#ff6a24', tip: 'sets everything on fire; its path keeps glowing', speed: 0.8, plus: { burn: 9 } },
      laser:  { name: 'Flash Wave', pre: 'Light ', color: '#e8fbff', tip: 'lightning fast; blinded enemies don\'t fire', dmg: 1.1, speed: 2.4, min: { pierce: 2 }, setzt: { blend: 1.3 } },
      eis:    { name: 'Frost Wave', pre: 'Frost ', color: '#7fe4ff', tip: 'slows everything, the second wave freezes', dmg: 1.08, setzt: { frost: 2 } },
      blitz:  { name: 'Pulse Wave', pre: 'Shock ', color: '#b07cff', tip: 'briefly holds enemies and jumps over at the edge of the wave', dmg: 1.06, setzt: { chain: 1, hold: 0.6 } },
      welle:  { name: 'Swell', pre: 'Weaving ', color: '#3df0d8', tip: 'sloshes from one side to the other', dmg: 1.2, arc: 0.85, setzt: { wave: 1 } },
      kanone: { name: 'Drum Wave', pre: 'Rapid ', color: '#6aa8ff', tip: 'smaller waves at twice the rate', dmg: 0.6, rate: 2, heat: 0.6, range: 0.85 }
    },
    /* Gummigeschoss auf jeder anderen Waffe (wo kein Handeintrag steht): Sie behält ihr Profil und prallt ab. prall = Abpraller auf Stufe 1, dmg =
       Schadensfaktor, bund = noch einmal bei Waffen aus mehreren Strahlen (jeder knickt und trifft eine ganze Gruppe), plus und such = Zuschlag der Vierer (wie vierer), je Geschossart Vorsatz und Halbsatz. schock = Mindestwerte jeder Fusion, in der
       Gummi und Elektro stecken: Sie lähmt, springt über und prallt ab. */
    gummi: { prall: 2, front: 1, dmg: 0.88, bund: 0.72, such: 1.25, schock: { chain: 1, hold: 0.25 }, farbe: { kanone_streu_flamme_gummi: '#ff8a4a' },   // farbe: sonst gliche sie einer Zutat
      art: { schuss: ['Bouncing ', 'bounces off enemies, walls and the screen edge'], beam: ['Bending ', 'bends at the last target and at the edge and runs on to the next enemy'],
        flame: ['Bouncing ', 'the flames lash back from enemies and walls'], front: ['Echo ', 'turns around at the end of its path and hits once more'] } },
    /* Eis oder Elektro auf einer fertigen Waffe (wo kein Handeintrag und kein Formgeber greift). frost = Kälte je Sekunde bei der Schussfolge
       des Grundschusses, von frostMin bis frostMax je Treffer (Strahl: je Sekunde); chain = Sprünge, chainBeam beim Strahl */
    stoff: {
      eis: { pre: 'Frost ', tip: 'slows enemies and gradually freezes them', dmg: 0.95, frost: 0.8, frostMin: 0.4, frostMax: 2 },
      blitz: { pre: 'Shock ', tip: 'jumps from enemy to enemy', dmg: 0.95, chain: 1, chainBeam: 2 }
    },
    /* Eigennamen erzeugter Fusionen; ohne Eintrag heißt eine Superwaffe „Super-" + Name der Waffe, aus der sie entsteht. */
    /* Eigennamen erzeugter Fusionen; ohne Eintrag heißt eine Waffe nach ihrem Kern mit Vorsilben. Wer auf einer benannten Waffe
       aufbaut, erbt deren Namen (Blizzard -> Super-Blizzard). */
    names: { streu_lader: 'Nova Salvo', kanone_lader: 'Hail of Bullets', gewehr_lader: 'Precision Shot', laser_lader: 'Laser Cannon', blase_lader: 'Plasma Cannon',
      flamme_lader: 'Fire Blast', welle_lader: 'Adder Fan', drohne_lader: 'Drone Swarm', blase_flamme_lader: 'Warhead',
      kanone_gewehr_eis: 'Ice Nailer', kanone_gewehr_blitz: 'Shock Nailer', kanone_streu_eis: 'Hailstorm', kanone_streu_blitz: 'Rain of Sparks', kanone_blase_eis: 'Snow Flurry',
      kanone_blase_blitz: 'Ball Lightning', kanone_flamme_welle: 'Fire Snakes', kanone_flamme_lader: 'Meteor Shower', kanone_flamme_blitz: 'Ignition Spark', kanone_welle_drohne: 'Adder Swarm',
      kanone_drohne_lader: 'Hornet Nest', kanone_drohne_eis: 'Ice Hornets', kanone_drohne_blitz: 'Shock Hornets', kanone_eis_blitz: 'Sleet Shower',
      gewehr_streu_eis: 'Ice Splinters', gewehr_streu_blitz: 'Forked Lightning', gewehr_laser_welle: 'Roaming Rail', gewehr_laser_drohne: 'Falcon Eye', gewehr_laser_lader: 'Thunderbolt',
      gewehr_laser_eis: 'Glacier Splitter', gewehr_laser_blitz: 'Lightning Rail', gewehr_welle_drohne: 'Cobra', gewehr_welle_lader: 'Scythe Throw', gewehr_drohne_lader: 'Hawk Strike',
      gewehr_drohne_eis: 'Ice Falcon', gewehr_drohne_blitz: 'Shock Falcon', gewehr_lader_eis: 'Icicle', gewehr_lader_blitz: 'Lightning Strike', gewehr_eis_blitz: 'Frost Lightning',
      streu_laser_drohne: 'Searchlight', streu_laser_lader: 'Sunrise', streu_laser_eis: 'Northern Lights', streu_laser_blitz: 'Lightning Grid', streu_blase_eis: 'Snowstorm',
      streu_blase_blitz: 'Storm Cloud', streu_flamme_lader: 'Wall of Flame', streu_flamme_blitz: 'Fire Tempest', streu_welle_drohne: 'Snake Nest', streu_eis_blitz: 'Blizzard',
      laser_blase_lader: 'Star Birth', laser_blase_eis: 'Ice Star', laser_blase_blitz: 'Quantum Spark', laser_flamme_lader: 'Solar Flare', laser_flamme_blitz: 'Plasma Arc', laser_eis_blitz: 'Polar Light',
      blase_welle_drohne: 'Jellyfish Swarm', blase_lader_eis: 'Ice Comet', blase_lader_blitz: 'Thunder Orb', blase_eis_blitz: 'Storm Orb', flamme_welle_drohne: 'Dragon Tongue', flamme_lader_blitz: 'Hellstorm',
      welle_lader_eis: 'Ice Breakers', welle_lader_blitz: 'Shock Breakers', welle_eis_blitz: 'Frost Stream', drohne_lader_eis: 'Ice Wasps', drohne_lader_blitz: 'Shock Wasps', drohne_eis_blitz: 'Ice Elves', lader_eis_blitz: 'Winter Thunder',
      kanone_flamme_welle_drohne: 'Fire Adders', kanone_gewehr_streu_lader: 'Storm of Steel', kanone_streu_welle_drohne: 'Adder Pit', kanone_streu_flamme_lader: 'Rain of Fire', kanone_welle_drohne_lader: 'Viper Salvo',
      kanone_laser_blase_flamme: 'Star Rain', kanone_blase_flamme_lader: 'Volcanic Eruption', kanone_streu_eis_blitz: 'Hail Tempest',
      gewehr_streu_laser_drohne: 'Argus Eyes', gewehr_streu_laser_lader: 'Sky Splitter', gewehr_laser_blase_flamme: 'Starbreaker', gewehr_laser_welle_drohne: 'King Cobra', gewehr_laser_lader_eis: 'Icebreaker',
      gewehr_laser_lader_blitz: 'Thunder God', gewehr_laser_eis_blitz: 'Polar Rail', gewehr_welle_drohne_lader: 'Basilisk', gewehr_lader_eis_blitz: 'Divine Spark',
      streu_laser_blase_flamme: 'Stardust', streu_laser_eis_blitz: 'Aurora', streu_blase_flamme_drohne: 'Phoenix Swarm', streu_blase_flamme_lader: 'World Blaze', streu_blase_flamme_blitz: 'Thunder Bombs',
      streu_blase_lader_eis: 'Avalanche', streu_flamme_welle_drohne: 'Dragon Brood', streu_welle_drohne_lader: 'Medusa', streu_lader_eis_blitz: 'Ice Age',
      laser_blase_flamme_welle: 'Solar Wind', laser_blase_flamme_drohne: 'Wandering Star', laser_blase_flamme_lader: 'Big Bang', laser_welle_drohne_lader: 'Light Snakes', laser_lader_eis_blitz: 'Polar Storm',
      blase_flamme_lader_blitz: 'Storm Bomb', blase_welle_drohne_lader: 'Jellyfish Tide', blase_lader_eis_blitz: 'Glacier Bomb', flamme_welle_drohne_lader: 'Dragon Wrath', welle_drohne_lader_strahl: 'Beam Dance',
      blase_stoss: 'Quake Orb', strahl_stoss: 'Resonance Beam', lader_stoss: 'Blast Wave', blase_lader_stoss: 'Worldquake', lader_strahl_stoss: 'Trumpet of Doom',
      kanone_lader_stoss: 'Thunder Roller', gewehr_lader_stoss: 'Ramming Blow', streu_lader_stoss: 'Tsunami', laser_lader_stoss: 'Flood of Light', flamme_lader_stoss: 'Sea of Flames',
      welle_lader_stoss: 'Storm Surge', drohne_lader_stoss: 'Seaquake', lader_eis_stoss: 'Ice Flood', lader_blitz_stoss: 'Magnetic Storm', eis_blitz_stoss: 'Polar Wave', flamme_blitz_stoss: 'Ember Breath',
      kanone_streu_stoss: 'Wave Crash', gewehr_streu_stoss: 'Battering Ram', streu_flamme_stoss: 'Lava Surf', streu_eis_stoss: 'Ice Drift', streu_blitz_stoss: 'Voltage Tide', streu_drohne_stoss: 'Aftershock',
      lader_gummi: 'Wrecking Ball', kanone_gewehr_gummi: 'Stray Shot', kanone_laser_gummi: 'Light Pinball', kanone_blase_gummi: 'Orb Pinball', kanone_flamme_gummi: 'Flying Sparks', kanone_drohne_gummi: 'Hopping Hornets', kanone_lader_gummi: 'Bouncy Avalanche', kanone_eis_gummi: 'Hailstrike', kanone_welle_gummi: 'Madhouse',
      gewehr_streu_gummi: 'Pileup', gewehr_blase_gummi: 'Billiard Shot', gewehr_flamme_gummi: 'Dragon Echo', gewehr_lader_gummi: 'Trick Shot', gewehr_eis_gummi: 'Ice Cue', gewehr_blitz_gummi: 'Shock Leap', gewehr_drohne_gummi: 'Leaping Falcon',
      streu_laser_gummi: 'Hall of Mirrors', streu_blase_gummi: 'Ball Pit', streu_flamme_gummi: 'Fire Carousel', streu_lader_gummi: 'Bouncy Nova', streu_drohne_gummi: 'Spring Tide', streu_eis_gummi: 'Ice Flurry', streu_blitz_gummi: 'Lightning Flurry',
      laser_flamme_gummi: 'Burning Mirror', laser_lader_gummi: 'Mirror Cannon', laser_eis_gummi: 'Ice Crystal Beam', laser_blitz_gummi: 'Lightning Cascade', blase_drohne_gummi: 'Leaping Orb', blase_lader_gummi: 'Planet Billiards', blase_eis_gummi: 'Snowslide',
      flamme_lader_gummi: 'Magma Ball', flamme_blitz_gummi: 'Fuse Ball', welle_drohne_gummi: 'Will-o\'-the-Wisp', drohne_lader_gummi: 'Locusts', drohne_eis_gummi: 'Ice Flea', drohne_blitz_gummi: 'St. Elmo\'s Fire', lader_eis_gummi: 'Glacier Ball', lader_blitz_gummi: 'Thunderball',
      lader_strahl_gummi: 'Bent Cannon', eis_blitz_gummi: 'Frost Shocker', blitz_stoss_gummi: 'Thunder Echo', lader_stoss_gummi: 'Reverberation', eis_stoss_gummi: 'Ice Echo', flamme_stoss_gummi: 'Fire Echo', streu_stoss_gummi: 'Multi-Echo', blase_stoss_gummi: 'Kettledrum Ball',
      kanone_streu_blitz_gummi: 'Spark Pinball', streu_blase_blitz_gummi: 'Thunder Bath', gewehr_laser_blitz_gummi: 'Lightning Rod', blase_lader_blitz_gummi: 'Thunder Wrecker', blase_flamme_blitz_gummi: 'Shock Bomb' },
    solo: { welle_drohne: 'Weaver Drone' }
  };
})();
