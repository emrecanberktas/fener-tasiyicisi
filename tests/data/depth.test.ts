import { SKILLS } from '../../src/data/skills';
import { SKILL_ELEMENT, STATUS } from '../../src/data/elements';
import { EVOLUTIONS } from '../../src/data/evolutions';
import { RELICS } from '../../src/data/relics';
import { CURSES, CURSE_CHANCE, MAX_CURSES } from '../../src/data/curses';
import { EVENTS, MAX_RELICS } from '../../src/data/events';
import { theme } from '../../src/theme';
import type { SkillId } from '../../src/data/types';

test('her aktif yeteneğin türü var, pasiflerin yok', () => {
  for (const [id, def] of Object.entries(SKILLS)) {
    if (def.kind === 'active') expect(SKILL_ELEMENT[id as SkillId]).toBeDefined();
    else expect(SKILL_ELEMENT[id as SkillId]).toBeUndefined();
  }
  expect(SKILL_ELEMENT.sparkRain).toBe('fire');
  expect(SKILL_ELEMENT.chainLightning).toBe('storm');
  expect(SKILL_ELEMENT.lightSpear).toBe('light');
});
test('durum değerleri', () => {
  expect(STATUS).toEqual({ burn: { dps: 4, durationSec: 3 }, dazzle: { slow: 0.4, durationSec: 1.5 } });
});
test('6 tekli evrim: aktifler farklı, her biri aktif+pasif eşleşmesi', () => {
  const evs = Object.values(EVOLUTIONS).filter(e => !e.consumes);
  expect(evs).toHaveLength(6);
  evs.forEach(e => { expect(SKILLS[e.active].kind).toBe('active'); expect(SKILLS[e.passive].kind).toBe('passive'); });
  expect(new Set(evs.map(e => e.active)).size).toBe(6);
  expect(EVOLUTIONS.sunCircle).toMatchObject({ active: 'lightRing', passive: 'wideLight' });
  expect(EVOLUTIONS.supernova).toMatchObject({ active: 'flare', passive: 'intenseFlame' });
});
test('16 kalıntı, 8 tanesi seviye 1 de açık, kalanlar 3..10 arası tekil', () => {
  const levels = Object.values(RELICS).map(r => r.unlockAccountLevel);
  expect(levels).toHaveLength(16);
  expect(levels.filter(l => l === 1)).toHaveLength(8);
  const rest = levels.filter(l => l > 1).sort((a, b) => a - b);
  expect(rest).toEqual([3, 4, 5, 6, 7, 8, 9, 10]);
  expect(RELICS.deepWick.unlockAccountLevel).toBe(10);
});
test('lanetler ve olay değerleri', () => {
  expect(CURSES).toHaveLength(4);
  expect(CURSE_CHANCE).toBe(0.15); expect(MAX_CURSES).toBe(2); expect(MAX_RELICS).toBe(4);
  expect(EVENTS).toEqual({ times: [150, 330], eliteHpMult: 8, eliteScale: 1.5, eliteTtlSec: 90, altarHpCost: 0.3, passXpRatio: 0.5 });
});
test('her evrim, kalıntı, lanet ve olay için tema metni var', () => {
  Object.keys(EVOLUTIONS).forEach(id => { const t = theme.evolutions[id as keyof typeof theme.evolutions]; expect(t.name).toBeTruthy(); expect(t.desc).toBeTruthy(); });
  Object.keys(RELICS).forEach(id => { const t = theme.relics[id as keyof typeof theme.relics]; expect(t.name).toBeTruthy(); expect(t.desc).toBeTruthy(); });
  CURSES.forEach(id => { const t = theme.curses[id]; expect(t.name).toBeTruthy(); expect(t.gain).toBeTruthy(); expect(t.cost).toBeTruthy(); });
  (['elite', 'altar', 'pass'] as const).forEach(k => { expect(theme.events[k].name).toBeTruthy(); expect(theme.events[k].desc).toBeTruthy(); });
  expect(theme.evolutions.sunCircle.name).toBe('Güneş Çemberi');
  expect(theme.relics.narrowWick.name).toBe('Dar Fitil');
});
