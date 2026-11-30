import type { EventChoice } from '../../core/run/events';
import { theme } from '../../theme';
import { h, mount } from '../dom';
import { icon } from '../icons';

const CHOICES: EventChoice[] = ['elite', 'altar', 'pass'];

export function showEventCard(root: HTMLElement, opts: { onChoose(c: EventChoice): void }): () => void {
  return mount(root, h('div', { class: 'overlay levelup event' },
    h('div', { class: 'levelup-head' }, h('h2', {}, 'Sisin içinde bir şey var'), h('p', {}, 'Ne yapacağını seç. Karar verene kadar zaman durur.')),
    h('div', { class: 'cards' }, ...CHOICES.map(c => h('button', { class: `card px event-${c}`, 'data-event': c, onclick: () => opts.onChoose(c) },
      h('span', { class: 'slot-box' }, icon(c, 4)),
      h('span', { class: 'card-title' }, theme.events[c].name),
      h('span', { class: 'card-desc' }, theme.events[c].desc))))));
}
