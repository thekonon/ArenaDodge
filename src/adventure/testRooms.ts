/** Test helper: room files as Tiled saves them, from short descriptions. */

export interface TestObject {
  cls?: string;
  x: number;
  y: number;
  w?: number;
  h?: number;
  name?: string;
  to?: string;
  /** Other custom properties. */
  props?: Record<string, string>;
  /** Anything else Tiled may save. */
  more?: Record<string, unknown>;
}

const property = (name: string, value: string) => ({ name, type: 'string', value });

export function tiledObject({ cls, x, y, w = 0, h = 0, name = '', to, props = {}, more }: TestObject): Record<string, unknown> {
  return {
    id: 1, name, type: cls ?? '', x, y, width: w, height: h, rotation: 0, visible: true,
    ...(cls && !w ? { point: true } : {}),
    ...(to === undefined && !Object.keys(props).length ? {} : { properties: Object.entries({ ...(to === undefined ? {} : { to }), ...props }).map(([k, v]) => property(k, v)) }),
    ...more,
  };
}

/** A room's map with these properties next to its title. */
export const mapProps = (props: Record<string, unknown>): Record<string, unknown> => ({ properties: Object.entries(props).map(([name, value]) => ({ name, type: typeof value === 'boolean' ? 'bool' : 'string', value })) });

/** A room file of w × h units (tiles of 20) with these objects on one layer. */
export function roomFile(w: number, h: number, objects: TestObject[], map: Record<string, unknown> = {}, title?: string): string {
  return JSON.stringify({
    type: 'map', version: '1.10', orientation: 'orthogonal', infinite: false, width: w / 20, height: h / 20, tilewidth: 20, tileheight: 20,
    layers: [{ type: 'objectgroup', name: 'objects', visible: true, x: 0, y: 0, objects: objects.map(tiledObject) }],
    ...(title === undefined ? {} : { properties: [property('title', title)] }),
    ...map,
  });
}

export const wall = (x: number, y: number, w: number, h: number): TestObject => ({ cls: 'wall', x, y, w, h });
export const door = (x: number, y: number, w: number, h: number, key: string): TestObject => ({ cls: 'door', x, y, w, h, props: { key } });
export const cracked = (x: number, y: number, w: number, h: number): TestObject => ({ cls: 'cracked-wall', x, y, w, h });
export const ground = (kind: string, x: number, y: number, w: number, h: number): TestObject => ({ cls: 'ground', x, y, w, h, props: { kind } });
export const item = (kind: string, x: number, y: number, name?: string, text?: string): TestObject => ({ cls: 'item', x, y, ...(name ? { name } : {}), props: { kind, ...(text === undefined ? {} : { text }) } });
/** A door that opens when its room is cleared. */
export const clearedDoor = (x: number, y: number, w: number, h: number): TestObject => ({ cls: 'door', x, y, w, h, props: { opens: 'cleared' } });
export const enemy = (kind: string, x: number, y: number, hits?: unknown): TestObject => ({
  cls: 'enemy', x, y, more: { properties: [property('kind', kind), ...(hits === undefined ? [] : [{ name: 'hits', type: 'int', value: hits }])] },
});
/** The same object, there only once its room's boss calls it (an enemy) or is defeated (an item). */
export const appears = (o: TestObject, value: string): TestObject =>
  o.props
    ? { ...o, props: { ...o.props, appears: value } }
    : { ...o, more: { ...o.more, properties: [...((o.more?.properties as unknown[] | undefined) ?? []), property('appears', value)] } };
/** The same enemy, coming with this wave of its room's fight. */
export const inWave = (o: TestObject, wave: unknown): TestObject => ({
  ...o, more: { ...o.more, properties: [...((o.more?.properties as unknown[] | undefined) ?? []), { name: 'wave', type: 'int', value: wave }] },
});
export const plate = (puzzle: string, order: number | string, x: number, y: number): TestObject => ({ cls: 'plate', x, y, more: { properties: [property('puzzle', puzzle), { name: 'order', type: 'int', value: order }] } });
export const target = (puzzle: string, x: number, y: number, seconds?: number | string): TestObject => ({
  cls: 'target', x, y, more: { properties: [property('puzzle', puzzle), ...(seconds === undefined ? [] : [{ name: 'seconds', type: 'int', value: seconds }])] },
});
/** Blocks and spots are named by their top-left corner. */
export const block = (puzzle: string, x: number, y: number): TestObject => ({ cls: 'block', x, y, w: 40, h: 40, props: { puzzle } });
export const spot = (puzzle: string, x: number, y: number): TestObject => ({ cls: 'spot', x, y, w: 40, h: 40, props: { puzzle } });
export const puzzleDoor = (puzzle: string, x: number, y: number, w: number, h: number): TestObject => ({ cls: 'door', x, y, w, h, props: { puzzle } });
export const gate = (name: string, x: number, y: number, w: number, h: number, open = false): TestObject => ({ cls: 'gate', name, x, y, w, h, more: { properties: [{ name: 'open', type: 'bool', value: open }] } });
export const lever = (gates: string, x: number, y: number): TestObject => ({ cls: 'lever', x, y, props: { gates } });
export const shop = (x: number, y: number): TestObject => ({ cls: 'shop', x, y });
export const craftsman = (x: number, y: number, role?: string): TestObject => ({ cls: 'craftsman', x, y, ...(role ? { props: { role } } : {}) });
export const sign = (x: number, y: number, text?: string, props: Record<string, string> = {}): TestObject => ({ cls: 'sign', x, y, props: { ...(text === undefined ? {} : { text }), ...props } });
export const start = (x: number, y: number): TestObject => ({ cls: 'start', x, y });
export const exit = (x: number, y: number): TestObject => ({ cls: 'exit', x, y });
export const teleport = (name: string, x: number, y: number, to?: string): TestObject => ({ cls: 'teleport', name, x, y, ...(to ? { to } : {}) });

/** The same teleport of an arena, marked as the one whose destination is the checkpoint. */
export const marked = (o: TestObject, value: unknown = true): TestObject => ({ ...o, more: { ...o.more, properties: [...(o.to ? [property('to', o.to)] : []), { name: 'checkpoint', type: 'bool', value }] } });

/**
 * Two rooms for the rule tests: `hall` (1920 × 1280, start at (300, 640), a wall at x 900–920 from the top
 * down to y 400) and `cellar` (960 × 640, exit at (700, 400)), joined both ways by their T1s; hall's T2 only
 * receives, from cellar's T2.
 */
export const testRooms = (): Record<string, string> => ({
  hall: roomFile(1920, 1280, [start(300, 640), wall(900, 0, 20, 400), teleport('T1', 1600, 640, 'cellar/T1'), teleport('T2', 1600, 1100)], {}, 'The Hall'),
  cellar: roomFile(960, 640, [teleport('T1', 200, 200, 'hall/T1'), teleport('T2', 200, 500, 'hall/T2'), exit(700, 400)], {}, 'Cellar'),
});
