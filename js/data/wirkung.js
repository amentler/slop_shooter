/* Angriffe mit eigener Wirkung auf das Schiff und der Moment nach einem harten Treffer (BALANCE.md, Abschnitt „Tempo, Wirkungen und Wucht“).
   Nur Werte; Regeln: js/game/wirkung.js (Wirkungen) und js/game/moment.js (Wackeln, Zeitlupe), Ton: A.schock in js/audio.js.
   Ein Angriff trägt hit: { wk: Name aus angriffe }, dazu wie bisher push. Das Zeichen am Geschoss oder Strahl hat die Farbe der Art (js/gfx/enemy-shots.js). */
(function () {
  'use strict';
  const SP = window.SP;
  SP.WIRKUNG = {
    schutz: 5,      // Sekunden nach dem Ende einer Wirkung, in denen keine weitere greift, gleich welcher Art und von wem
    starr: 1,       // so lange nach einer Betäubung oder einem Wurf beginnt kein Totalausfall (js/game/strom.js): nie zwei Sperren hintereinander
    ansage: 1.6,    // solange das Schiff verlangsamt ist, dauern neue Ansagen so viel länger: Es entkommt ihnen dann so gut wie sonst (nachgerechnet in js/tests/wirkung.js)
    inv: 0.6,       // nach jeder Wirkung mindestens so lange kein weiterer Schaden (nach einer Betäubung so lange ab ihrem Ende: Zeit, sich zu fangen)
    /* wort = steht kurz am Schiff · farbe = Zeichen am Angriff und am Schiff · tempo = Anteil des Schiffstempos, aus = Sekunden, in denen es am Ende zurückkehrt ·
       verlust = Anteil des noch vorhandenen Schilds, der verpufft (danach lädt er erst nach Ablauf wieder) · weg, tau = Zug zum Angreifer, abstand = nie näher als so viel */
    arten: {
      stun:  { wort: 'STUNNED', farbe: '#c9a6ff', ton: 'wkStun' },
      slow:  { wort: 'SLOWED', farbe: '#7fe9ff', ton: 'wkSlow', tempo: 0.6, aus: 0.35 },
      jam:   { wort: 'WEAPONS OFFLINE', farbe: '#8dff9a', ton: 'wkJam' },
      short: { wort: 'SHIELD SHORTED', farbe: '#7d9bff', ton: 'wkShort', verlust: 0.3 },
      hook:  { wort: 'HOOKED', farbe: '#ffffff', ton: 'wkHook', weg: 95, tau: 0.16, abstand: 150 }
    },
    /* art, sek = Dauer; gross = darf den großen Moment auslösen (Zeitlupe, js/game/moment.js) */
    angriffe: {
      goliathKanone:      { art: 'stun', sek: 0.35, gross: true },   // Bugkanone ab Phase 2, in Mission 1 die einzige Wirkung
      hydraAtem:          { art: 'slow', sek: 1.8 },    // der Kopf mit der Thermal Lance, ab Phase 2 (vorher beißt er nur)
      leviathanStrahl:    { art: 'jam', sek: 1.8, gross: true },
      arachneSchuss:      { art: 'hook', sek: 0.5 },
      matriarchinSchwarm: { art: 'short', sek: 4 },
      erebosLanze:        { art: 'stun', sek: 0.5, gross: true },
      erebosNova:         { art: 'short', sek: 4 },
      narzissStrahl:      { art: 'jam', sek: 1.8, gross: true },
      fenrisBiss:         { art: 'stun', sek: 0.6, gross: true },
      kronosZeiger:       { art: 'slow', sek: 2, gross: true },
      nyxLader:           { art: 'jam', sek: 1.6, gross: true },
      nyxBlase:           { art: 'slow', sek: 1.8 },
      mine:               { art: 'stun', sek: 0.4 },
      koppler:            { art: 'jam', sek: 1.4 },
      ion:                { art: 'short', sek: 3 },     // jede Waffe mit Ionen
      frost:              { art: 'slow', sek: 1.4 },    // jede Waffe mit Kälte, auch die der Hälften des Janus
      blase:              { art: 'slow', sek: 1.2 },    // Energieblase des Panzers
      waechterStun:       { art: 'stun', sek: 0.4 },
      waechterSlow:       { art: 'slow', sek: 1.6 },
      waechterJam:        { art: 'jam', sek: 1.5 },
      waechterShort:      { art: 'short', sek: 3.5 },
      waechterHook:       { art: 'hook', sek: 0.5 }
    },
    /* Getragene Waffe eines normalen Gegners: [Typ, Waffe, Angriff, ab Stufe] */
    traeger: [['panzer', 'blase', 'blase', 2]],
    /* Zwischengegner nach Namen: Ihre Waffe lädt bei jeder jede-ten Salve die Wirkung, zu sehen am Zeichen an der Mündung. push der Waffe bleibt daneben erhalten */
    jede: 2,
    waechter: {
      'Fog Warden': 'waechterSlow', 'Gate Guard': 'waechterShort', 'Mine Master': 'waechterJam', 'Lock Keeper': 'waechterJam', 'Brood Mother': 'waechterSlow',
      'Outpost': 'waechterStun', 'Gatebreaker': 'waechterShort', 'Ice Warden': 'waechterSlow', 'Grinder': 'waechterStun', 'Sun Servant': 'waechterJam', 'Nightmare': 'waechterSlow',
      'Lead Hound': 'waechterHook', 'Drover': 'waechterStun', 'Doorman': 'waechterJam', 'Nurse': 'waechterShort'
    }
  };
  SP.ARMS.hit.blase_gewehr = { wk: 'ion' };
  SP.ENEMIES.mine.blast.hit = { wk: 'mine' };
  SP.ENEMIES.koppler.arc.hit = { wk: 'koppler' };

  /* Der Moment nach einem Treffer. s = Schwere, Anteil des Treffers an Hülle und Schild zusammen. Nur Anzeige und Bildtakt, nie im Zeitraffer.
     leicht  ab dieser Schwere wackelt das Bild kurz, beliebig oft · hart = ab hier (und bei jeder Wirkung) stark, dazu tiefer Schlag und kurz dumpfer Ton
     weit    Ausschlag in Einheiten [von, bis] für leicht und hart · ruhig = Abklingzeit in s
     gross   ab dieser Schwere (oder bei einem Angriff mit gross) der große Moment: Zeitlupe, Stille und Pfeifen. In Mission 1 nur bei einem Bossangriff mit gross
             alle = so viele Sekunden echter Zeit liegen mindestens dazwischen · jeBoss = höchstens so oft je Bosskampf
     lupe    dauer in s echter Zeit, tief = Tempo, halt = so lange bleibt es dort, danach weich zurück; Finger und Schiff laufen dabei in echter Zeit weiter */
  SP.MOMENT = {
    leicht: 0.03, hart: 0.12, voll: 0.3, weit: { leicht: [2.5, 5.5], hart: [7, 13] }, ruhig: { leicht: 0.14, hart: 0.22 },
    gross: { ab: 0.2, alle: 30, jeBoss: 2 }, lupe: { dauer: 1.5, tief: 0.5, halt: 0.7 }
  };
})();
