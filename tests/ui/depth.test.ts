import { showEventCard } from '../../src/ui/screens/eventCard';
import { showRelicPick } from '../../src/ui/screens/relicPick';
import { showLevelUp } from '../../src/ui/screens/levelUp';
import { createHud } from '../../src/ui/screens/hud';
import { showRunEnd } from '../../src/ui/screens/runEnd';
import { createRunState } from '../../src/core/run/runState';
import { theme } from '../../src/theme';
import type { PlayerStats } from '../../src/data/types';

const stats: PlayerStats = { maxHp: 100, regen: 0, damageMult: 1, areaMult: 1, moveSpeedMult: 1, xpGainMult: 1, pickupRangeMult: 1, rules: [] };
const st = createRunState(1, 0, stats, ['lightRing']);
const click = (sel: string) => (document.querySelector(sel) as HTMLElement).click();
beforeEach(() => { document.body.innerHTML = ''; });

test('olay kartı 3 seçenek sunar ve seçimi bildirir', () => {
  const onChoose = vi.fn();
  showEventCard(document.body, { onChoose });
  expect(document.querySelectorAll('[data-event]')).toHaveLength(3);
  expect(document.body.textContent).toContain(theme.events.altar.name);
  click('[data-event="altar"]');
  expect(onChoose).toHaveBeenCalledWith('altar');
});
test('kalıntı seçimi: 3 kart, yer varsa doğrudan seçer', () => {
  const onPick = vi.fn();
  showRelicPick(document.body, ['narrowWick', 'emberOath', 'ashVeil'], [], { onPick });
  expect(document.querySelectorAll('[data-relic]')).toHaveLength(3);
  click('[data-relic="emberOath"]');
  expect(onPick).toHaveBeenCalledWith('emberOath', undefined);
});
test('kalıntı seçimi: yuvalar doluysa hangisinin yerine diye sorar', () => {
  const onPick = vi.fn();
  showRelicPick(document.body, ['ashVeil'], ['narrowWick', 'emberOath', 'burningHand', 'mistCompass'], { onPick });
  click('[data-relic="ashVeil"]');
  expect(onPick).not.toHaveBeenCalled();
  expect(document.querySelectorAll('[data-replace]')).toHaveLength(4);
  click('[data-replace="burningHand"]');
  expect(onPick).toHaveBeenCalledWith('ashVeil', 'burningHand');
});
test('kalıntı seçimi: seçenek yoksa yalnızca geç', () => {
  const onPick = vi.fn();
  showRelicPick(document.body, [], [], { onPick });
  expect(document.querySelectorAll('[data-relic]')).toHaveLength(0);
  click('[data-relic-skip]');
  expect(onPick).toHaveBeenCalledWith(null, undefined);
});
test('evrim ve lanet kartları ayırt edilir', () => {
  showLevelUp(document.body, [{ type: 'evolve', skillId: 'lightRing', evolution: 'sunCircle' }, { type: 'curse', curseId: 'bloodEmber' }], st, { rerollsLeft: 0, onChoose: vi.fn(), onReroll: vi.fn() });
  expect(document.querySelector('.card.evolve')?.textContent).toContain(theme.evolutions.sunCircle.name);
  const curse = document.querySelector('.card.curse')!;
  expect(curse.textContent).toContain(theme.curses.bloodEmber.gain);
  expect(curse.textContent).toContain(theme.curses.bloodEmber.cost);
});
test('HUD kalıntı simgeleri ve elit çubuğu', () => {
  const hud = createHud(document.body, { onPause: vi.fn() });
  hud.update({ elapsedSec: 160, level: 5, xpRatio: 0, hpRatio: 1, bossHpRatio: null, eliteHpRatio: 0.5, relics: ['narrowWick', 'ashVeil'], curses: ['bloodEmber'] });
  expect(document.querySelectorAll('[data-hud-relic]')).toHaveLength(3);
  expect((document.querySelector('[data-elite]') as HTMLElement).hidden).toBe(false);
  hud.update({ elapsedSec: 161, level: 5, xpRatio: 0, hpRatio: 1, bossHpRatio: null, eliteHpRatio: null, relics: [], curses: [] });
  expect(document.querySelectorAll('[data-hud-relic]')).toHaveLength(0);
  expect((document.querySelector('[data-elite]') as HTMLElement).hidden).toBe(true);
});
test('tur sonu, turun neyin üzerine kurulduğunu gösterir', () => {
  showRunEnd(document.body, {
    result: { zoneIndex: 0, survivedSec: 200, kills: 300, bossDefeated: false, skills: {}, bonusKor: 0, relics: ['narrowWick'], evolved: ['lightRing'] },
    rewards: { kor: 100, accountXp: 500, gear: [] }, completedQuests: [],
  }, { onCamp: vi.fn(), onAgain: vi.fn() });
  expect(document.body.textContent).toContain(theme.relics.narrowWick.name);
  expect(document.body.textContent).toContain(theme.evolutions.sunCircle.name);
});
