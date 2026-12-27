/* Achievements, Medaillen und Lackierungen: nur Daten. Regeln: js/model/achievements.js, Mitschrift im Flug: js/game/achievements.js, Seite und
   Einblendung: js/ui/achievements.js, Abzeichen: js/gfx/abzeichen.js. Texte englisch.
     id     feste Kennung, wird nie geändert oder neu vergeben (Spielstand, später Play Store)
     g      Gruppe (SP.ERFOLG_GRUPPEN) · n Name · d Beschreibung ({boss} = Name des Bosses der Mission m, {ab} = ab dieser Nummer haben alle Missionen die verlangte Stufe) · z Zeichen im Abzeichen
     lack   Lackierung (SP.LACKE) · titel Titel für die eigene Seite (SP.TITEL), beides ohne Wirkung im Spiel. Kein Geld als Belohnung (Vorgabe des Auftraggebers);
            cr Credits gibt es nur als Scherz bei s_hoard
     m      Kennung einer Mission: Solange SP.missionen() sie nicht kennt, gibt es das Achievement nicht (Konzepte: heute Proben)
   Bedingung, genau eine von dreien:
     stand  Wert aus dem Spielstand (WERT in js/model/achievements.js), erreicht ab ziel (Zahl oder 'alle'). Zählt auch rückwirkend.
     flug   'etappe' geschafft | 'mission' gewonnen | 'verloren', dazu wo: [[Wert, Vergleich, Zahl] …] (Werte: sammeln in js/game/achievements.js)
     live   Wert im laufenden Flug, erreicht ab ziel: salve Gegner mit einem Schuss · schnell Gegner in 2 s · nah Geschosse in Folge knapp vorbei ·
            ruhe s ohne Treffer mit Gegnern · friede s ohne zu schießen mit Gegnern, ohne Treffer · starr s reglos mit Gegnern, ohne Treffer
   Kein Schinden, nichts dauerhaft Verpassbares, keine Rezepttipps, keine Bedingung mit einer bestimmten Fusion. */
(function () {
  'use strict';
  const SP = window.SP;
  SP.ERFOLG_GRUPPEN = [
    { id: 'campaign', n: 'Campaign', c: '#4dd8ff' }, { id: 'skill', n: 'Skill', c: '#7dffb0' }, { id: 'discovery', n: 'Discovery', c: '#ffe066' }, { id: 'endless', n: 'Endless', c: '#86a8ff' },
    { id: 'concepts', n: 'Special Ops', c: '#58d6ea' }, { id: 'crazy', n: 'Crazy', c: '#ffb03d' }, { id: 'secret', n: 'Secret', c: '#c9b8ff' }
  ];
  SP.ERFOLGE = [
    /* Kampagne */
    { id: 'first_stage', g: 'campaign', n: 'Baby Steps', d: 'Clear your very first stage.', z: 'rakete', stand: 'etappe', ziel: 1 },
    { id: 'm_truemmer', g: 'campaign', n: 'Stone Cold', d: 'Defeat {boss}.', z: '1', m: 'truemmer', stand: 'mission', ziel: 1 },
    { id: 'm_nebel', g: 'campaign', n: 'Head Count: Zero', d: 'Defeat {boss}.', z: '2', m: 'nebel', stand: 'mission', ziel: 1 },
    { id: 'm_zitadelle', g: 'campaign', n: 'Catch of the Day', d: 'Defeat {boss}.', z: '3', m: 'zitadelle', stand: 'mission', ziel: 1 },
    { id: 'm_guertel', g: 'campaign', n: 'Bug Fixed', d: 'Defeat {boss}.', z: '4', m: 'guertel', stand: 'mission', ziel: 1 },
    { id: 'm_traeger', g: 'campaign', n: 'Eviction Notice', d: 'Defeat {boss}.', z: '5', m: 'traeger', stand: 'mission', ziel: 1 },
    { id: 'm_schlund', g: 'campaign', n: 'Hole in One', d: 'Defeat {boss}.', z: '6', m: 'schlund', stand: 'mission', ziel: 1 },
    { id: 'm_spiegelmeer', g: 'campaign', n: 'Seven Years of Bad Luck', d: 'Defeat {boss}. Mind the shards.', z: '7', m: 'spiegelmeer', stand: 'mission', ziel: 1 },
    { id: 'm_zwielicht', g: 'campaign', n: 'Two-Faced', d: 'Defeat {boss}. Both of them.', z: '8', m: 'zwielicht', stand: 'mission', ziel: 1 },
    { id: 'm_treibjagd', g: 'campaign', n: 'Bad Dog!', d: 'Defeat {boss}.', z: '9', m: 'treibjagd', stand: 'mission', ziel: 1 },
    { id: 'm_herzwerk', g: 'campaign', n: 'Time\u2019s Up', d: 'Defeat {boss}.', z: '10', m: 'herzwerk', stand: 'mission', ziel: 1 },
    { id: 'm_echo', g: 'campaign', n: 'Famous Last Words', d: 'Defeat {boss} inside Echo and finish the campaign.', z: '11', m: 'echo', stand: 'mission', ziel: 1, lack: 'gold' },
    { id: 'gold_1', g: 'campaign', n: 'Golden Touch', d: 'Earn a gold medal.', z: 'medaille', stand: 'gold', ziel: 1 },
    { id: 'gold_5', g: 'campaign', n: 'Gold Rush', d: 'Earn 5 gold medals.', z: 'medaille', stand: 'gold', ziel: 5, lack: 'pearl' },
    { id: 'gold_all', g: 'campaign', n: 'Midas', d: 'Earn a gold medal in every campaign mission.', z: 'krone', stand: 'gold', ziel: 'alle', lack: 'champion' },
    /* Können */
    { id: 'clean_stage', g: 'skill', n: 'Not a Scratch', d: 'Clear a stage without being hit.', z: 'schild', flug: 'etappe', wo: [['treffer', '<=', 0], ['t', '>=', 30]] },
    { id: 'clean_boss', g: 'skill', n: 'Untouchable', d: 'Defeat a boss without being hit during the fight.', z: 'schild', flug: 'mission', wo: [['bossTreffer', '<=', 0]], lack: 'ice' },
    { id: 'clean_late', g: 'skill', n: 'What Laser?', d: 'Do it again against a boss from mission {ab} or later.', z: 'schild', flug: 'mission', wo: [['bossTreffer', '<=', 0], ['stufe', '>=', 6]], titel: 'ghost' },
    { id: 'start_weapon', g: 'skill', n: 'Old Faithful', d: 'Win a mission using nothing but the weapon types you started with.', z: 'stern', flug: 'mission', wo: [['nurStart', '>=', 1]] },
    { id: 'one_weapon', g: 'skill', n: 'One Is Plenty', d: 'Win mission {ab} or later with a single weapon on board.', z: 'ziel', flug: 'mission', wo: [['eine', '>=', 1], ['stufe', '>=', 4]] },
    { id: 'small_ship', g: 'skill', n: 'Against the Odds', d: 'Win mission {ab} or later in the ship you started with.', z: 'schiff', flug: 'mission', wo: [['startschiff', '>=', 1], ['stufe', '>=', 7]], lack: 'cobalt' },
    { id: 'volley_5', g: 'skill', n: 'Bowling Night', d: 'Destroy 5 enemies with a single shot.', z: 'kegel', live: 'salve', ziel: 5 },
    { id: 'volley_10', g: 'skill', n: 'Strike!', d: 'Destroy 10 enemies with a single shot.', z: 'kegel', live: 'salve', ziel: 10, lack: 'lime' },
    { id: 'near_10', g: 'skill', n: 'Personal Space', d: 'Dodge 10 shots by a hair without being hit in between.', z: 'auge', live: 'nah', ziel: 10 },
    { id: 'near_25', g: 'skill', n: 'Paint Inspector', d: 'Dodge 25 shots by a hair without being hit in between.', z: 'auge', live: 'nah', ziel: 25, titel: 'shave' },
    { id: 'calm_60', g: 'skill', n: 'Zen Garden', d: 'Go 60 seconds under attack without being hit.', z: 'uhr', live: 'ruhe', ziel: 60 },
    { id: 'no_escape', g: 'skill', n: 'No Witnesses', d: 'Clear a stage without letting a single enemy escape.', z: 'ziel', flug: 'etappe', wo: [['entkommen', '<=', 0], ['kills', '>=', 15]] },
    { id: 'no_skill', g: 'skill', n: 'Look, No Hands', d: 'Defeat a boss without using your ship\u2019s ability in that flight. Bring a ship that has one.', z: 'hand', flug: 'mission', wo: [['hatSkill', '>=', 1], ['bossTreffer', '>=', 0], ['skill', '<=', 0]] },
    { id: 'cool_head', g: 'skill', n: 'Cool Head', d: 'Win mission {ab} or later without overheating once.', z: 'eis', flug: 'mission', wo: [['heiss', '<=', 0], ['stufe', '>=', 3]] },
    /* Entdecken */
    { id: 'craft_1', g: 'discovery', n: 'Mad Scientist', d: 'Get your first combined weapon.', z: 'kolben', stand: 'waffen', ziel: 1 },
    { id: 'craft_10', g: 'discovery', n: 'Tinkerer', d: 'Collect 10 different combined weapons.', z: 'kolben', stand: 'waffen', ziel: 10 },
    { id: 'craft_50', g: 'discovery', n: 'Gunsmith', d: 'Collect 50 different combined weapons.', z: 'kolben', stand: 'waffen', ziel: 50, lack: 'reef' },
    { id: 'craft_200', g: 'discovery', n: 'Library of Boom', d: 'Collect 200 different combined weapons.', z: 'buch', stand: 'waffen', ziel: 200, titel: 'prof' },
    { id: 'base_all', g: 'discovery', n: 'Back to Basics', d: 'Own every basic weapon at least once.', z: 'bausteine', stand: 'basis', ziel: 'alle' },
    { id: 'parts_5', g: 'discovery', n: 'Everything but the Kitchen Sink', d: 'Get a weapon made of five basic weapons.', z: 'bausteine', stand: 'teile', ziel: 5 },
    { id: 'level_5', g: 'discovery', n: 'Half Way There', d: 'Own a level 5 weapon.', z: 'pfeil', stand: 'stufe', ziel: 5 },
    { id: 'level_10', g: 'discovery', n: 'It Goes to Ten', d: 'Own a level 10 weapon.', z: 'pfeil', stand: 'stufe', ziel: 10 },
    { id: 'loot_1', g: 'discovery', n: 'Spoils of War', d: 'Take a weapon from a boss. They won\u2019t need it.', z: 'pokal', stand: 'beute', ziel: 1 },
    { id: 'loot_all', g: 'discovery', n: 'Trophy Cabinet', d: 'Collect the weapon of every boss.', z: 'pokal', stand: 'beute', ziel: 'alle', lack: 'night' },
    { id: 'ship_2', g: 'discovery', n: 'New Wheels', d: 'Own 2 ships.', z: 'schiff', stand: 'schiffe', ziel: 2 },
    { id: 'ship_5', g: 'discovery', n: 'Parking Trouble', d: 'Own 5 ships.', z: 'schiff', stand: 'schiffe', ziel: 5, titel: 'admiral' },
    { id: 'pilots_4', g: 'discovery', n: 'Test Pilot', d: 'Win missions with 4 different ships.', z: 'schiff', stand: 'siegschiffe', ziel: 4, lack: 'mint' },
    { id: 'wing_full', g: 'discovery', n: 'Squad Goals', d: 'Have a full set of wingmen.', z: 'staffel', stand: 'staffel', ziel: 'alle' },
    /* Endlos */
    { id: 'end_ship_1', g: 'endless', n: 'Just One More', d: 'Clear a stage of an endless run with your own ship.', z: 'unendlich', stand: 'endlosSchiff', ziel: 1 },
    { id: 'end_ship_5', g: 'endless', n: 'Okay, One More', d: 'Clear 5 stages of an endless run with your own ship.', z: 'unendlich', stand: 'endlosSchiff', ziel: 5 },
    { id: 'end_ship_15', g: 'endless', n: 'What Day Is It?', d: 'Clear 15 stages of an endless run with your own ship.', z: 'unendlich', stand: 'endlosSchiff', ziel: 15 },
    { id: 'end_zero_5', g: 'endless', n: 'Rags', d: 'Clear 5 stages of a run from scratch.', z: 'null', stand: 'endlosNeu', ziel: 5 },
    { id: 'end_zero_10', g: 'endless', n: 'Rags to Rockets', d: 'Clear 10 stages of a run from scratch.', z: 'null', stand: 'endlosNeu', ziel: 10 },
    { id: 'end_zero_20', g: 'endless', n: 'Self-Made', d: 'Clear 20 stages of a run from scratch.', z: 'null', stand: 'endlosNeu', ziel: 20 },
    { id: 'end_pure_10', g: 'endless', n: 'Not Even Once', d: 'Clear the first 10 stages of an endless run without being destroyed.', z: 'schild', stand: 'endlosRein', ziel: 10 },
    { id: 'end_again_3', g: 'endless', n: 'Fourth Time\u2019s the Charm', d: 'Clear an endless stage that destroyed you 3 times before.', z: 'faust', stand: 'endlosTrotz', ziel: 3 },
    { id: 'end_far_30', g: 'endless', n: 'Fireworks Permit', d: 'Clear 30 stages of an endless run, with any ship.', z: 'stern', stand: 'endlosWeit', ziel: 30 },
    /* Verrücktes */
    { id: 'hot_win', g: 'crazy', n: 'Too Hot to Handle', d: 'Win a mission while your weapons are overheated.', z: 'flamme', flug: 'mission', wo: [['endeHeiss', '>=', 1]] },
    { id: 'thread', g: 'crazy', n: 'Hanging by a Thread', d: 'Win a boss fight after dropping below 5% health in it.', z: 'herz', flug: 'mission', wo: [['bossTief', '<', 5]] },
    { id: 'so_close', g: 'crazy', n: 'So Close!', d: 'Lose to a boss that has 5% health or less left. It counts for something. This, for example.', z: 'herz', flug: 'verloren', wo: [['bossRest', '<=', 5], ['bossRest', '>', 0]] },
    { id: 'popcorn', g: 'crazy', n: 'Popcorn', d: 'Destroy 12 enemies within 2 seconds.', z: 'knall', live: 'schnell', ziel: 12 },
    { id: 'fumes', g: 'crazy', n: 'Running on Fumes', d: 'Clear a stage in which you ran completely out of energy.', z: 'blitz', flug: 'etappe', wo: [['leer', '>', 0]] },
    { id: 'sauna', g: 'crazy', n: 'Sauna Regular', d: 'Overheat 5 times in one stage and still clear it.', z: 'flamme', flug: 'etappe', wo: [['heiss', '>=', 5]] },
    { id: 'comeback', g: 'crazy', n: 'Stubborn', d: 'Win a mission after losing it at least 3 times.', z: 'faust', flug: 'mission', wo: [['niederlagen', '>=', 3]], titel: 'stubborn' },
    /* Konzepte: vorbereitet, gibt es erst mit ihrer Mission in der Kampagne */
    { id: 'c_sleep', g: 'concepts', n: 'Shhh', d: 'Pass the giants without waking a single one.', z: 'mond', m: 'schleich', flug: 'mission', wo: [['m', '=', 'schleich'], ['geweckt', '<=', 0]] },
    { id: 'c_loan', g: 'concepts', n: 'Borrowed Wings', d: 'Defeat {boss} in a ship that is not yours. Try to bring it back.', z: 'schiff', m: 'ez-morgenstern', stand: 'mission', ziel: 1 },
    { id: 'c_core', g: 'concepts', n: 'Room Temperature', d: 'Win Meltdown without a single heat wave.', z: 'eis', m: 'kernschmelze', flug: 'mission', wo: [['m', '=', 'kernschmelze'], ['hitzewellen', '<=', 0]] },
    { id: 'c_mirror', g: 'concepts', n: 'Self-Care', d: 'Beat your mirror image with only one weapon on board.', z: 'spiegel', m: 'spiegelbild', flug: 'mission', wo: [['m', '=', 'spiegelbild'], ['eine', '>=', 1]] },
    { id: 'c_echo', g: 'concepts', n: 'I Heard You the First Time', d: 'Win Echo without repeating a loop.', z: 'echo', m: 'echo', flug: 'mission', wo: [['m', '=', 'echo'], ['wiederholt', '<=', 0]] },
    /* Geheim: Bis dahin stehen auf der Seite nur Fragezeichen */
    { id: 's_peace', g: 'secret', n: 'Peace Talks', d: 'Hold your fire for 15 seconds in front of the enemy and stay unhurt.', z: 'taube', live: 'friede', ziel: 15 },
    { id: 's_statue', g: 'secret', n: 'Lawn Ornament', d: 'Do not move for 12 seconds under attack and stay unhurt.', z: 'uhr', live: 'starr', ziel: 12 },
    { id: 's_oops', g: 'secret', n: 'Speedrun, Wrong Way', d: 'Get destroyed within 30 seconds of takeoff.', z: 'knall', flug: 'verloren', wo: [['t', '<=', 30]] },
    { id: 's_naked', g: 'secret', n: 'Forgot Something?', d: 'Clear a stage with every weapon slot empty.', z: 'leer', flug: 'etappe', wo: [['ohneWaffen', '>=', 1]] },
    { id: 's_hoard', g: 'secret', n: 'Dragon\u2019s Hoard', d: 'Sit on 1,000,000 credits at once.', z: 'muenze', stand: 'credits', ziel: 1000000, cr: 1 }
  ];

  /* Medaillen je Mission: Bronze = Sieg, Silber und Gold = höchstens so viele Treffer je Minute im ganzen Durchgang, Gold dazu ohne Zerstörung.
     Eine Zahl je Stufe der Mission (1 bis 10, js/data/stufen.js). Richtwert: Der Auftraggeber lag in Mission 7 bis 9 bei 4,5. */
  SP.MEDAILLEN = {
    silber: [8, 8, 7, 6, 6, 6, 5, 5, 5, 5],
    gold: [3.5, 3.5, 3.5, 3, 3, 3, 2.5, 2.5, 2.5, 2.5],
    name: ['', 'Bronze', 'Silver', 'Gold'], farbe: ['', '#d9925b', '#d5e2f5', '#ffd24d']
  };

  /* Lackierungen für alle Schiffe: c Rumpf und Linien, g Flammen und Leuchtflächen. Kein Rot, kein Magenta: Das sind die Farben der Gefahr. */
  SP.LACKE = {
    gold: { n: 'Gold Leaf', c: '#ffd24d', g: '#fff3c0' }, ice: { n: 'Black Ice', c: '#d8f2ff', g: '#6fd0ff' }, mint: { n: 'Mint Condition', c: '#5dffc8', g: '#d8fff0' },
    cobalt: { n: 'Cobalt', c: '#5a8cff', g: '#9fe6ff' }, lime: { n: 'High Voltage', c: '#c4ff4a', g: '#f0ffc0' }, reef: { n: 'Reef', c: '#2fe0c0', g: '#ffe066' },
    pearl: { n: 'Pearl', c: '#f4f1ff', g: '#b8c4ff' }, night: { n: 'Night Shift', c: '#7f93d8', g: '#4dd8ff' }, champion: { n: 'Champion', c: '#ffffff', g: '#ffc21f' }
  };

  /* Titel, wählbar oben auf der Achievements-Seite */
  SP.TITEL = { shave: 'Close Shave', admiral: 'Fleet Admiral', stubborn: 'Never Give Up', prof: 'Professor Boom', ghost: 'Ghost' };
})();
