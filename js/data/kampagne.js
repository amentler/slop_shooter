/* Listen der Missionen (KAMPAGNE.md 1, 3, 5): Reihenfolge der Kampagne, Zusatzeinsätze und Vorrat des Endlosmodus. Alles über Kennungen.
     aktiv    gültige Fassung der Kampagne. 2 = elf Missionen (seit 25.12.2026), 1 = die alten zehn.
              ?kampagne=1 in der Adresszeile zeigt die andere Fassung mit dem eigenen Spielstand; gespeichert wird dabei nichts.
     plan     je Fassung die Reihenfolge der Kampagne
     zusatz   je Fassung die Zusatzeinsätze: freiwillig, nicht Teil der Reihenfolge, zählen aber als geschaffte Missionen
     endlos   Vorrat des Endlosmodus. Der Platz darin ist sein Maß der Gefahr; unabhängig von der Kampagne und nie umstellen (offene Läufe rechnen damit).
   Spielstände rechnet js/model/kampagne.js beim Laden und Import von jeder Fassung in jede um, allein aus diesen Listen.
   Ändern: War eine Fassung schon veröffentlicht, bleibt ihre Liste stehen und eine neue Fassung mit der nächsten Nummer kommt dazu. Kennungen werden nie umbenannt. */
(function () {
  'use strict';
  const SP = window.SP;
  const ALT = ['truemmer', 'nebel', 'zitadelle', 'guertel', 'traeger', 'schlund', 'spiegelmeer', 'zwielicht', 'treibjagd', 'herzwerk'];
  SP.KAMPAGNE = {
    aktiv: 2,
    plan: {
      1: ALT,
      2: ['truemmer', 'nebel', 'schleich', 'zitadelle', 'ez-morgenstern', 'guertel', 'kernschmelze', 'schlund', 'spiegelbild', 'echo', 'herzwerk']
    },
    zusatz: { 1: [], 2: ['traeger', 'spiegelmeer', 'zwielicht', 'treibjagd'] },
    endlos: ALT.slice(),
    schlundBoss: 'erebos'   // Endgegner der Mission 8: 'erebos' oder 'nyx' (dann das Wiedersehen mit dem Rivalen aus Mission 6). Werte dazu: js/data/umbau.js
  };
  const v = +new URLSearchParams(window.location.search).get('kampagne');
  if (SP.KAMPAGNE.plan[v] && v !== SP.KAMPAGNE.aktiv) { SP.KAMPAGNE.aktiv = v; SP.saveReadonly = true; }
})();
