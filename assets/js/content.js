/* =========================================================
   BIBLIA TAKATIFU — Maudhui ya kiroho (Mada, Mstari wa Leo, Sala)
   Marejeo tu — maandiko yenyewe huletwa moja kwa moja kutoka kwenye API
   Imeundwa na SKY TANZANIA TECHNOLOGY
   ========================================================= */
(function (global) {
  'use strict';

  const TOPICS = [
    { id: 'faraja',   name: 'Faraja',            icon: '🕊️', desc: 'Mungu ni kimbilio wakati wa huzuni', refs: ['Zab 23:1-4', 'Mt 11:28-30', 'Isa 41:10', 'Yoh 14:27', '2Kor 1:3-4', 'Zab 34:18'] },
    { id: 'imani',    name: 'Imani',             icon: '✝️', desc: 'Kumwamini Mungu bila kuona', refs: ['Ebr 11:1', 'Ebr 11:6', 'Rum 10:17', 'Mk 11:24', 'Yak 1:6', 'Mk 9:23'] },
    { id: 'upendo',   name: 'Upendo',            icon: '❤️', desc: 'Upendo wa Mungu usio na mwisho', refs: ['1Kor 13:4-7', 'Yoh 3:16', '1Yoh 4:8', 'Rum 8:38-39', 'Yoh 15:13', '1Yoh 4:19'] },
    { id: 'amani',    name: 'Amani',             icon: '🌿', desc: 'Amani ipitayo akili zote', refs: ['Yoh 14:27', 'Flp 4:6-7', 'Isa 26:3', 'Rum 5:1', 'Kol 3:15', 'Zab 4:8'] },
    { id: 'msamaha',  name: 'Msamaha',           icon: '🤍', desc: 'Neema ya kusamehewa na kusamehe', refs: ['1Yoh 1:9', 'Efe 4:32', 'Mt 6:14-15', 'Kol 3:13', 'Zab 103:12', 'Isa 1:18'] },
    { id: 'nguvu',    name: 'Nguvu',             icon: '🦅', desc: 'Nguvu mpya kwa wanaomngoja Bwana', refs: ['Flp 4:13', 'Isa 40:31', '2Kor 12:9', 'Zab 46:1', 'Neh 8:10', 'Efe 6:10'] },
    { id: 'hekima',   name: 'Hekima',            icon: '📜', desc: 'Kumcha Bwana ni chanzo cha hekima', refs: ['Yak 1:5', 'Mit 3:5-6', 'Mit 9:10', 'Zab 119:105', 'Kol 3:16', 'Mit 4:7'] },
    { id: 'wokovu',   name: 'Wokovu',            icon: '👑', desc: 'Uzima wa milele katika Kristo Yesu', refs: ['Rum 10:9-10', 'Efe 2:8-9', 'Yoh 14:6', 'Mdo 4:12', 'Rum 6:23', 'Tit 3:5'] },
    { id: 'maombi',   name: 'Maombi',            icon: '🙏', desc: 'Kuzungumza na Baba wa mbinguni', refs: ['Mt 6:9-13', 'Flp 4:6', '1The 5:17', 'Yer 33:3', 'Mt 7:7-8', 'Yak 5:16'] },
    { id: 'shukrani', name: 'Shukrani',          icon: '🌅', desc: 'Shukuruni kwa kila jambo', refs: ['1The 5:18', 'Zab 100:4', 'Zab 107:1', 'Kol 3:17', 'Zab 136:1', 'Efe 5:20'] },
    { id: 'hofu',     name: 'Hofu na Wasiwasi',  icon: '⛵', desc: 'Usiogope, kwa maana Mimi ni pamoja nawe', refs: ['Isa 41:13', 'Zab 56:3', '2Tim 1:7', '1Pet 5:7', 'Mt 6:34', 'Yos 1:9'] },
    { id: 'tumaini',  name: 'Tumaini',           icon: '🌟', desc: 'Mawazo ya amani, si ya mabaya', refs: ['Yer 29:11', 'Rum 15:13', 'Zab 42:11', 'Rum 8:28', 'Omb 3:22-23', 'Ebr 10:23'] },
    { id: 'familia',  name: 'Familia na Ndoa',   icon: '🏡', desc: 'Nyumba iliyojengwa juu ya Bwana', refs: ['Yos 24:15', 'Efe 5:25', 'Mit 22:6', 'Kol 3:20', 'Zab 127:1', 'Mwa 2:24'] },
    { id: 'uponyaji', name: 'Uponyaji',          icon: '✨', desc: 'Kwa kupigwa kwake sisi tumepona', refs: ['Isa 53:5', 'Yer 17:14', 'Zab 103:2-3', 'Yak 5:15', 'Kut 15:26', '3Yoh 1:2'] }
  ];

  // Mstari wa Leo — huzunguka kila siku
  const DAILY = [
    'Yoh 3:16', 'Zab 23:1', 'Flp 4:13', 'Yer 29:11', 'Rum 8:28', 'Isa 40:31', 'Mit 3:5-6', 'Mt 11:28',
    'Yos 1:9', 'Zab 46:1', 'Rum 12:2', 'Gal 2:20', 'Efe 2:8', 'Ebr 11:1', 'Zab 119:105', '1Kor 13:4',
    'Isa 41:10', 'Mt 6:33', '2Tim 1:7', 'Zab 27:1', 'Yoh 14:6', '1Pet 5:7', 'Flp 4:6-7', 'Zab 37:4',
    'Rum 15:13', 'Omb 3:22-23', 'Mt 5:14', 'Yoh 8:12', 'Zab 91:1-2', 'Kol 3:23', 'Yak 1:5', 'Mik 6:8',
    'Zab 121:1-2', 'Isa 26:3', 'Yoh 16:33', '2Kor 5:17', 'Rum 5:8', 'Zab 34:8', 'Mt 28:20', 'Ufu 21:4',
    'Neh 8:10', 'Zab 139:14', 'Gal 5:22-23', 'Ebr 13:5', '1Yoh 4:18', 'Mk 10:27', 'Zab 118:24', 'Isa 43:2',
    'Efe 3:20', 'Kut 14:14', 'Kum 31:6', 'Zab 16:11', 'Yoh 15:5', 'Rum 10:9', 'Mt 7:7', '2Kor 12:9'
  ];

  // Mafundisho mafupi ya kiroho (maneno yetu wenyewe — si nukuu ya tafsiri)
  const BLESSINGS = [
    'Bwana akubariki na kukulinda leo.',
    'Neno la Mungu ni taa ya miguu yako.',
    'Tulia, umjue Mungu katika ukimya wa moyo.',
    'Kila asubuhi rehema zake ni mpya.',
    'Mpe Mungu shukrani kwa pumzi ya leo.',
    'Soma, tafakari, omba, ishi Neno.',
    'Upendo wa Kristo ukuongoze siku hii.'
  ];

  global.CONTENT = { TOPICS, DAILY, BLESSINGS };
})(window);
