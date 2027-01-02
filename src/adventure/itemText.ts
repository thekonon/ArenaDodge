/** What an adventure's items are called and do, in the words players see. */
import { ARMOUR, bonusText, GEM_LEVELS, MAX_TIER, WEAPON_GEMS } from './armour';
import { ROLES } from './arms';
import { ARMOUR_KINDS, type ArmourKind, type Item, type ItemKind } from './room';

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
  'guardian-helmet': 'Guardian helmet',
  'heat-cloak': 'Heat cloak',
  'obsidian-boots': 'Obsidian boots',
  steel: 'Steel',
  crystal: 'Crystal',
  feather: 'Feather',
  hide: 'Hide',
  iron: 'Iron',
  'health-potion': 'Health potion',
  'mana-potion': 'Mana potion',
  gem: 'Upgrade gem',
  pistol: 'Pistol',
  shotgun: 'Shotgun',
  'sniper-rifle': 'Sniper rifle',
  wand: 'Magic wand',
  'storm-staff': 'Storm staff',
  'fire-staff': 'Fire staff',
  knife: 'Knife',
  sword: 'Sword',
  spear: 'Spear',
  'google-blaster': 'Google blaster',
  'leather-cap': 'Leather cap',
  'shoulder-pads': 'Shoulder pads',
  'leather-vest': 'Leather vest',
  'leather-boots': 'Leather boots',
  'hunter-hood': "Hunter's hood",
  'hunter-cloak': "Hunter's cloak",
  'hunter-coat': "Hunter's coat",
  'hunter-boots': "Hunter's boots",
  'mage-hat': "Mage's hat",
  'mage-mantle': "Mage's mantle",
  'mage-robe': "Mage's robe",
  'mage-shoes': "Mage's shoes",
  'warrior-helm': "Warrior's helm",
  'warrior-pauldrons': "Warrior's pauldrons",
  'warrior-mail': "Warrior's mail",
  'warrior-greaves': "Warrior's greaves",
};

const WORN = { head: 'Worn on your head', shoulders: 'Worn on your shoulders', body: 'Worn on your body', boots: 'Worn on your feet' };
/** What a piece of class armour is and gives in a tier. */
export const armourDescription = (kind: ArmourKind, tier: number): string =>
  `For ${ROLES[ARMOUR[kind].role].plural}. ${WORN[ARMOUR[kind].slot]}. Tier ${tier} of ${MAX_TIER}: ${bonusText(kind, tier)[0]!.toLowerCase()}${bonusText(kind, tier).slice(1)}`;

const DESCRIPTIONS: Record<ItemKind, string> = {
  speed: 'You walk 10% faster. It works all the time, and up to 5 add up.',
  'attack-speed': 'You attack 20% more often. It works all the time, and up to 5 add up.',
  key: 'Opens every door that needs it. Walk up to the door; you keep the key.',
  dynamite: 'Blows up cracked walls nearby, 3 seconds after you light it. One found in a room then lies at its first place again.',
  turret: 'Place it anywhere in the room, and take it back when you stand next to it. It waits for something to shoot at.',
  letter: 'A piece of paper with something written on it.',
  heart: 'If you play alone, it brings you back with 1 life when you lose your last one. In a group, walk up to a dead teammate with it to bring them back. If you die, it lies at your body for them to use. It works once.',
  piercing: 'An upgrade: it raises the level of the weapon you put it into by 1. A second one adds nothing.',
  shield: 'Takes a hit for you, and is back 30 seconds later. It works until the adventure ends.',
  damage: 'An upgrade: each one raises the level of the weapon you put it into by 1. Any number of them add up.',
  life: 'You have 1 more life at once.',
  'heavy-rounds': 'An upgrade: they raise the level of the weapon you put them into by 3. A second box adds nothing.',
  'laser-bot': 'Flies around you. Every 3 seconds, or every second on Easy, it shoots the nearest enemy you can see, for 5 damage and 1 more for each level of your weapon.',
  'blast-wave': 'Sends a ring out from you that deals 1 damage to every enemy near you and pushes it away. It also throws rings back at bosses, and shots at whoever fired them. Key 2 or the Blast button sends it, once every 5 seconds.',
  'ring-cannon': 'While you attack, it fires 12 bullets in all directions every 2 seconds. Each deals 1 damage, and 1 more for each level of your weapon.',
  dash: 'Key Q or the Dash button: you dash 200 units in the direction you walk, or aim if you stand. Nothing can hurt you meanwhile, and you pass through enemies. You can do it every 4 seconds, until the adventure ends.',
  ricochet: 'Your bullets and balls, also those of cannons, bounce off the first wall they hit, so they can reach enemies from behind. Balls that burst and stabs don\'t.',
  'frost-rounds': 'Whoever your attacks hit walks at 60% of their speed for 2 seconds, and the bosses of arenas at 80%. They work until the adventure ends.',
  'master-rounds': 'An upgrade: they raise the level of the weapon you put them into by 6.',
  'power-core': 'An upgrade: every fourth attack with the weapon you put it into deals three times its damage.',
  'winged-boots': 'Worn on your feet: you walk 25% faster, on top of buffs.',
  snowshoes: 'Worn on your feet: you walk 10% faster, and deep snow doesn\'t slow you down.',
  'plate-armour': 'Worn on your body: you have 2 more lives.',
  'guardian-helmet': 'Worn on your head: you have a shield that takes a hit, and is back 15 seconds later.',
  'heat-cloak': 'Worn on your shoulders: you heat up half as fast in the hot rooms of the volcano.',
  'obsidian-boots': 'Worn on your feet: lava heats you no more than the air around it.',
  steel: 'For the craftsman. A piece counts for everyone in the group.',
  crystal: 'For the craftsman. A piece counts for everyone in the group.',
  feather: 'For the craftsman. A piece counts for everyone in the group.',
  hide: 'For the crafter of your class. A piece counts for everyone in the group.',
  iron: 'For the crafter of your class. A piece counts for everyone in the group.',
  gem: `From a boss, one for everyone in the group. The crafter of your class, in the yard where you started, uses it: ${GEM_LEVELS} more levels for the weapon in your hand, up to ${WEAPON_GEMS} times, or the next tier for a piece of armour made there.`,
  'health-potion': 'Gives you 1 lost life back. Key 4 or its button drinks it, also in a fight.',
  'mana-potion': 'Fills up all your mana. Key 5 or its button drinks it, also in a fight.',
  pistol: 'For hunters. A fast gun: 1 damage per bullet.',
  shotgun: 'For hunters. Once a second it fires 5 bullets in a fan, 2 damage each.',
  'sniper-rifle': 'For hunters. 10 damage per bullet, which is twice as fast and flies on through what it defeats.',
  wand: 'For mages. Magic balls of 4 damage, twice a second. They fly on through what they defeat.',
  'storm-staff': 'For mages. Three magic balls in a fan, 3 damage each.',
  'fire-staff': 'For mages. Fireballs of 7 damage that burst where they hit, for 2 damage to every enemy around.',
  knife: 'For warriors. Stabs everyone close in front of you for 8 damage, three times a second, and stops their shots.',
  sword: 'For warriors. Hits everyone close to you in a wide half circle for 14 damage, twice a second.',
  spear: 'For warriors. Reaches twice as far as a knife: 18 damage, twice a second, but only straight ahead.',
  'google-blaster': 'For everyone. Every 2 seconds it shoots a big green ball that deals 500 damage. Where it hits, a blast wave deals 100 damage to every enemy around.',
  'leather-cap': 'Worn on your head: you attack 10% more often.',
  'shoulder-pads': 'Worn on your shoulders: any weapon you hold is 1 level higher.',
  'leather-vest': 'Worn on your body: you have 1 more life.',
  'leather-boots': 'Worn on your feet: you walk 10% faster.',
  ...(Object.fromEntries(ARMOUR_KINDS.map((kind) => [kind, armourDescription(kind, 1)])) as Record<ArmourKind, string>),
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
      return 'a damage upgrade';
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
    case 'guardian-helmet':
      return 'a Guardian helmet';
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
    case 'hide':
      return 'a piece of hide';
    case 'iron':
      return 'a piece of iron';
    case 'health-potion':
      return 'a health potion';
    case 'mana-potion':
      return 'a mana potion';
    case 'gem':
      return 'an upgrade gem';
    case 'pistol':
      return 'the Pistol';
    case 'shotgun':
      return 'a Shotgun';
    case 'sniper-rifle':
      return 'a Sniper rifle';
    case 'wand':
      return 'the Magic wand';
    case 'storm-staff':
      return 'a Storm staff';
    case 'fire-staff':
      return 'a Fire staff';
    case 'knife':
      return 'the Knife';
    case 'sword':
      return 'a Sword';
    case 'spear':
      return 'a Spear';
    case 'google-blaster':
      return 'the Google blaster';
    case 'leather-cap':
      return 'a leather cap';
    case 'shoulder-pads':
      return 'shoulder pads';
    case 'leather-vest':
      return 'a leather vest';
    case 'leather-boots':
      return 'leather boots';
    case 'hunter-hood':
      return "a Hunter's hood";
    case 'hunter-cloak':
      return "a Hunter's cloak";
    case 'hunter-coat':
      return "a Hunter's coat";
    case 'hunter-boots':
      return "Hunter's boots";
    case 'mage-hat':
      return "a Mage's hat";
    case 'mage-mantle':
      return "a Mage's mantle";
    case 'mage-robe':
      return "a Mage's robe";
    case 'mage-shoes':
      return "Mage's shoes";
    case 'warrior-helm':
      return "a Warrior's helm";
    case 'warrior-pauldrons':
      return "Warrior's pauldrons";
    case 'warrior-mail':
      return "Warrior's mail";
    case 'warrior-greaves':
      return "Warrior's greaves";
  }
}
