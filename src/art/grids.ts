import type { Grid } from './render';

/*
 * Elle çizilmiş pixel sprite'lar. Karakterler src/art/palette.ts içinde.
 * '.' saydam. Her satır aynı genişlikte olmalı (testler denetler).
 */

export const SPRITES: Record<string, Grid> = {
  // Fener taşıyıcısı: kapüşonlu pelerin, sağ elinde fener (sağa bakar).
  player: [
    '...kkkk....',
    '..kSSSSk...',
    '.kSssssSk..',
    '.kskbbksk..',
    '.ksbkbbsk..',
    '.kssbbssk..',
    'kSssssssk..',
    'kSsssssskk.',
    'kSssssssBkk',
    'kSsssssk.kEk',
    'kSssssskkEYEk',
    '.kssssssk.kEk',
    '.kssssssk..k',
    '.kssksssk...',
    '..kk.kkk....',
  ].map(r => r.padEnd(13, '.')),
  // Kıvılcım (XP): küçük kor taneciği.
  spark: [
    '.E.',
    'EYE',
    '.E.',
  ],
  // Sis ruhunun mermisi.
  bolt: [
    '.cc.',
    'cCCc',
    'cCCc',
    '.cc.',
  ],
  // Dönen alev.
  flame: [
    '..E..',
    '.EE..',
    '.EYE.',
    'EYYEe',
    'eEYEe',
    '.eEe.',
    '..r..',
  ],
  // Yanan düşmanın üstündeki küçük alev.
  burnMark: [
    '.E.',
    'EYE',
    'eEe',
    '.r.',
  ],
  // Işık mızrağı (sağa doğru).
  spear: [
    '.........bk.',
    'BBBBBBBBbbbE',
    '.........bk.',
  ],
};

export const ENEMY_SPRITES: Record<string, Grid> = {
  // Sis böceği: küçük, kalabalık, soluk gözlü.
  mistBug: [
    '..kkkk..',
    '.kffffk.',
    'kfGfGffk',
    'kffffffk',
    'kfFffFfk',
    '.kkfkfk.',
    '.k.k.k..',
  ],
  // Gölge kurdu: alçak, uzun, kor gözlü.
  shadowWolf: [
    '..........kk..',
    'k........kWk..',
    'kWk.....kWWWk.',
    '.kWkkkkkkWWeWk',
    '.kWWWWWWWWWWWk',
    '.kwWWWWWWWWkk.',
    '.kwWkkkwWWk...',
    '.kWk..kWk.....',
    '.kk...kk......',
  ],
  // Sis devi: kambur, iri, ağır.
  mistGiant: [
    '....kkkkk.....',
    '...kfffffk....',
    '..kfGfffGfk...',
    '..kfffffffk...',
    '.kkfffkfffkk..',
    'kfffkfffffffk.',
    'kffkfffffffkfk',
    'kfk.kfffffk.kk',
    'kfk.kfffffk...',
    'kk..kfffffk...',
    '....kfffffk...',
    '...kffk.kffk..',
    '...kfk...kfk..',
    '..kkk...kkkk..',
  ],
  // Sis ruhu: süzülen soğuk alev.
  mistSpirit: [
    '...kk....',
    '..kcck...',
    '.kcCCck..',
    'kcCkCkck.',
    'kcCCCCck.',
    '.kcCCck..',
    '.kccccck.',
    '..kc.kcck',
    '..k...kc.',
    '.......k.',
  ],
};

/** 8×8 simgeler (yetenekler, sekmeler). */
export const ICONS: Record<string, Grid> = {
  lightRing: ['..eeee..', '.e....e.', 'e..EE..e', 'e.EYYE.e', 'e.EYYE.e', 'e..EE..e', '.e....e.', '..eeee..'],
  sparkRain: ['E.......', '.e...E..', '....e...', '.E......', '..e..E..', '......e.', 'E..E....', '.e..e..E'],
  chainLightning: ['....cC..', '...cC...', '..cCCc..', '....Cc..', '...Cc...', '..cC....', '.cC.....', '.C......'],
  orbitFlames: ['...E....', '..eE....', '.......E', 'E..bb..e', 'e..bb...', '.......e', '....Ee..', '....E...'],
  lightSpear: ['.......E', '......EY', '.....bE.', '....bb..', '...bb...', '..BB....', '.BB.....', 'B.......'],
  flare: ['E..E..E.', '.E.E.E..', '..EEE...', 'EEEYEEE.', '..EEE...', '.E.E.E..', 'E..E..E.', '........'],
  wideLight: ['e......e', '.e....e.', '..eEEe..', '..EYYE..', '..EYYE..', '..eEEe..', '.e....e.', 'e......e'],
  intenseFlame: ['...E....', '...EE...', '..EEe...', '..EYEe..', '.eEYYEe.', '.eEYYEe.', '.reEEer.', '..rrrr..'],
  lightStep: ['........', '....bb..', '...bbb..', '..bbbB..', '.bbbbB..', 'bbbbbB..', '........', 'MM.MM.MM'],
  attraction: ['.rr..rr.', '.RR..RR.', '.rr..rr.', '.rr..rr.', '.rr..rr.', '.rrrrrr.', '..rrrr..', '........'],
  wick: ['...E....', '..EYE...', '..EYE...', '...k....', '..bbb...', '..bbB...', '..bbB...', '.BBBBB..'],
  amber: ['...ee...', '..eEEe..', '.eEYEEe.', '.eEEEEe.', '.eEEEre.', '..eEre..', '...ee...', '........'],
  lantern: ['...kk...', '..k..k..', '.kSSSSk.', '.kSEESk.', '.kEYYEk.', '.kSEESk.', '.kSSSSk.', '..kkkk..'],
  tree: ['...mm...', '..mmmm..', '.mmMmmm.', '..mmmm..', '.mmmmMm.', 'mmMmmmmm', '...BB...', '..BBBB..'],
  scroll: ['.bbbbbb.', 'BbbbbbbB', '.bBBBBb.', '.bbbbbb.', '.bBBBbb.', '.bbbbbb.', 'BbbbbbbB', '.bbbbbb.'],
  cog: ['..b..b..', '.bbbbbb.', 'bbbBBbbb', '.bB..Bb.', '.bB..Bb.', 'bbbBBbbb', '.bbbbbb.', '..b..b..'],
  kor: ['...e....', '..eEe...', '.eEYEe..', 'eEYYYEe.', '.eEYEe..', '..eEe...', '...e....', '........'],
  hazne: ['..kkkk..', '.kBbbBk.', '.kbbbbk.', '.kbEEbk.', '.kbEEbk.', '.kbbbbk.', '.kBBBBk.', '..kkkk..'],
  cam: ['..kkkk..', '.kGGFFk.', 'kGG..FFk', 'kG....Fk', 'kF....Fk', 'kFF..FFk', '.kFFFFk.', '..kkkk..'],
  fitil: ['...E....', '..EYE...', '...E....', '...k....', '...k....', '..kBk...', '..kBk...', '..kkk...'],
  thunderSpear: ['.....cCE', '....cCE.', '...bCc..', '..bb.C..', '.bb..cC.', 'bb....C.', 'B.....cC', '.......C'],
  meteor: ['.......E', '......EY', '.....EE.', '..rEEE..', '.rEYYEr.', '.rEYYEr.', '..rEEr..', '...rr...'],
  flameHalo: ['..eEEe..', '.E....E.', 'E.EYYE.E', 'e.Y..Y.e', 'e.Y..Y.e', 'E.EYYE.E', '.E....E.', '..eEEe..'],
  sunCircle: ['.EEEEEE.', 'E.eeee.E', 'E.eYYe.E', 'EeYYYYeE', 'EeYYYYeE', 'E.eYYe.E', 'E.eeee.E', '.EEEEEE.'],
  emberStorm: ['E.E..E.E', '.E.EE.E.', 'E.eEEe.E', '.EEYYEE.', '.EEYYEE.', 'E.eEEe.E', '.E.EE.E.', 'E.E..E.E'],
  stormPath: ['C...C...', '.CC..CC.', '..CCcCC.', '.cC..Cc.', 'CC..cC..', '.CcCC..C', '..C..CC.', '.C.....C'],
  eternalHearth: ['.E....E.', 'EYE..EYE', '.E.bb.E.', '...bb...', '.E.bb.E.', 'EYEbbEYE', '.E....E.', '.RRRRRR.'],
  prismSpear: ['......CE', '.....bE.', '....bbC.', '...bb...', '.CbbE...', 'C.b..E..', '.b....E.', 'b.......'],
  supernova: ['Y..E..Y.', '.E.E.E..', '..EYE...', 'EEYYYEE.', '..EYE...', '.E.E.E..', 'Y..E..Y.', '........'],
  narrowWick: ['...E....', '...Y....', '...E....', '..kSk...', '..kEk...', '..kSk...', '..kSk...', '..kkk...'],
  emberOath: ['..rr.rr.', '.rEEreEr', '.rEYEEEr', '.rEEEEEr', '..rEEEr.', '...rEr..', '....r...', '........'],
  burningHand: ['.b.b.b..', '.b.b.b.b', '.bbbbbbb', '.bbbbbbb', 'EbbbbbbB', '.EbbbbB.', 'E.EbbB..', '.E......'],
  mistCompass: ['..kkkk..', '.kFFFFk.', 'kFF.EFFk', 'kF.E.FFk', 'kFF.F.Fk', 'kFFF..Fk', '.kFFFFk.', '..kkkk..'],
  heavyLantern: ['..kkkk..', '.kSSSSk.', 'kSSEESSk', 'kSEYYESk', 'kSEYYESk', 'kSSEESSk', 'kSSSSSSk', 'kkkkkkkk'],
  glassShield: ['.kkkkkk.', 'kGGGFFFk', 'kGG..FFk', 'kGG..FFk', '.kG..Fk.', '.kGFFFk.', '..kFFk..', '...kk...'],
  coldLight: ['...c....', '..cCc...', '.cCGCc..', 'cCGGGCc.', '.cCGCc..', '..cCc...', '...c....', '........'],
  fireBond: ['E.....E.', 'EE...EE.', '.Er.rE..', '..rEr...', '.Er.rE..', 'EE...EE.', 'E.....E.', '........'],
  stormCore: ['..kkkk..', '.kCCCCk.', 'kCC.CCCk', 'kC.CC.Ck', 'kCCC.CCk', 'kCC.CCCk', '.kCCCCk.', '..kkkk..'],
  ashVeil: ['.ffffff.', 'fFfFfFff', 'ffffffff', '.fBfBfB.', '..f.f.f.', '.B.B.B..', '........', '.R..R..R'],
  loneLight: ['........', '...EE...', '..EYYE..', '..EYYE..', '...EE...', '........', '.B....B.', 'BB....BB'],
  amberHeart: ['.ee..ee.', 'eEEeeEEe', 'eEYEEEEe', 'eEEEEEEe', '.eEEEEe.', '..eEEe..', '...ee...', '........'],
  lastBreath: ['...bb...', '..bBBb..', '..bkkb..', '..bbbb..', '...bb...', '.E.bb.E.', '..EbbE..', '...EE...'],
  spiritHunter: ['.c....c.', 'cCc..cCc', '.c....c.', '...bb...', '..bbbb..', '.bb..bb.', 'bb....bb', '........'],
  sparkCycle: ['..EEEE..', '.E....E.', 'E..Y...E', 'E.YEY..E', 'E..Y...E', '.E....E.', '..EE.EE.', '....E...'],
  deepWick: ['bb.bb...', 'bB.bB...', 'bb.bb...', '........', 'bb.bb...', 'bB.bB...', 'bb.bb...', '........'],
  bloodEmber: ['...r....', '..rRr...', '..rER...', '.rREErr.', '.rEYYEr.', '.rREERr.', '..rRRr..', '...rr...'],
  closingMist: ['fffffff.', 'f.....f.', 'f.fff.f.', 'f.f.f.f.', 'f.f.f.f.', 'f.fff.f.', 'f.....f.', 'fffffff.'],
  heavyStep: ['........', '..rrr...', '.rRRRr..', '.rRRRr..', '.rRRRr..', 'rRRRRRr.', 'rrrrrrr.', 'RRRRRRR.'],
  hungryFlame: ['.r..r...', '.rE.r.E.', 'rEEr.rE.', 'rEYEr.Er', '.rEEr.r.', '..rr..r.', '.R..R...', 'R....R..'],
  elite: ['.E....E.', 'EkE..EkE', '.EkkkkE.', '.kffffk.', 'kfEffEfk', 'kffffffk', '.kfkkfk.', '.kk..kk.'],
  altar: ['...E....', '..EYE...', '...E....', '.bbbbbb.', '..bBBb..', '..bBBb..', '.bbbbbb.', 'bbbbbbbb'],
  pass: ['........', '..E.....', '.EYE....', '..E..E..', '.....EYE', '......E.', '.E......', 'EYE.....'],
};

/** Kamp ateşi: 3 kare, aynı boyutta. */
const FIRE_BASE = [
  '...rreeeerr...',
  '..kkkBkkBkkk..',
  '.kBbkkkkkkbBk.',
  'kkkk..kk..kkkk',
];
export const FIRE_FRAMES: Grid[] = [
  [
    '......E.......',
    '.....EE.......',
    '.....EEe......',
    '....eEYEe.....',
    '....eEYEe..E..',
    '...eEYYYEe....',
    '..eeEYYYEee...',
    '..reEEYYEEer..',
    '..reeEEEEeer..',
    ...FIRE_BASE,
  ],
  [
    '.......E......',
    '.......EE.....',
    '......eEE.....',
    '.....eEYEe....',
    '..E..eEYEe....',
    '....eEYYYEe...',
    '...eeEYYYEee..',
    '..reEEYYEEer..',
    '..reeEEEEeer..',
    ...FIRE_BASE,
  ],
  [
    '..............',
    '......E.......',
    '......EE......',
    '.....eEYe.....',
    '....eEYYEe....',
    '...eEYYYYEe...',
    '...eEYYYYEe...',
    '..reEEYYEEer..',
    '..reeEEEEeer..',
    ...FIRE_BASE,
  ],
];
