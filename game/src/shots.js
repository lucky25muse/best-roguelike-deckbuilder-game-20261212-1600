// The screenshot scenes behind ?shot=cover|map|reward|deck. Each builds a fresh, seeded run and
// shapes it into the moment the shot should show — a mid-fight hand, a walked map, a card reward,
// a full deck — so the same seed always renders the same frame. The scenes play no random draws of
// their own beyond the seed, which is what makes the captures repeatable.
import { createRun, offerRewards } from './map.js';
import { createCombat } from './combat.js';
import { createCard } from './cards.js';
import { createRandom } from './random.js';

const DUMMY = (n) => new Array(n).fill(null);

function walkedMap(seed, stopFloor) {
  const run = createRun(createRandom(seed));
  let node = run.map[0][Math.min(1, run.map[0].length - 1)];
  run.path = [{ floor: 0, col: node.col }];
  run.depth = 0;
  run.nodeIndex = node.col;
  for (let f = 1; f <= stopFloor; f += 1) {
    const col = node.edges[0];
    node = run.map[f][col];
    run.path.push({ floor: f, col });
    run.depth = f;
    run.nodeIndex = col;
  }
  return run;
}

function fillDeck(run, extra) {
  for (const id of extra) run.deck.push(createCard(id));
}

export function stageShot(name, seed) {
  if (name === 'map') {
    const run = walkedMap(seed, 4);
    run.hp = 51;
    run.maxHp = 72;
    run.gold = 96;
    fillDeck(run, ['flame_ward', 'smolder', 'wildfire', 'quickdraw', 'stoke']);
    return { view: { screen: 'map', run } };
  }

  if (name === 'reward') {
    const run = walkedMap(seed + 1, 2);
    run.gold = 128;
    fillDeck(run, ['flame_ward', 'smolder', 'wildfire', 'bulwark']);
    offerRewards(run);
    run.rewardChoices = [createCard('cinderstorm'), createCard('stoke'), createCard('flame_ward')];
    return { view: { screen: 'reward', run, victory: false } };
  }

  if (name === 'deck') {
    const run = createRun(createRandom(seed + 2));
    fillDeck(run, [
      'flame_ward', 'smolder', 'wildfire', 'bulwark', 'quickdraw',
      'stoke', 'battle_trance', 'glass_cannon', 'second_wind', 'feint',
      'cinderstorm', 'scorch', 'ember_jab',
    ]);
    run.gold = 143;
    return { view: { screen: 'deck', run } };
  }

  if (name === 'victory' || name === 'end') {
    const run = createRun(createRandom(seed + 3));
    run.depth = 11;
    run.nodeIndex = 0;
    run.path = [{ floor: 11, col: 0 }];
    run.gold = 212;
    fillDeck(run, ['cinderstorm', 'scorch', 'stoke', 'flame_ward', 'wildfire', 'second_wind']);
    return { view: { screen: 'end', run, won: true } };
  }

  // 'cover' or 'play' (the default): a rich mid-fight hand.
  const run = walkedMap(seed, 3);
  run.hp = 54;
  run.maxHp = 72;
  run.gold = 88;
  fillDeck(run, ['flame_ward', 'smolder', 'wildfire', 'stoke']);
  const combat = createCombat(run.random, run.deck, ['cinder_hound', 'ash_wisp'], { hp: run.hp, maxHp: run.maxHp });
  combat.turn = 3;
  combat.phase = 'player';
  combat.player.energy = 3;
  combat.player.block = 9;
  combat.player.strength = 2;
  combat.hand = [
    createCard('cinderstorm'),
    createCard('flame_ward'),
    createCard('ember_jab'),
    createCard('stoke'),
    createCard('smolder'),
  ];
  combat.drawPile = DUMMY(11);
  combat.discard = DUMMY(4);
  combat.enemies[0].hp = Math.round(combat.enemies[0].maxHp * 0.55);
  combat.enemies[0].ember = 4;
  combat.enemies[0].vulnerable = 1;
  combat.enemies[1].hp = Math.round(combat.enemies[1].maxHp * 0.8);
  combat.enemies[1].weak = 1;
  combat.message = 'Turn 3';
  return { view: { screen: 'combat', combat, run, hoverIndex: -1 } };
}
