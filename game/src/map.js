// The run: the branching map of rooms from the bottom of the Ashen Spire to its warden, and the
// traveller's deck and health as they cross it. The map is a small DAG — floors of one to three
// nodes, each node linked to one or two nodes on the floor above, so every path is a real choice.
import { RUN, ROOM } from './config.js';
import { createDeck, STARTER_DECK, rollRewards } from './cards.js';

const FLOORS = RUN.floors;

function typeForFloor(floor, random) {
  if (floor === 0) return 'combat';
  if (floor === FLOORS - 1) return 'boss';
  if (floor === FLOORS - 2) return 'rest';
  const r = random();
  if (r < 0.5) return 'combat';
  if (r < 0.66) return 'event';
  if (r < 0.8) return 'elite';
  if (r < 0.9) return 'rest';
  return 'treasure';
}

function countForFloor(floor, random) {
  if (floor === 0) return 3;
  if (floor === FLOORS - 1) return 1;
  if (floor === FLOORS - 2) return 2;
  return 2 + (random() < 0.45 ? 1 : 0);
}

/** Build one map: floors of nodes with layout x in [0,1] and upward edges to the next floor. */
export function generateMap(random) {
  const floors = [];
  for (let f = 0; f < FLOORS; f += 1) {
    const count = countForFloor(f, random);
    const nodes = [];
    for (let c = 0; c < count; c += 1) {
      const x = count === 1 ? 0.5 : 0.14 + (0.72 * c) / (count - 1);
      nodes.push({ floor: f, col: c, x, type: typeForFloor(f, random), edges: [] });
    }
    floors.push(nodes);
  }
  for (let f = 0; f < FLOORS - 1; f += 1) {
    const cur = floors[f];
    const next = floors[f + 1];
    for (const node of cur) {
      // Link to the nearest node above, and sometimes the one next to it, so paths can merge.
      const sorted = next.slice().sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      node.edges.push(sorted[0].col);
      if (sorted[1] && random() < 0.55) node.edges.push(sorted[1].col);
    }
    // Every node above must be reachable: link it from its nearest node below if nothing reaches it.
    for (const up of next) {
      const reached = cur.some((n) => n.edges.includes(up.col));
      if (!reached) {
        const from = cur.slice().sort((a, b) => Math.abs(a.x - up.x) - Math.abs(b.x - up.x))[0];
        from.edges.push(up.col);
      }
    }
  }
  return floors;
}

/** A new run: the starting deck, full health, gold, and a fresh map. depth -1 means not yet on it. */
export function createRun(random) {
  return {
    random,
    deck: createDeck(STARTER_DECK),
    hp: RUN.startHp,
    maxHp: RUN.startHp,
    gold: 40,
    map: generateMap(random),
    depth: -1,
    nodeIndex: -1,
    path: [],
    screen: 'title',
    rewardChoices: [],
    lastRoom: null,
  };
}

/** The nodes the traveller may step to next from where they stand. */
export function nextOptions(run) {
  const floor = run.depth + 1;
  if (floor >= run.map.length) return [];
  const nodes = run.map[floor];
  if (run.depth < 0) return nodes.map((n) => ({ node: n, index: n.col }));
  const from = run.map[run.depth][run.nodeIndex];
  return nodes.filter((n) => from.edges.includes(n.col)).map((n) => ({ node: n, index: n.col }));
}

/** Step to a node on the next floor, mark the path, and return its room type. */
export function stepTo(run, index) {
  run.depth += 1;
  run.nodeIndex = index;
  const node = run.map[run.depth][index];
  run.path.push({ floor: run.depth, col: index });
  run.lastRoom = node.type;
  return node.type;
}

/** The enemies a room sends at the traveller. */
export function roomEnemies(run, type) {
  if (type === 'boss') return ['ashen_warden'];
  if (type === 'elite') return ['molten_sentinel'];
  const pool = ['ash_wisp', 'cinder_hound'];
  if (run.depth >= 2) pool.push('ember_wraith');
  if (run.depth >= 3) pool.push('slag_golem');
  const count = run.depth >= 4 && run.random() < 0.5 ? 2 : run.random() < 0.3 ? 2 : 1;
  const out = [];
  for (let i = 0; i < count; i += 1) out.push(pool[Math.floor(run.random() * pool.length)]);
  return out;
}

/** What a rest site does to the traveller: she recovers a third of her health. */
export function restHeal(run) {
  const healed = Math.min(run.maxHp, run.hp + Math.round(run.maxHp * 0.32));
  const gained = healed - run.hp;
  run.hp = healed;
  return gained;
}

/** A reward after a battle or a treasure: three cards to choose from. */
export function offerRewards(run) {
  run.rewardChoices = rollRewards(run.random);
  return run.rewardChoices;
}

export function takeReward(run, index) {
  const card = run.rewardChoices[index];
  if (card) run.deck.push(card);
  run.rewardChoices = [];
  return card;
}

export { ROOM };
