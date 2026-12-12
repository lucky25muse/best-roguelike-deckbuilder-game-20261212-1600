// Emberdeck — every tuning number, layout box and colour in one place. The game is drawn on a
// fixed 1280x720 logical stage and the renderer scales it to the window, so no rule depends on the
// screen size. Names here are read by the source outline, so they say what they are.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds, for the interactive loop. */
export const STEP = 1 / 60;

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const FONT_SERIF = 'Georgia, "Times New Roman", serif';

export const PALETTE = {
  bg0: '#0b0812',
  bg1: '#151021',
  bg2: '#221737',
  bg3: '#2c1e45',
  ember: '#ff7a3d',
  emberHi: '#ffa268',
  emberDeep: '#d94a1f',
  gold: '#ffcf5c',
  goldDeep: '#c8962a',
  text: '#f3ede4',
  muted: '#b3a8c4',
  dim: '#756a88',
  faint: '#3a3149',
  cardFace: '#221831',
  cardFace2: '#2c213f',
  cardEdge: '#54406f',
  attack: '#e05a3f',
  attackDeep: '#8f2f1f',
  skill: '#3d7fce',
  skillDeep: '#22497a',
  power: '#b06bd6',
  powerDeep: '#5f3579',
  curse: '#6b5b7a',
  hp: '#e34b5a',
  hpDeep: '#5a1f28',
  block: '#6fb3e0',
  blockDeep: '#265a80',
  energy: '#ffcf5c',
  energyDeep: '#9c7a1e',
  green: '#57c98a',
  weak: '#b07040',
  vuln: '#c05a7a',
  emberStat: '#ff8a4d',
  mapLine: '#3c3354',
  mapNode: '#241a37',
  panel: 'rgba(20,14,32,0.82)',
  panelEdge: '#463a5e',
};

/** Hand card geometry, in stage pixels. */
export const CARD = { w: 156, h: 214, radius: 13, gap: 16 };

export const LAYOUT = {
  handY: 486,
  energyX: 110,
  energyY: 545,
  drawPileX: 92,
  drawPileY: 648,
  discardPileX: 1186,
  discardPileY: 648,
  endTurn: { x: 1084, y: 430, w: 172, h: 48 },
  playerX: 250,
  playerFigureY: 318,
  playerNameY: 404,
  playerHpY: 414,
  playerStatusY: 440,
  enemyBaseY: 320,
  enemyGap: 210,
};

/** Room kinds on the map, each with its own glyph and accent for the renderer. */
export const ROOM = {
  combat: { name: 'Battle', glyph: 'sword', color: '#e05a3f' },
  elite: { name: 'Elite', glyph: 'skull', color: '#c86bff' },
  rest: { name: 'Campfire', glyph: 'flame', color: '#57c98a' },
  treasure: { name: 'Treasure', glyph: 'chest', color: '#ffcf5c' },
  event: { name: 'Unknown', glyph: 'question', color: '#6fa8e0' },
  boss: { name: 'The Ashen Warden', glyph: 'boss', color: '#ff7a3d' },
};

export const RUN = {
  floors: 12,
  startHp: 72,
  startEnergy: 3,
  handSize: 5,
  emberTick: 1,
};

/** Where the best run's floor is kept between visits (this browser only). */
export const BEST_KEY = 'emberdeck.best';
