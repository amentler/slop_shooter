/* Einsatz in Etappen (MISSIONEN.md 1): Aufteilung der Missionen, Wegpunkte im Spielstand, Etappenende, Bergung.
   Spielstand save.run = { live: Kennung der Mission, deren Einsatz gerade zwischen zwei Etappen steht, sonst null,
     at: { Kennung: { st: Etappe, ab der es weitergeht (0 = erste), pz: so viele Etappenprämien sind ausgezahlt, fails: Fehlversuche, hier: davon in dieser Etappe } } }.
   live wird erst mit der ersten geschafften Etappe gesetzt: Solange es steht, ist der Händler zu (SP.shopOpen).
   Gutgeschrieben wird immer sofort und genau einmal; mitten im Flug wird kein Zwischenstand gespeichert. */
(function () {
  'use strict';
  const SP = window.SP, has = SP.has, A = SP.act, R = SP.RUN;

  /* Etappen der Mission L als [{ name, waves, terrain, guard, hp }], Zeiten ab Etappenbeginn. Ohne L.stages ist die Mission
     eine Etappe. Eine Etappe hat eigene waves und terrain oder schneidet sie aus denen der Mission: alles ab der Zeit von
     bis zur nächsten Etappe, verschoben um ab (ohne Angabe von − 2: zwei Sekunden Ruhe); dazu = weitere Wellen, einfluege = Gruppen von oben, der Seite und hinten (js/data/einfluege.js), Zeiten immer ab Etappenbeginn. */
  SP.stagesOf = function (L) {
    if (!L.stages) return [{ name: L.name, welt: 0, waves: L.waves, terrain: L.terrain || [], einfluege: L.einfluege || [], feuer: L.feuer, hp: 1, dmg: 1 }];
    return L.stages.map(function (s, i) {
      const from = s.von || 0, to = L.stages[i + 1] ? L.stages[i + 1].von : 1e9, off = s.ab !== undefined ? s.ab : from ? from - 2 : 0;
      const at = function (t) { return Math.round((t - off) * 100) / 100; };
      return {
        name: s.name, guard: s.guard || null, einfluege: s.einfluege || [], feuer: s.feuer || L.feuer, hp: s.hp || R.hp[i], dmg: s.dmg || 1, druck: s.druck || L.druck, welt: s.welt !== undefined ? s.welt : i,
        waves: s.waves || L.waves.filter(function (w) { return w[0] >= from && w[0] < to; }).map(function (w) { return [at(w[0])].concat(w.slice(1)); }).concat(s.dazu || []),
        terrain: s.terrain || (L.terrain || []).filter(function (d) { return d.t >= from && d.t < to; }).map(function (d) { return Object.assign({}, d, { t: at(d.t) }); })
      };
    });
  };
  /* Sicht auf die Mission für die Etappe st (im Flug SP.game.S.L; welt = Abwandlung des Hintergrunds, fehlt bei nur einer Etappe): Wellen, Gelände, Wächter und Gegnerleben der Etappe, boss nur in der letzten. */
  SP.stageLevel = function (L, st) {
    const all = SP.stagesOf(L), s = all[st];
    if (all.length < 2) return L;
    return Object.assign({}, L, { waves: s.waves, terrain: s.terrain, einfluege: s.einfluege, feuer: s.feuer, hpMul: L.hpMul * s.hp, dmgMul: L.dmgMul * s.dmg, guard: s.guard, druck: s.druck, stageName: s.name, welt: s.welt, boss: st === all.length - 1 ? L.boss : undefined });
  };

  /* ---------- Wegpunkte ---------- */
  function levelOf(id) { return SP.missionen().filter(function (l) { return l.id === id; })[0]; }
  function entry(id) { const at = SP.save.run.at; return at[id] || (at[id] = { st: 0, pz: 0, fails: 0, hier: 0 }); }
  SP.freshRun = function () { return { live: null, at: {} }; };
  /* Liest den Abschnitt aus fremden oder älteren Daten (fehlt er: kein Einsatz). */
  SP.normRun = function (o) {
    const r = SP.freshRun(), at = o && typeof o === 'object' && o.at, num = function (v, max) { return Math.min(max, Math.max(0, Math.floor(+v || 0))); };
    if (at && typeof at === 'object') SP.missionen().forEach(function (l) {
      const e = has(at, l.id) && at[l.id], n = SP.stagesOf(l).length;
      if (e && typeof e === 'object') r.at[l.id] = { st: num(e.st, n - 1), pz: num(e.pz, n - 1), fails: num(e.fails, 999), hier: num(e.hier, 999) };
    });
    if (o && has(r.at, o.live) && r.at[o.live].st > 0) r.live = o.live;
    return r;
  };
  /* Index der Mission, deren Einsatz zwischen zwei Etappen steht, sonst −1. */
  SP.runLive = function () { const id = SP.save && SP.save.run ? SP.save.run.live : null; return id ? SP.missionen().findIndex(function (l) { return l.id === id; }) : -1; };
  SP.shopOpen = function () { return SP.runLive() < 0; };
  /* Etappe, ab der die Mission idx weitergeht. SP.runForce: Entwicklerparameter ?etappe= (js/dev.js). */
  SP.runForce = null;
  SP.runStage = function (idx) {
    const L = SP.missionVon(idx);
    if (!L) return 0;
    if (SP.runForce !== null) return Math.min(SP.stagesOf(L).length - 1, SP.runForce);
    return has(SP.save.run.at, L.id) ? SP.save.run.at[L.id].st : 0;
  };
  /* Verstärkung (SP.RUN.hilfe): Anteil, um den Hülle, Schild und Schaden beim nächsten Versuch der Mission idx wachsen; 0 = keine.
     Zählt bis Mission 6 die Niederlagen in der Mission und verfällt mit ihrem Sieg, danach die in der Etappe am Wegpunkt; abschaltbar (save.hilfe). */
  SP.hilfe = function (idx) {
    const L = SP.missionVon(idx), e = L && has(SP.save.run.at, L.id) && SP.save.run.at[L.id], H = SP.hilfeRegel(idx), n = e ? (H.mission ? e.fails : e.hier) : 0;
    if (!e || !SP.save.hilfe || n < H.von) return 0;
    return Math.min(H.max, Math.round((H.start + H.je * (n - H.von)) * 100) / 100);
  };
  /* Regel der Verstärkung in der Mission idx. */
  SP.hilfeRegel = function (idx) { const n = SP.stufe(idx), H = R.hilfe; return n > H.spaet.ab ? H.spaet : n <= H.frueh.bis ? H.frueh : H; };
  SP.verstaerkt = function (st, h, idx) { if (h) { st.hull = Math.round(st.hull * (1 + h)); st.shield = Math.round(st.shield * (1 + h)); st.dmg *= 1 + h * (idx === 'endlos' ? 1 : SP.hilfeRegel(idx).schaden); } return st; };
  /* Das teuerste Schiff, das der Händler verkauft, das die Kasse hergibt und das mehr kostet als das geflogene; null = keins. */
  SP.bessereWahl = function () {
    const s = SP.save, jetzt = SP.SHIPS[s.ship].price || 0;
    return Object.keys(SP.SHIPS).filter(function (id) { const d = SP.SHIPS[id]; return !has(s.ships, id) && d.price > jetzt && d.price <= s.credits && !(d.unlock > SP.completedCount()); })
      .sort(function (a, b) { return SP.SHIPS[b].price - SP.SHIPS[a].price; })[0] || null;
  };
  /* Prämie der Etappe st; die letzte zahlt aus, was von reward noch offen ist (SP.runEnd). */
  function share(L, st) { return Math.round(L.reward * R.share[SP.stagesOf(L).length - 1][st] / SP.COINS.round) * SP.COINS.round; }
  SP.stageShare = share;

  /* ---------- Handlungen ---------- */
  function add(n) { SP.save.credits = Math.min(SP.ECO.cap, SP.save.credits + n); }
  /* Etappe st der Mission idx geschafft (nicht die letzte): Eingesammeltes, Etappenprämie, neuer Wegpunkt. */
  A.stageEnd = function (r) {
    const L = SP.missionVon(r.idx), e = entry(L.id), prize = r.st >= e.pz ? share(L, r.st) : 0;
    add(r.credits + prize);
    e.pz = Math.max(e.pz, r.st + 1); e.st = r.st + 1; e.hier = 0; SP.save.run.live = L.id;
    const gift = SP.partner([1, 1, 1]);   // auch in der Zwischenstation gibt es etwas zu kombinieren (wie in missionEnd)
    if (gift) SP.invAdd(gift.id, gift.lvl, 1);
    SP.commit();
    return { ok: true, reward: prize, next: e.st, gift: gift || null };
  };
  /* Teil von A.missionEnd (actions.js): schließt den Einsatz ab und liefert { reward: noch offene Missionsprämie, salvage: Bergung }.
     Bergung: bei einer Zerstörung ein Anteil dessen, was in dieser Etappe eingesammelt wurde (earned), noch einmal dazu. */
  SP.runEnd = function (L, win, earned) {
    const run = SP.save.run, e = entry(L.id), n = SP.stagesOf(L).length, out = { reward: 0, salvage: 0 };
    run.live = null;
    if (win) {
      out.reward = L.reward;
      for (let i = 0; i < e.pz; i++) out.reward -= share(L, i);
      delete run.at[L.id];
      return out;
    }
    if (e.fails < R.salvageMax) out.salvage = Math.round((earned || 0) * R.salvage[n - 1] / SP.COINS.round) * SP.COINS.round;
    e.fails++; e.hier++;
    return out;
  };
  /* Einsatz aufgeben: beginnt wieder bei Etappe 1, der Händler ist offen. Gutgeschriebenes bleibt; ausgezahlte Etappenprämien
     gibt es bis zum Sieg nicht noch einmal. */
  A.runQuit = function (id) {
    if (!levelOf(id) || !has(SP.save.run.at, id)) return { ok: false, why: 'none' };
    if (SP.save.run.at[id].st) SP.save.run.at[id].hier = 0;
    SP.save.run.at[id].st = 0;
    if (SP.save.run.live === id) SP.save.run.live = null;
    SP.commit();
    return { ok: true };
  };
})();
