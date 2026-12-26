/* Waffen: Grundschuss, Bausteine (Kerne, Elemente, Zusätze), die festen Waffen aus Kern und Element und die Regeln der Zusätze.
   Alle übrigen Waffen legt js/model/catalog.js daraus beim Laden an. */
(function () {
  'use strict';
  const SP = window.SP;

  /* ---------- Aufbau ----------
     Jede Waffe besteht aus einem Kern, höchstens einem Element und höchstens SP.BAU.zusaetze Zusätzen, jeder höchstens einmal. Kern und Element geben
     die Gestalt, jeder Zusatz genau eine Eigenschaft: Was eine Waffe nicht enthält, kann sie auch nicht.
     Kennung = Kern, Element, Zusätze in der Folge dieser Listen, mit _ verbunden (blase_flamme_kanone); Waffen mit Eigennamen haben ihre eigene
     (laser, puls, rail …). Kennungen stehen in Spielständen: Folge nie ändern, Neues nur hinten ergänzen. */
  SP.BAU = {
    kerne: ['blase', 'strahl', 'stoss'], elemente: ['licht', 'flamme', 'blitz', 'eis', 'gummi'], zusatz: ['kanone', 'gewehr', 'streu', 'welle', 'drohne', 'lader', 'mini'],
    zusaetze: 4, teile: 6,
    nie: [['lader', 'mini']]   // heben einander auf: ein kleiner, leichter Riesenschuss ergibt keinen Sinn
  };

  /* ---------- Werte ----------
     Alle Waffen leiten sich vom Grundschuss ab (WEAPON_BASE); m verändert ihn:
       form   – Geschossart: bullet | orb | flame | beam | front (Stoßwelle, Regeln in SP.STOSS); teil = loser Baustein, keine Waffe
       dmg, rate, speed, size, range, width – Multiplikatoren
       count, arc, jitter, pierce, burn     – Zuschläge (count nur mit Scattergun)
       explode – Explosionsradius
       heat   – Hitzefaktor (siehe SP.HEAT)
       wave, homing, charge – pendelt, lenkt, lädt auf (nur mit Weaver, Seeker Drones, Cannon)
       frost  – Kälte je Treffer (Strahl: je Sekunde), chain – Sprünge auf weitere Gegner, hold – Sekunden, die ein Treffer das
                Ziel festhält (Werte der Zustände: SP.ZUSTAND in balance.js, Programm: js/game/states.js)
       prall  – so oft prallt der Schuss auf Stufe 1 ab: von Gegnern, Gelände, seitlichem und oberem Rand; Strahlen knicken ab, Fronten kehren um
                (Werte SP.GUMMI, Programm js/game/gummi.js), sprung = so viel weiter sucht er danach sein nächstes Ziel
       ring   – jeder Treffer löst eine Ringwelle mit diesem Radius aus (nur Beute der Bosse), blend = Sekunden, die der Treffer das Ziel blendet
                (es feuert nicht; beides: js/game/fronts.js)
       bomben – so viele kleine Bomben wirft der Schuss beim Einschlag aus (js/game/bomben.js)
     art    = 'traeger' Kern, schießt allein · 'roh' Element · 'form' Zusatz. Element und Zusatz sind lose keine Waffen.
     start  = so viel mal so viel Schaden macht die Waffe auf Stufe 1. Der Faktor läuft bis zur Höchststufe auf 1 aus.
     unlock = Anzahl abgeschlossener Missionen, ab der der Baustein kaufbar ist und droppt.
     from   = Bausteine der Waffe: Kern, Element, Zusätze.
     einzel = true: von Hand gebaute Waffe (Beute der Bosse). from bestimmt Aussehen und Preis; sie gilt von Anfang an als fertig.
     color  = [Hauptfarbe, Kernfarbe, Glutfarbe]; Kern (sonst Weiß) und Glut (sonst Rot) sind optional.
     rainbow = Farbe wechselt laufend. */
  SP.WEAPON_BASE = { dmg: 10, rate: 3, speed: 560, jitter: 0.012, crit: 0.05 };   // Grundschuss: Schaden, Schüsse/s, Geschosstempo, Streuung, Krit-Chance ohne Schiff

  /* Startausrüstung jedes neuen Spielstands, Eintrag i sitzt in Fassung i der Vanguard: Dauerfeuer und ein Schuss, der von selbst lädt und über seinen Waffenknopf auslöst.
     Mission 1 wird nur damit gemessen (js/tests/startwaffen.js). START_WEAPON feuert auch, wenn alle Fassungen leer sind. */
  SP.START_WEAPON = 'blase_kanone'; SP.START_GEAR = ['blase_kanone:1', 'blase_lader:1'];

  SP.MODULES = {
    /* Kerne */
    blase: { name: 'Energy Orb', art: 'traeger', price: 500, unlock: 0, color: ['#4de4ff', '#dcfaff'],
      desc: 'One big energy ball per second, straight ahead. A hit destroys almost anything and grazes whatever flies close by.',
      m: { form: 'orb', dmg: 3.7, speed: 0.65, size: 2, rate: 0.37, explode: 24, heat: 1.64 } },
    strahl: { name: 'Energy Beam', art: 'traeger', price: 1500, unlock: 1, color: ['#3de0ff', '#f0fdff'],
      desc: 'Continuous beam straight ahead: hits instantly as long as you stay below the target, and ends at the first enemy.',
      m: { form: 'beam', dmg: 1.3 } },
    stoss: { name: 'Shockwave', art: 'traeger', price: 1500, unlock: 1, color: ['#6cf5b8', '#f0fff8'],
      desc: 'Wide pressure front: hits everything ahead of you once and throws small enemies back, but fades after a short distance. Hits hardest up close.',
      m: { form: 'front', dmg: 5.5, rate: 0.24, arc: 1.5 } },
    /* Elemente */
    licht: { name: 'Light', art: 'roh', price: 500, unlock: 0, color: ['#fff6c0', '#ffffff'],
      desc: 'Turns the Energy Orb into a photon rocket, the Energy Beam into a laser and the Shockwave into a flashlight.' },
    flamme: { name: 'Fire', art: 'roh', price: 500, unlock: 0, color: ['#ff7a1a', '#ffe14d', '#ff2e1a'],
      desc: 'Turns the Energy Orb into a fire rocket, the Energy Beam into a flamethrower and the Shockwave into a rolling wall of fire.' },
    blitz: { name: 'Electro', art: 'roh', price: 500, unlock: 0, color: ['#d9b3ff', '#ffffff', '#8a5aff'],
      desc: 'Hits jump from enemy to enemy. Works on any core.' },
    eis: { name: 'Ice', art: 'roh', price: 500, unlock: 1, color: ['#a8f0ff', '#ffffff', '#5ab8ff'],
      desc: 'Slows enemies and freezes them. Works on any core.' },
    gummi: { name: 'Rubber', art: 'roh', price: 1500, unlock: 1, color: ['#93ff4d', '#f4ffe0', '#2fd46a'],
      desc: 'Orbs bounce, beams bend and shockwaves come back. Works on any core.' },
    /* Zusätze */
    kanone: { name: 'Rapid Fire', art: 'form', price: 1200, unlock: 0, color: ['#4d8dff', '#dbe8ff'], desc: 'Fires small, quick shots at a high rate. More damage, but much more heat.' },
    gewehr: { name: 'Sniper', art: 'form', price: 1200, unlock: 0, color: ['#66ff5a', '#eaffd0'], desc: 'Aims at the nearest enemy when it fires. It does not steer: the shot then flies straight, fast and deep.' },
    streu: { name: 'Scattergun', art: 'form', price: 1200, unlock: 0, color: ['#cf6bff', '#f3e0ff'], desc: 'Three at once, in a fan. Every level adds two more.' },
    welle: { name: 'Weaver', art: 'form', price: 1500, unlock: 0, color: ['#3dffd0'], desc: 'Shots fly in winding lines, beams and waves swing from side to side.' },
    drohne: { name: 'Seeker Drones', art: 'form', price: 2000, unlock: 1, color: ['#8e86ff', '#ffffff'], desc: 'Steers in flight: shots chase their target. Beams, flames and waves always turn toward the nearest enemy.' },
    lader: { name: 'Cannon', art: 'form', price: 2000, unlock: 0, color: ['#9fd0ff', '#ffffff', '#3d7dff'], desc: 'Charges on its own; tap the weapon button to fire one huge shot. Needs a heavy mount.' },
    mini: { name: 'Miniaturizer', art: 'form', price: 1500, unlock: 1, color: ['#ffb3c8', '#ffffff'], desc: 'Small, light shots: less damage, but far less heat. Made for light ships, where it leaves room for a higher fire rate.' }
  };
  SP.ART = { traeger: { name: 'Core', text: 'Core: shoots on its own; every weapon needs one' },
    roh: { name: 'Element', text: 'Element: not a weapon. Combine it with a core' },
    form: { name: 'Shaper', text: 'Shaper: not a weapon. Combine it with a core or a finished weapon' } };

  /* Feste Waffen aus Kern und Element, dazu die Eigennamen: Kennung, Name, Farbe. Mit m und desc ein eigenes Profil, ohne m folgt es aus den Regeln
     der Zusätze. Steckt eine Waffe mit Eigennamen in einer größeren, gibt sie ihr den Namen; bei zweien gewinnt die weiter unten stehende. */
  SP.WAFFEN = {
    photon: { from: ['blase', 'licht'], name: 'Photon Rocket', color: ['#dff0ff', '#6ab8ff'], desc: 'Slow, heavy ball of light that goes through every target.',
      m: { form: 'orb', dmg: 5, rate: 0.37, speed: 0.8, size: 1.9, pierce: 99, heat: 1.9 } },
    laser: { from: ['strahl', 'licht'], name: 'Laser', color: ['#ff2e4d'], desc: 'Focused light: a continuous beam that pierces two targets and hits the third.',
      m: { form: 'beam', dmg: 1.5, pierce: 2 } },
    stoss_licht: { from: ['stoss', 'licht'], name: 'Flashlight', color: ['#e8fbff', '#ffffff'], desc: 'A flash of light that does hardly any damage but blinds: blinded enemies don\'t fire. Lights up the dark without waking anyone.',
      m: { form: 'front', dmg: 1, rate: 0.24, arc: 1.5, speed: 2.4, pierce: 2, blend: 1.3, heat: 0.4 } },
    explosiv: { from: ['blase', 'flamme'], name: 'Fire Rocket', color: ['#ff7a2e', '#ffffff', '#ff6a1a'], desc: 'Unguided rocket: flies straight, explodes in a large radius and sets its target on fire.',
      m: { form: 'bullet', dmg: 2.05, rate: 0.85, size: 1.4, explode: 70, burn: 5, heat: 1.45 } },
    flammenwerfer: { from: ['strahl', 'flamme'], name: 'Flamethrower', color: ['#ff9a2e', '#ffe14d', '#ff2e1a'], desc: 'Short range, hits everything in the cone and sets enemies on fire.',
      m: { form: 'flame', dmg: 0.34, rate: 5, speed: 0.6, jitter: 0.2, burn: 6 } },
    stoss_flamme: { from: ['stoss', 'flamme'], name: 'Fire Roller', color: ['#ff6a24', '#ffffff', '#ff2e1a'], desc: 'A wall of fire that sets everything ablaze; its path keeps glowing.',
      m: { form: 'front', dmg: 6, rate: 0.24, arc: 1.5, speed: 0.8, burn: 9 } },
    elektroschuss: { from: ['blase', 'blitz'], name: 'Electro Shot', color: ['#c58cff', '#ffffff', '#8a5aff'], desc: 'Hits, briefly holds the target and jumps straight to another enemy.',
      m: { form: 'orb', dmg: 4.3, speed: 1, size: 1.6, rate: 0.4, chain: 1, hold: 0.6, heat: 2.1 } },
    lichtbogen: { from: ['strahl', 'blitz'], name: 'Arc Light', color: ['#a86aff', '#f6eaff', '#8a5aff'], desc: 'Crackling beam that jumps from its target to two more enemies.',
      m: { form: 'beam', dmg: 1.5, chain: 2 } },
    stoss_blitz: { from: ['stoss', 'blitz'], name: 'Pulse Wave', color: ['#b07cff', '#ffffff', '#8a5aff'], desc: 'Briefly holds enemies and jumps over at the edge of the wave.',
      m: { form: 'front', dmg: 6.4, rate: 0.24, arc: 1.5, chain: 1, hold: 0.6 } },
    frostkugel: { from: ['blase', 'eis'], name: 'Frost Orb', color: ['#7ad8ff', '#ffffff', '#3d8aff'], desc: 'Big ball of ice: the first hit slows, the second freezes the target.',
      m: { form: 'orb', dmg: 4.5, speed: 0.7, size: 2.1, rate: 0.38, frost: 2, heat: 2.2 } },
    froststrahl: { from: ['strahl', 'eis'], name: 'Frost Beam', color: ['#b0e4ff', '#ffffff', '#3d8aff'], desc: 'Icy continuous beam: slows instantly and freezes whatever stays in it for two seconds.',
      m: { form: 'beam', dmg: 1.5, frost: 2 } },
    stoss_eis: { from: ['stoss', 'eis'], name: 'Frost Wave', color: ['#7fe4ff', '#ffffff', '#3d8aff'], desc: 'Slows everything it reaches; the second wave freezes.',
      m: { form: 'front', dmg: 6.4, rate: 0.24, arc: 1.5, frost: 2 } },
    blase_gummi: { from: ['blase', 'gummi'], name: 'Giant Bouncer', color: ['#5affd0', '#f4ffe0'], desc: 'Big, heavy ball that jumps from enemy to enemy and bursts on every impact without breaking up.',
      m: { form: 'orb', prall: 3, dmg: 4.4, rate: 0.37, speed: 0.75, size: 2.2, explode: 26, heat: 1.75 } },
    strahl_gummi: { from: ['strahl', 'gummi'], name: 'Bent Beam', color: ['#5affe0', '#f4ffe0'], desc: 'Continuous beam that doesn\'t end at the first enemy but bends and hits the next.',
      m: { form: 'beam', prall: 2, dmg: 1.45 } },
    stoss_gummi: { from: ['stoss', 'gummi'], name: 'Echo Wave', color: ['#7dff9d', '#f4ffe0'], desc: 'Pressure front that turns around at the end of its path or at the screen edge and hits again on the way back.',
      m: { form: 'front', prall: 1, dmg: 6.3, rate: 0.24, arc: 1.5 } },
    /* Eigennamen: Grundwaffe und ein Zusatz */
    blase_kanone: { from: ['blase', 'kanone'], name: 'Rapid Orb', color: ['#4d9dff', '#dbe8ff'] },
    blase_lader: { from: ['blase', 'lader'], name: 'Orb Cannon', color: ['#9fd0ff', '#ffffff', '#3d7dff'] },
    puls: { from: ['strahl', 'licht', 'kanone'], name: 'Pulse Laser', color: ['#df9bff', '#f6e6ff'] },
    streubomben: { from: ['blase', 'flamme', 'streu'], name: 'Cluster Bombs', color: ['#ff8a5a', '#6a8cff', '#ff6a1a'] },
    lanze: { from: ['strahl', 'flamme', 'gewehr'], name: 'Thermal Lance', color: ['#ffd21a', '#ffffff', '#ff5a1a'] },
    rail: { from: ['strahl', 'licht', 'gewehr'], name: 'Railgun', color: ['#9d6bff', '#e6dcff'] },
    panzerbrecher: { from: ['blase', 'flamme', 'gewehr'], name: 'Tank Buster', color: ['#ff7a4d', '#3db8ff', '#ff6a1a'] }
  };
  /* Kurzname eines bloßen Kerns, wenn ein Vorsatz davorsteht (Scatter Orb) */
  SP.KERN_KURZ = { blase: 'Orb', strahl: 'Beam', stoss: 'Shockwave' };

  /* ---------- Regeln der Zusätze ----------
     Jeder Zusatz wirkt immer gleich. dps, hitze = Faktor auf Schaden und Hitze je Sekunde; pre = Vorsatz im Namen (in der Folge von vor), tip = Halbsatz der
     Beschreibung, tipBeam … = derselbe je Geschossart. Darunter je Geschossart (schuss = bullet und orb) Faktoren auf das Profil, plus = Zuschläge,
     setzt = feste Werte. Programm: js/model/catalog.js
     Richtwert: Jeder Zusatz bringt am Ziel rund ein Viertel mehr Schaden und seine Eigenschaft, für höchstens ein Zehntel mehr Hitze. Rapid Fire bringt mehr
     und heizt dafür stark, der Miniaturizer umgekehrt. Beim Scattergun steht mehr, weil vom Fächer selten alles dasselbe Ziel trifft. */
  SP.FORMER = {
    vor: ['mini', 'lader', 'kanone', 'drohne', 'welle', 'gewehr', 'streu'],
    /* puls: Aus einem Strahl werden einzelne Pulse, ein Rohr, dicht hintereinander. teil = Anteil der Kälte und des Festhaltens je Treffer, weil es viel mehr Treffer sind */
    kanone: { pre: 'Rapid', dps: 1.6, hitze: 1.7, tip: 'quick succession of small shots', tipBeam: 'quick succession of short pulses', tipFlame: 'burns in a quicker beat', tipFront: 'waves at twice the rate', teil: 0.4,
      schuss: { tempo: 2.4, mindest: 1.9, size: 0.55, speed: 1.2, explode: 0.65, plus: { jitter: 0.03 } }, puls: { rate: 2.4, speed: 2.4, size: 1, jitter: 0.004 }, flame: { setzt: { takt: 9 } }, front: { tempo: 2, range: 0.95 } },
    gewehr: { pre: 'Sniper', dps: 1.3, hitze: 1.08, tip: 'aims when it fires, does not steer', tipBeam: 'single shots that aim themselves and go through everything', tipFlame: 'narrow, far-reaching jet that aims when it fires', tipFront: 'narrow and far-reaching, aims when it fires',
      schuss: { speed: 1.6, plus: { pierce: 1 } }, beam: { width: 1.2, setzt: { pierce: 99 } }, flame: { speed: 1.25, range: 1.7, jitter: 0.2, size: 0.8 }, front: { arc: 0.3, range: 1.55, speed: 1.6 } },
    streu: { pre: 'Scatter', dps: 1.6, hitze: 1.1, tip: 'three at once in a fan', tipFront: 'three waves side by side',
      schuss: { size: 0.85, plus: { count: 2 }, setzt: { arc: 0.4 } }, beam: { width: 0.85, plus: { count: 2 }, setzt: { arc: 0.3 } }, flame: { plus: { count: 2 }, setzt: { arc: 0.7 } }, front: { plus: { count: 2 }, setzt: { reihe: 62 } } },
    welle: { pre: 'Weaving', dps: 1.27, hitze: 1.08, tip: 'flies in winding lines', tipBeam: 'swings back and forth', tipFlame: 'snakes back and forth', tipFront: 'sloshes from one side to the other',
      schuss: { setzt: { wave: 1 } }, beam: { setzt: { wave: 1 } }, flame: { setzt: { wave: 1 } }, front: { arc: 0.85, setzt: { wave: 1 } } },
    drohne: { pre: 'Seeker', dps: 1.25, hitze: 1.08, tip: 'steers in flight', tipBeam: 'always turns toward the nearest enemy', tipFlame: 'always turns toward the nearest enemy', tipFront: 'always breaks toward the nearest enemy',
      schuss: { speed: 0.75, setzt: { homing: 1 } }, beam: { setzt: { homing: 1 } }, flame: { setzt: { homing: 1 } }, front: { setzt: { homing: 1 } } },
    /* Miniaturizer: durch = Anteil der Durchschläge, der bleibt */
    mini: { pre: 'Mini', dps: 0.6, hitze: 0.35, tip: 'small and light, hardly any heat', durch: 0.5,
      schuss: { size: 0.6, explode: 0.75 }, beam: { width: 0.55 }, flame: { size: 0.75, range: 0.85 }, front: { range: 0.75, arc: 0.75 } },
    /* Cannon: Aus der Waffe wird ein aufgeladener Schuss, von Hand ausgelöst. Eine Ladung enthält den Schaden der Ladezeit.
         pur      – Hitzefaktor der Energiekugel ohne Element: so kühl wie die Startkanone, damit jeder weitere Zusatz an ihr nur wenig kostet
         time     – Ladezeit in Sekunden für eine Waffe von der Stärke des Grundschusses; sie wächst mit der Wurzel der Stärke, begrenzt auf timeMin..timeMax
         gap, folge – Abstand der Schüsse einer Salve in Sekunden, bei Fronten
         beam     – Strahl: burst Sekunden lang, width-mal so breit; durchdringt alles, wenn schon die Waffe durchdringt
         flame    – Feuerstoß: salvo Stöße kurz nacheinander, größer und weiter, Öffnung mindestens arc (mit Sniper eng), mit Rapid Fire viel Stöße, viel = Stöße mit Rapid Fire
         nova     – mit Scattergun: count Geschosse rundum; mit Rapid Fire zwei Ringe kurz nacheinander, jeder mit so vielen Geschossen wie im Feld zwei;
                    nach wende Sekunden, höchstens nach raus px, knickt jedes auf seinen nächsten Gegner in weite px ein und fliegt schub-mal so schnell weiter (js/game/wende.js)
         hail     – mit Rapid Fire: salvo Schüsse kurz nacheinander
         druck    – Stoßwelle: bildschirmbreite Front mit Öffnung arc (mit Sniper eng), Reichweite × range; mit Rapid Fire salvo Wellen hintereinander
         single   – sonst ein einzelner großer Schuss: size-mal so groß, pierce zusätzliche Durchschläge, Explosionsradius × blast
         tiers    – Ausbaustufen ab Waffenstufe from: size (Größe/Breite), more (Faktor auf die Salve), blast (Faktor auf den Explosionsradius, mindestens blastMin),
                    burst (Faktor auf die Strahldauer), time und heat (Ladezeit und Hitze wachsen mit), after (Nachexplosionen je Treffer, je afterDmg des
                    Treffers), burn (Brand je Sekunde als Anteil des Trefferschadens) */
    lader: { pre: 'Super', dps: 1.27, hitze: 0.75, pur: 0.353, tip: 'charges up and lets go at the push of a button',
      time: 3, timeMin: 2.4, timeMax: 6, gap: 0.05, folge: 0.16,
      beam: { burst: 1, width: 1.8 }, flame: { salvo: 8, viel: 14, size: 1.6, range: 1.4, arc: 0.5, eng: 0.16 },
      nova: { count: 24, zwei: 16, wende: 0.26, raus: 140, weite: 620, schub: 1.25 }, hail: { salvo: 12, jitter: 0.025 },
      druck: { arc: 3, eng: 0.75, range: 2.4, speed: 1.4, size: 1.8, salvo: 4 },
      single: { size: 1.8, pierce: 3, blast: 1.6 },
      tiers: [
        { from: 4, size: 1.25, more: 1.5, blast: 1.35, blastMin: 40, burst: 1.3, time: 1.15, heat: 1.15, after: 0, afterDmg: 0, burn: 0 },
        { from: 7, size: 1.5, more: 2, blast: 1.8, blastMin: 70, burst: 1.8, time: 1.3, heat: 1.3, after: 3, afterDmg: 0.35, burn: 0.12 }
      ] },
    such: 2,    // so viel weiter schlagen zielsuchende Pendler aus; gerade schneiden ihre Mittellinie genau am vordersten Gegner darauf (combat.js)
    tint: 0.4   // so weit verschieben die Zusätze zusammen die Farbe einer Waffe zu ihrer eigenen
  };
  /* Werte einzelner Waffen über den Regeln. Die beiden Startwaffen treffen auf Stufe 1 so hart, schnell und oft wie vor dem Umbau (start). */
  SP.EIGENHEIT = {
    blase_kanone: { rate: 1.9, dmg: 1.153, size: 0.65, speed: 1, jitter: 0.04, explode: 12, heat: 0.6, start: 0.871 },
    blase_lader: { rate: 0.13, dmg: 13.4, size: 1.7, speed: 1.15, pierce: 1, explode: 24, heat: 1.65, start: 1.082 },
    streubomben: { bomben: 4 }
  };
  /* Cluster Bombs und alles, was sie enthält: Beim Einschlag zerspringt die Rakete in m.bomben kleine Bomben, die selbst explodieren. anteil = Schaden je Bombe
     vom Treffer, r = Explosionsradius als Anteil des großen (mindestens rMin), zeit = Flugzeit von, bis, tempo = px je Sekunde, max = höchstens so viele im Bild */
  SP.BOMBEN = { anteil: 0.14, r: 0.6, rMin: 26, zeit: [0.28, 0.5], tempo: [90, 190], max: 36 };

  /* Sniper und jede Waffe, in der er steckt: zielt beim Abfeuern auf den nächsten Gegner im Bild, höchstens radius Einheiten weit und cone Grad beiderseits der
     Platzrichtung, und hält bei Geschossen vor; ohne Ziel geht der Schuss geradeaus. Er fliegt danach gerade – er lenkt nicht. Der Co-Pilot zielt genauso,
     nur rundum und ohne Grenze. */
  SP.AIM = { radius: 640, cone: 50 };
  /* Railgun: jeder Strahl mit Sniper (w.rail). Statt eines Dauerstrahls einzelne Schüsse: rate je
     Sekunde (mit Rapid Fire schnell-mal so viele) bei gleichem Schaden je Sekunde; jeder trifft im selben Augenblick alles auf seiner Bahn bis zum Bildrand oder Gelände,
     jeden Gegner einmal und voll. Die Spur danach ist reine Darstellung: trail Sekunden sichtbar (foe = Spur eines Gegners),
     höchstens max zugleich; überzählige verblassen in fade Sekunden. */
  SP.RAIL = { rate: 0.7, schnell: 2.4, trail: 1.7, foe: 0.8, max: 14, fade: 0.2 };
  /* Stoßwelle (form 'front', js/game/fronts.js): eine Bogenfront läuft von der Mündung aus und trifft jeden Gegner auf ihrem Weg genau
     einmal. reach = Reichweite in Spieleinheiten (× m.range), rand = Anteil des Schadens, der am Ende der Reichweite bleibt, folge =
     Abstand mehrerer Wellen in Sekunden, wellen = so viele Fronts je Salve laufen höchstens (sonst Bündel), pendel = Schwenk der Dünung (Bogenmaß), glut = Sekunden, die der Weg einer Feuerwalze nachbrennt,
     max = Fronts zugleich.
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
  SP.STOSS = { reach: 270, rand: 0.6, folge: 0.13, wellen: 5, pendel: 0.5, glut: 0.9, max: 40, zehrt: 0.17, lade: 0.35,
    stoss: { px: 80, stufe: 0.09, lade: [1.4, 1.6, 1.8], ring: 0.6, max: 240, klein: 16, mitte: 18, mittel: 0.5, gross: 0.14, rate: 7, muede: 1.1, erholt: 0.7, prall: 0.3, schuss: 6 },
    ring: { dmg: 0.5, takt: 0.22, strahl: 0.45, speed: 330 } };
  /* Abprallen (m.prall, js/game/gummi.js). schaden = Anteil, der nach jedem Abprall bleibt; wieder = Anteil an einem Gegner, den derselbe Schuss
     schon getroffen hat (sonst pendelte er zwischen Boss und Rand); weite = so weit weg darf das nächste Ziel liegen, eng = so weit nach hinten darf
     der Schuss dafür abknicken (Kosinus zur Flächennormalen); stufen = alle so viele Waffenstufen ein Abpraller mehr, max = höchstens so viele je
     Geschossart; flamme = Sekunden, die eine Flamme je Abprall länger brennt; viele = ab so vielen Geschossen im Bild prallt ein neues nur noch
     einmal ab; zeigen = so viele Abpraller je Zehntelsekunde bekommen einen Ring; kette = höchstens so weit springt ein Blitz nach dem Abprall */
  SP.GUMMI = { schaden: 0.75, wieder: 0.3, weite: 260, eng: -0.35, stufen: 3, max: { bullet: 5, orb: 5, beam: 3, front: 2 }, viele: 130, zeigen: 3, kette: 1 };
  SP.SCHWENK = 0.13;      // Sekunden, in denen ein Dauerstrahl, der sich selbst ausrichtet, zum nächsten Ziel schwenkt
  /* Farben eigener Projektile. Gold (Münzen) und Rot bis Magenta (Gegnerschüsse) sind tabu; Strahlen und Flammen sind frei. Jeder Eintrag:
     Farbton von, bis -> neuer Farbton von, bis. Frei bleiben Glut (15–23) und Lindgrün über Blau bis Violett (95–290). matt = bis zu
     dieser Buntheit (0–255) gilt eine Farbe als Weiß. glut = zusätzlich für Projektile mit
     Feuer: Grün neben dem Glutschweif ergäbe im Leuchten Gold. Angewandt in SP.shotColor (catalog.js). */
  SP.PROJEKTIL = { matt: 14, tabu: [[23, 45, 17, 23], [45, 95, 95, 112], [290, 325, 265, 289], [325, 375, 15, 21]],
    glut: [[23, 170, 16, 23]] };
})();
