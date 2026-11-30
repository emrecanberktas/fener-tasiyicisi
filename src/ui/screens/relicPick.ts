import type { RelicId } from '../../data/types';
import { MAX_RELICS } from '../../data/events';
import { theme } from '../../theme';
import { h, mount } from '../dom';
import { icon } from '../icons';

const relicCard = (id: RelicId, attr: Record<string, string>, onclick: () => void) =>
  h('button', { class: 'card px relic', ...attr, onclick },
    h('span', { class: 'slot-box' }, icon(id, 4)),
    h('span', { class: 'card-title' }, theme.relics[id].name),
    h('span', { class: 'card-desc' }, theme.relics[id].desc));

/** Kalıntı seçimi; yuvalar doluysa ikinci adımda hangisinin yerine geçeceğini sorar. */
export function showRelicPick(root: HTMLElement, options: RelicId[], owned: RelicId[], opts: { onPick(id: RelicId | null, replace?: RelicId): void }): () => void {
  const wrap = h('div', { class: 'overlay levelup relic-pick' });
  const skip = () => h('button', { class: 'btn-quiet', 'data-relic-skip': '', onclick: () => opts.onPick(null, undefined) }, 'Kalıntı almadan devam et');
  const step1 = () => {
    wrap.replaceChildren(
      h('div', { class: 'levelup-head' }, h('h2', {}, 'Bir kalıntı seç'), h('p', {}, options.length ? 'Bu tur boyunca kuralları değiştirir.' : 'Alabileceğin yeni bir kalıntı kalmadı.')),
      h('div', { class: 'cards' }, ...options.map(id => relicCard(id, { 'data-relic': id }, () => (owned.length >= MAX_RELICS ? step2(id) : opts.onPick(id, undefined))))),
      skip());
  };
  const step2 = (picked: RelicId) => {
    wrap.replaceChildren(
      h('div', { class: 'levelup-head' }, h('h2', {}, 'Hangisinin yerine?'), h('p', {}, `${theme.relics[picked].name} için bir kalıntını bırak.`)),
      h('div', { class: 'cards' }, ...owned.map(id => relicCard(id, { 'data-replace': id }, () => opts.onPick(picked, id)))),
      skip());
  };
  step1();
  return mount(root, wrap);
}
