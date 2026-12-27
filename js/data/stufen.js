/* Stufe der Missionen (KAMPAGNE.md 6): Die Stärke (1 bis SP.STUFE_MAX) ist von der Nummer in der Kampagne getrennt. Alles, was sich nach
   der Stärke richtet (Beute, Gegnerwaffen, Vorhalt, Tempo, Druck, Ansagen, Verstärkung, SP.SCHADEN_NORMAL, Musik), liest im Flug
   SP.game.S.stufe und sonst SP.stufe(Index), nie den Index selbst. Eine Mission darf das Feld stufe auch selbst tragen.
   Trägt sie dazu kampf, dann gilt stufe nur für die Beute (S.beute, gehört zum Platz in der Kampagne) und kampf für alles andere (S.stufe, gehört zur Mission).
   Steht hinter levels*.js und encounters.js; mit der Datendatei je Mission wandert das Feld dorthin. */
(function () {
  'use strict';
  const SP = window.SP;
  const STUFE = { truemmer: 1, nebel: 2, zitadelle: 3, guertel: 4, traeger: 5, schlund: 6, spiegelmeer: 7, zwielicht: 8, treibjagd: 9, herzwerk: 10 };
  SP.STUFE_MAX = 10;
  SP.FINALE = SP.KAMPAGNE.plan[SP.KAMPAGNE.aktiv].slice(-1)[0];   // mit dieser Mission ist die Kampagne geschafft; js/data/aufstellung.js setzt sie je Fassung neu
  SP.LEVELS.forEach(function (L) { if (!L.stufe) L.stufe = STUFE[L.id]; });
  /* Zusatzeinsätze und Vorrat des Endlosmodus als Missionen, nach den Listen in js/data/kampagne.js */
  const mission = function (id) { return SP.MISSION && SP.MISSION[id] || SP.LEVELS.filter(function (l) { return l.id === id; })[0]; };
  SP.ZUSATZ = SP.KAMPAGNE.zusatz[SP.KAMPAGNE.aktiv].map(mission);
  SP.ENDLOS_REIHE = SP.KAMPAGNE.endlos.map(mission);
  /* Mission mit dem Index idx: erst die Kampagne, dahinter die Zusatzeinsätze. Sonst undefined. */
  SP.missionVon = function (idx) { return SP.LEVELS[idx] || SP.ZUSATZ[idx - SP.LEVELS.length]; };
  /* Stufe der Mission mit dem Index idx; ohne Mission (Testgelände) NaN: Damit gilt überall der schwächste Wert, und kein Gegner trägt eine Waffe. */
  SP.stufe = function (idx) { const L = SP.missionVon(idx); return L ? L.stufe : NaN; };
  /* Wie stark die Gegner kämpfen (S.stufe im Flug), siehe kampf oben */
  SP.kampfStufe = function (idx) { const L = SP.missionVon(idx); return L ? L.kampf || L.stufe : NaN; };
  /* Index einer Mission nach Kennung; alles andere (Index, 'test') kommt unverändert zurück. */
  SP.missionIdx = function (id) { const i = SP.LEVELS.concat(SP.ZUSATZ).findIndex(function (l) { return l.id === id; }); return i < 0 ? id : i; };
})();
