import type { RunResult, RunRewards } from '../../core/run/rewards';
import type { Quest } from '../../core/save/schema';
import type { StatKey } from '../../data/types';
import { theme } from '../../theme';
import { h, hex, mount } from '../dom';
import { icon } from '../icons';
import { evolutionOf } from '../../data/evolutions';
import { formatTime } from './hud';

export function showRunEnd(
  root: HTMLElement,
  data: { result: RunResult; rewards: RunRewards; completedQuests: Quest[] },
  opts: { onCamp(): void; onAgain(): void },
): () => void {
  const { result, rewards } = data;
  const stat = (label: string, value: string) => h('div', { class: 'stat px' }, h('span', { class: 'muted' }, label), h('strong', {}, value));
  const gear = rewards.gear.map(g => h('li', { class: 'gear-row px' },
    h('span', { class: 'slot-box', style: { boxShadow: `inset 0 0 0 3px ${hex(theme.rarityColors[g.rarity])}` } }, icon(g.slot, 3)),
    h('span', { class: 'gear-text' },
      h('span', { style: { color: hex(theme.rarityColors[g.rarity]) } }, `${theme.rarities[g.rarity]} ${theme.slots[g.slot].toLowerCase()}`),
      h('span', { class: 'muted small' }, (Object.entries(g.stats) as [StatKey, number][]).map(([k, v]) => `${theme.stats[k]} +${v}`).join(', ')))));
  const build = [
    ...(result.evolutions ?? (result.evolved ?? []).map(evolutionOf)).map(ev => {
      return ev ? h('li', { class: 'gear-row px' }, h('span', { class: 'slot-box' }, icon(ev, 3)), h('span', { class: 'gear-text' }, h('span', {}, theme.evolutions[ev].name), h('span', { class: 'muted small' }, 'Evrim'))) : null;
    }),
    ...(result.relics ?? []).map(id => h('li', { class: 'gear-row px' }, h('span', { class: 'slot-box' }, icon(id, 3)), h('span', { class: 'gear-text' }, h('span', {}, theme.relics[id].name), h('span', { class: 'muted small' }, theme.relics[id].desc)))),
  ].filter((x): x is HTMLLIElement => x !== null);
  const title = result.bossDefeated ? `${theme.enemies.mistHeart.name} dağıldı` : 'Fenerin söndü';
  return mount(root, h('div', { class: 'screen run-end' },
    h('div', { class: 'screen-body' },
      h('h1', {}, title),
      h('p', { class: 'muted' }, `${theme.zones[result.zoneIndex as 0 | 1 | 2].name}, ${formatTime(result.survivedSec)} dayandın.`),
      h('div', { class: 'stats' },
        stat('Süre', formatTime(result.survivedSec)),
        stat('Öldürülen', String(result.kills)),
        stat('Kor', `+${rewards.kor}`),
        stat('Hesap XP', `+${rewards.accountXp}`)),
      build.length ? h('h3', {}, 'Bu turu neyin üzerine kurdun?') : null,
      build.length ? h('ul', { class: 'list build' }, ...build) : null,
      gear.length ? h('h3', {}, 'Sisin içinde bulduğun parçalar') : null,
      gear.length ? h('ul', { class: 'list' }, ...gear) : null,
      data.completedQuests.length ? h('p', { class: 'muted' }, `${data.completedQuests.length} görev tamamlandı`) : null),
    h('div', { class: 'screen-actions' },
      h('button', { class: 'btn-main', 'data-again': '', onclick: () => opts.onAgain() }, theme.ui.again),
      h('button', { class: 'btn-quiet', 'data-camp': '', onclick: () => opts.onCamp() }, theme.ui.camp))));
}
