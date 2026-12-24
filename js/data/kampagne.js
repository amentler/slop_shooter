/* Listen der Missionen (KAMPAGNE.md 1, 3, 5): Reihenfolge der Kampagne, Zusatzeinsätze und Vorrat des Endlosmodus. Alles über Kennungen.
     aktiv    gültige Fassung der Kampagne. 1 = die heutigen zehn. Erst mit Schritt 6 des Bauplans wird daraus 2.
              ?kampagne=2 in der Adresszeile zeigt eine andere Fassung mit dem eigenen Spielstand; gespeichert wird dabei nichts.
     plan     je Fassung die Reihenfolge der Kampagne
     zusatz   je Fassung die Zusatzeinsätze: freiwillig, nicht Teil der Reihenfolge, zählen aber als geschaffte Missionen
     endlos   Vorrat des Endlosmodus. Der Platz darin ist sein Maß der Gefahr; unabhängig von der Kampagne und nie umstellen (offene Läufe rechnen damit).
   Spielstände rechnet js/model/kampagne.js beim Laden und Import von jeder Fassung in jede um, allein aus diesen Listen.
   Ändern: Solange Fassung 2 nicht aktiv ist, darf ihre Reihenfolge beliebig umgestellt werden. War eine Fassung schon veröffentlicht, bleibt
   ihre Liste stehen und eine neue Fassung mit der nächsten Nummer kommt dazu. Kennungen werden nie umbenannt. */
(function () {
  'use strict';
  const SP = window.SP;
  const ALT = ['truemmer', 'nebel', 'zitadelle', 'guertel', 'traeger', 'schlund', 'spiegelmeer', 'zwielicht', 'treibjagd', 'herzwerk'];
  SP.KAMPAGNE = {
    aktiv: 1,
    plan: {
      1: ALT,
      2: ['truemmer', 'nebel', 'schleich', 'zitadelle', 'ez-morgenstern', 'guertel', 'kernschmelze', 'schlund', 'spiegelbild', 'echo', 'herzwerk']
    },
    zusatz: { 1: [], 2: ['traeger', 'spiegelmeer', 'zwielicht', 'treibjagd'] },
    endlos: ALT.slice()
  };
  const v = +new URLSearchParams(window.location.search).get('kampagne');
  if (SP.KAMPAGNE.plan[v] && v !== SP.KAMPAGNE.aktiv) { SP.KAMPAGNE.aktiv = v; SP.saveReadonly = true; }
})();
