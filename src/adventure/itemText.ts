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
  'laser-bot': 'Laser bot',
  'blast-wave': 'Blast wave',
  'ring-cannon': 'Ring cannon',
  dash: 'Dash',
  ricochet: 'Ricochet',
  'frost-rounds': 'Frost rounds',
  'master-rounds': 'Master rounds',
  'power-core': 'Power core',
  'winged-boots': 'Winged boots',
  snowshoes: 'Snowshoes',
  'plate-armour': 'Plate armour',
  'guardian-core': 'Guardian core',
  'heat-cloak': 'Heat cloak',
  'obsidian-boots': 'Obsidian boots',
  steel: 'Steel',
  crystal: 'Crystal',
  feather: 'Feather',
};

const DESCRIPTIONS: Record<ItemKind, string> = {
  speed: 'You walk 10% faster. It works all the time, and up to 5 add up.',
  'attack-speed': 'You shoot 20% more often. It works all the time, and up to 5 add up.',
  key: 'Opens every door that needs it. Walk up to the door; you keep the key.',
  dynamite: 'Blows up cracked walls nearby, 3 seconds after you light it. One found in a room then lies at its first place again.',
  turret: 'Place it anywhere in the room, and take it back when you stand next to it. It waits for something to shoot at.',
  letter: 'A piece of paper with something written on it.',
  heart: 'If you play alone, it brings you back with 1 life when you lose your last one. In a group, walk up to a dead teammate with it to bring them back. It works once.',
  piercing: 'Each of your bullets deals 1 more damage. It works until the adventure ends.',
  shield: 'Takes a hit for you, and is back 30 seconds later. It works until the adventure ends.',
  damage: 'Each of your bullets deals 1 more damage until the adventure ends. Any number of them add up.',
  life: 'You have 1 more life at once.',
  'heavy-rounds': 'Each of your bullets deals 3 more damage, and flies on through what it defeats while it has damage left. They work until the adventure ends; a second box adds nothing.',
  'laser-bot': 'Flies around you. Every 3 seconds, or every second on Easy, it shoots the nearest enemy you can see, for 5 damage and your extra damage on top.',
  'blast-wave': 'Sends a ring out from you that deals 1 damage to every enemy near you and pushes it away. It also throws rings back at bosses, and shots at whoever fired them. Key 2 or the Blast button sends it, once every 5 seconds.',
  'ring-cannon': 'While you shoot, it fires 12 bullets in all directions every 2 seconds. They hit as hard as those of your gun.',
  dash: 'Key Q or the Dash button: you dash 200 units in the direction you walk, or aim if you stand. Nothing can hurt you meanwhile, and you pass through enemies. You can do it every 4 seconds, until the adventure ends.',
  ricochet: 'Your bullets, also those of cannons, bounce off the first wall they hit. So they can reach enemies from behind. It works until the adventure ends.',
  'frost-rounds': 'Whoever your bullets hit walks at 60% of their speed for 2 seconds, and the bosses of arenas at 80%. They work until the adventure ends.',
  'master-rounds': 'Each of your shots deals 6 more damage.',
  'power-core': 'Every fourth shot deals three times its damage.',
  'winged-boots': 'You walk 25% faster, on top of everything else.',
  snowshoes: 'You walk 10% faster, and deep snow no longer slows you down.',
  'plate-armour': 'You have 2 more lives at once, and can have 2 more.',
  'guardian-core': 'Gives you a shield that takes a hit, and is back 15 seconds later.',
  'heat-cloak': 'You heat up half as fast in the hot rooms of the volcano.',
  'obsidian-boots': 'Lava heats you no more than the air around it.',
  steel: 'For the craftsman. A piece counts for everyone in the group.',
  crystal: 'For the craftsman. A piece counts for everyone in the group.',
  feather: 'For the craftsman. A piece counts for everyone in the group.',
};

export const itemName = (item: Pick<Item, 'kind' | 'name'>): string => item.name || NAMES[item.kind];
export const itemDescription = (item: Pick<Item, 'kind'>): string => DESCRIPTIONS[item.kind];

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
    case 'laser-bot':
      return 'the laser bot';
    case 'blast-wave':
      return 'the blast wave';
    case 'ring-cannon':
      return 'the ring cannon';
    case 'dash':
      return 'Dash';
    case 'ricochet':
      return 'Ricochet';
    case 'frost-rounds':
      return 'frost rounds';
    case 'master-rounds':
      return 'Master rounds';
    case 'power-core':
      return 'a Power core';
    case 'winged-boots':
      return 'Winged boots';
    case 'snowshoes':
      return 'Snowshoes';
    case 'plate-armour':
      return 'Plate armour';
    case 'guardian-core':
      return 'a Guardian core';
    case 'heat-cloak':
      return 'a Heat cloak';
    case 'obsidian-boots':
      return 'Obsidian boots';
    case 'steel':
      return 'a piece of steel';
    case 'crystal':
      return 'a crystal';
    case 'feather':
      return 'a feather';
  }
}
