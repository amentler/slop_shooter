/* Signaturwaffen der Bosse im Spielstand: Eigenwerte auf dem Katalogeintrag, Beute, Begegnungen und was der Händler deshalb
   nicht als Rezept führt. Werte: SP.SIGNATUR, SP.SIG (js/data/signatur.js). */
(function () {
  'use strict';
  const SP = window.SP, has = SP.has, M = SP.MODULES, Q = SP.SIGNATUR, BOSS = {}, FREMD = {};
  const idOf = function (key) { return key.split(':')[0]; };

  Object.keys(Q).forEach(function (b) {
    const q = Q[b], id = idOf(q.key), d = M[id], schuss = ['bullet', 'orb', 'front'].indexOf(d.m.form || 'bullet') >= 0, feuer = d.from.indexOf('flamme') >= 0;
    const f = function (c) { return schuss ? SP.shotColor(c, feuer) : c; };
    BOSS[id] = b;
    d.name = q.name; d.desc = q.desc; d.color = f(q.color[0]); d.c2 = f(q.color[1]); d.c3 = f(q.color[2]);
    Object.assign(d.m, q.m);
  });
  /* Alles, was ein Gegner, Wächter oder Boss trägt */
  const trag = function (key) { FREMD[idOf(key)] = 1; };
  SP.ARMS.carry.forEach(function (row) { Object.keys(row).forEach(function (t) { row[t].slice(1).forEach(trag); }); });
  Object.keys(SP.ARMS.boss).forEach(function (b) { SP.ARMS.boss[b].forEach(trag); });
  SP.LEVELS.concat(SP.ZUSATZ).forEach(function (L) { [L].concat(L.stages || []).forEach(function (s) { if (s.guard && s.guard.arm) trag(s.guard.arm); }); });

  /* Fusion, die man nur im Kampf findet oder selbst entdeckt: Der Händler bietet ihr Rezept nie an. Das gilt auch
     für Laser und Flammenwerfer. */
  SP.nurBeute = function (id) { return !!FREMD[id] && !!M[id].from; };
  /* Boss, dessen Signaturwaffe id ist, oder '' */
  SP.signaturVon = function (id) { return has(BOSS, id) ? BOSS[id] : ''; };

  /* save.bossw: Boss -> 1 begegnet, 2 seine Waffe erbeutet. Fehlt in alten Ständen: besiegte Bosse zählen als begegnet, ihre
     Waffe fällt also beim nächsten Sieg sicher. */
  SP.normBossw = function (o, completed) {
    const r = {};
    SP.missionen().forEach(function (L) { if (!L.boss) return; const v = o && typeof o === 'object' ? Math.min(2, Math.max(0, Math.floor(+o[L.boss]) || 0)) : 0, n = Math.max(v, completed[L.id] ? 1 : 0); if (n) r[L.boss] = Math.max(r[L.boss] || 0, n); });
    if (o && typeof o === 'object') Object.keys(Q).concat('nyx').forEach(function (b) { const v = Math.min(2, Math.max(0, Math.floor(+o[b]) || 0)); if (v && !r[b]) r[b] = v; });   // Boss ohne Mission in dieser Fassung: Beute bleibt vermerkt; nyx: js/data/rivale.js
    return r;
  };
  SP.bossStand = function (b) { return (SP.save.bossw && SP.save.bossw[b]) || 0; };
  /* Ist der Boss b in einer geschafften Mission besiegt? */
  SP.bossBesiegt = function (b) { return SP.missionen().some(function (l) { return (l.bossVon || l.boss) === b && SP.save.completed[l.id]; }); };
  SP.bossMerken = function (b, n) { const s = SP.save; if (!s.bossw) s.bossw = {}; s.bossw[b] = Math.max(s.bossw[b] || 0, n); };
  /* Zustand aller zehn für die Rezeptliste, in der Reihenfolge der alten zehn Missionen: { boss, id, stand } */
  SP.bossWaffen = function () {
    return SP.ENDLOS_REIHE.map(function (L) { const id = idOf(Q[L.boss].key), da = (SP.save.had && SP.save.had[id]) || SP.knows(id); return { boss: L.boss, id: id, stand: da ? 2 : Math.min(1, SP.bossStand(L.boss)) }; });
  };

  /* Beute des Bosses b in Mission nr: { sig: Waffe oder null, rest: Schlüssel seiner übrigen Waffen }. Beim ersten Mal sicher und
     in der höchsten Stufe der Mission, danach mit dem Anteil SP.SIG.wieder und in gewöhnlicher Stufe. */
  SP.signaturBeute = function (b, nr) {
    const ks = SP.ARMS.boss[b], key = ks[0], erst = SP.bossStand(b) < 2, da = erst || SP.rng() < SP.SIG.wieder;
    return { sig: !da ? null : erst ? { id: idOf(key), lvl: nr > SP.WEAPON_DROP.ZEILE ? SP.dropMaxLvl(nr) : Math.min(SP.dropMaxLvl(nr), SP.parseKey(key).lvl) } : SP.gegnerDrop(key, nr), rest: ks.slice(1) };
  };
})();
