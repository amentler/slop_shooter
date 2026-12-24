/* Erstattung: Zusatzgeräte, für die ein Schiff keine Fassung (mehr) hat, werden beim Laden zum heutigen Preis samt
   Aufwertungen gutgeschrieben. Aufgerufen nur aus normalize in save.js; rechnet mit den rohen, noch nicht bereinigten Daten.
   Gilt nur für Stände aus der Zeit vor den Fassungen (ohne das Feld gear).
   SP.refunded = { credits, items: [{ ship, name, lvl, value }] } der letzten Bereinigung oder null (Hinweis im Menü). */
(function () {
  'use strict';
  const SP = window.SP, has = SP.has, CO = SP.CO_SLOT;
  function int(x) { return Math.max(0, Math.floor(+x || 0)); }
  function lvlOf(x) { return Math.min(SP.EQ_MAX_LVL, Math.max(1, int(x))); }
  function shipsOf(o) {
    const l = (o && o.ships) || {};
    return Object.keys(SP.SHIPS).filter(function (id) { return has(l, id) && l[id]; }).map(function (id) { return { id: id, eq: l[id].eq || {}, src: l[id] }; });
  }

  /* Was ein Gerät im Platz slot auf Stufe lvl heute insgesamt kostet. */
  SP.eqValue = function (kind, slot, lvl) {
    let sum = SP.EQUIP[kind].price[slot];
    for (let l = 1; l < lvl; l++) sum += SP.eqUpCost(kind, slot, l);
    return sum;
  };
  /* Geräte ohne Fassung in rohen Spielstanddaten. */
  function lostEq(o) {
    const out = [];
    shipsOf(o).forEach(function (s) {
      SP.EQ_KINDS.forEach(function (k) {
        const E = SP.EQUIP[k], n = Math.min(E.price.length, int(s.eq[k])), lv = (s.src.eqLvl && s.src.eqLvl[k]) || [];
        for (let i = SP.SHIPS[s.id][SP.EQ_SLOT[k]]; i < n; i++) {
          const lvl = lvlOf(lv[i]);
          out.push({ id: s.id + k + i, ship: s.id, name: E.names ? E.names[i] : E.name, lvl: lvl, value: SP.eqValue(k, i, lvl) });
        }
      });
    });
    return out;
  }
  /* Waffenkühler am Platz des Co-Piloten, wenn das Schiff keinen Sitz mehr haben kann. */
  function lostCool(o) {
    return shipsOf(o).filter(function (s) { return !SP.SHIPS[s.id].xCopilot && Array.isArray(s.src.wcool) && int(s.src.wcool[CO]) > 0; }).map(function (s) {
      const lvl = lvlOf(s.src.wcool[CO]);
      let sum = SP.WCOOL.price;
      for (let l = 1; l < lvl; l++) sum += SP.wcoolUpCost(l);
      return { id: s.id + 'wcool', ship: s.id, name: 'Waffenkühler des Co-Piloten', lvl: lvl, value: sum };
    });
  }
  /* Ist o die Fortsetzung von old? Missionen, Schiffe, Attribute und Geräte gehen im Spiel nie verloren; fehlt etwas davon,
     wurde inzwischen neu begonnen oder ein fremder Stand importiert – dann steht aus old nichts zu. */
  function follows(o, old) {
    const pts = function (d, s, a) { return Math.min(SP.ATTR_MAX * SP.ATTR_PTS, int(s.src.attrs && s.src.attrs[a.id]) * (d.v === 1 ? 6 : 1)); };
    const now = {};
    shipsOf(o).forEach(function (s) { now[s.id] = s; });
    return SP.missionen().every(function (l) { return !(old.completed && old.completed[l.id]) || !!(o.completed && o.completed[l.id]); }) &&
      shipsOf(old).every(function (s) {
        const n = now[s.id];
        return !!n && SP.ATTRS.every(function (a) { return pts(o, n, a) >= pts(old, s, a); }) &&
          SP.EQ_KINDS.every(function (k) { return int(n.eq[k]) >= Math.min(SP.SHIPS[s.id][SP.EQ_SLOT[k]], int(s.eq[k])); });
      });
  }

  /* Schreibt s die Geräte ohne Fassung aus o gut. old = Stand unter einem früheren Schlüssel (oder null): daraus zählen nur
     Geräte, die in o schon ersatzlos gestrichen sind, und nur, solange o den Merker refunded nicht trägt. */
  SP.refundLost = function (s, o, old) {
    if (SP.gearDone(o)) { SP.refunded = null; return; }   // Geräte sind schon Gegenstände: was keine Fassung hat, liegt im Lager
    const items = lostEq(o);
    if (old && !o.refunded && follows(o, old)) {
      const seen = items.map(function (x) { return x.id; });
      lostEq(old).forEach(function (x) { if (seen.indexOf(x.id) < 0) items.push(x); });
    }
    lostCool(o).forEach(function (x) { items.push(x); });
    const sum = items.reduce(function (a, x) { return a + x.value; }, 0);
    s.credits = Math.min(SP.ECO.cap, s.credits + sum);
    SP.refunded = items.length ? { credits: sum, items: items } : null;
  };
  /* Hinweistext zur letzten Erstattung, leer ohne Erstattung. */
  SP.refundText = function () {
    const r = SP.refunded;
    return r ? 'Erstattet: ' + r.items.map(function (x) { return x.name + (x.lvl > 1 ? ' (Stufe ' + x.lvl + ')' : ''); }).join(', ') +
      ' – ◈\u00A0' + SP.util.fmt(r.credits, true) + '. Dein Schiff hat dafür keine Fassung mehr.' : '';
  };
})();
