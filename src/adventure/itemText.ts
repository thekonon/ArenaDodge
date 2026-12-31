/** What an adventure's items are called and do, in the words players see. */
import type { Item, ItemKind } from './room';

const NAMES: Record<ItemKind, string> = {
  speed: 'Movement speed',
  'attack-speed': 'Attack speed',
  key: 'Key',
  dynamite: 'Dynamite',
  turret: 'Turret',
  letter: 'Letter',
  heart: 'Heart',
  piercing: 'Piercing power',
  shield: 'Shield power',
  damage: 'Damage',
  life: 'Extra life',
  'heavy-rounds': 'Heavy rounds',
};

const DESCRIPTIONS: Record<ItemKind, string> = {
  speed: 'You walk 10% faster. It works all the time, and up to 5 add up.',
  'attack-speed': 'You shoot 20% more often. It works all the time, and up to 5 add up.',
  key: 'Opens every door that needs it. Walk up to the door; you keep the key.',
  dynamite: 'Blows up cracked walls nearby, 3 seconds after you light it. One found in a room then lies at its first place again.',
  turret: 'Place it anywhere in the room, and take it back when you stand next to it. It waits for something to shoot at.',
  letter: 'A piece of paper with something written on it.',
  heart: 'Brings a dead teammate back: walk up to their body with it. It works once.',
  piercing: 'Each of your bullets deals 1 more damage. It works until the adventure ends.',
  shield: 'Takes a hit for you, and is back 30 seconds later. It works until the adventure ends.',
  damage: 'Each of your bullets deals 1 more damage until the adventure ends. Any number of them add up.',
  life: 'You have 1 more life at once.',
  'heavy-rounds': 'Each of your bullets deals 3 more damage, and flies on through what it defeats while it has damage left. They work until the adventure ends; a second box adds nothing.',
};

export const itemName = (item: Item): string => item.name || NAMES[item.kind];
export const itemDescription = (item: Item): string => DESCRIPTIONS[item.kind];

/** The item in the middle of a sentence: `Ben has …`. */
export function itemPhrase(item: Item): string {
  switch (item.kind) {
    case 'speed':
      return 'a movement speed buff';
    case 'attack-speed':
      return 'an attack speed buff';
    case 'key':
      return `the ${item.name}`;
    case 'dynamite':
      return 'dynamite';
    case 'turret':
      return 'a turret';
    case 'letter':
      return `the letter "${item.name}"`;
    case 'heart':
      return 'a heart';
    case 'piercing':
      return 'the piercing power';
    case 'shield':
      return 'the shield power';
    case 'damage':
      return '1 more damage';
    case 'life':
      return '1 more life';
    case 'heavy-rounds':
      return 'heavy rounds';
  }
}
