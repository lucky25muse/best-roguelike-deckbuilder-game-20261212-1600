// Every enemy in Emberdeck and how it telegraphs its next move. An enemy's intent is public: the
// renderer shows it above the enemy before the hit lands, which is what makes the fight a plan.
// Each enemy cycles a fixed pattern of intents, so a seed always gives the same fight.

/**
 * Intent shapes the combat engine and renderer understand:
 *   { type:'attack',  value, hits }        — hits the player for value, `hits` times
 *   { type:'block',   value }              — gains value block
 *   { type:'buff',    strength }           — gains strength
 *   { type:'debuff',  status, value }      — applies weak or vulnerable to the player
 *   { type:'defend_attack', value, block } — gains block and then hits for value
 */
export const ENEMIES = {
  ash_wisp: {
    id: 'ash_wisp', name: 'Ash Wisp', art: 'wisp', tier: 'normal', hp: [16, 22],
    pattern: [
      { type: 'attack', value: 6, hits: 1 },
      { type: 'attack', value: 4, hits: 1 },
    ],
  },
  cinder_hound: {
    id: 'cinder_hound', name: 'Cinder Hound', art: 'hound', tier: 'normal', hp: [24, 30],
    pattern: [
      { type: 'attack', value: 5, hits: 2 },
      { type: 'buff', strength: 2 },
      { type: 'attack', value: 7, hits: 1 },
    ],
  },
  slag_golem: {
    id: 'slag_golem', name: 'Slag Golem', art: 'golem', tier: 'normal', hp: [42, 52],
    pattern: [
      { type: 'block', value: 9 },
      { type: 'attack', value: 12, hits: 1 },
    ],
  },
  ember_wraith: {
    id: 'ember_wraith', name: 'Ember Wraith', art: 'wraith', tier: 'normal', hp: [26, 34],
    pattern: [
      { type: 'debuff', status: 'weak', value: 2 },
      { type: 'attack', value: 8, hits: 1 },
      { type: 'attack', value: 5, hits: 2 },
    ],
  },
  molten_sentinel: {
    id: 'molten_sentinel', name: 'Molten Sentinel', art: 'sentinel', tier: 'elite', hp: [58, 66],
    pattern: [
      { type: 'attack', value: 10, hits: 1 },
      { type: 'defend_attack', block: 10, value: 6 },
      { type: 'buff', strength: 3 },
    ],
  },
  ashen_warden: {
    id: 'ashen_warden', name: 'The Ashen Warden', art: 'warden', tier: 'boss', hp: [94, 94],
    pattern: [
      { type: 'attack', value: 12, hits: 1 },
      { type: 'defend_attack', block: 12, value: 8 },
      { type: 'debuff', status: 'vulnerable', value: 2 },
      { type: 'attack', value: 16, hits: 1 },
    ],
  },
};

let nextEnemySeq = 0;

/** A live enemy from a template. hp is rolled once; intent starts at the head of its pattern. */
export function createEnemy(templateId, random, hpBonus = 0) {
  const t = ENEMIES[templateId];
  if (!t) throw new Error(`unknown enemy ${templateId}`);
  const hp = t.hp[0] + Math.floor(random() * (t.hp[1] - t.hp[0] + 1)) + hpBonus;
  return {
    seq: nextEnemySeq++,
    id: t.id,
    name: t.name,
    art: t.art,
    tier: t.tier,
    hp,
    maxHp: hp,
    block: 0,
    ember: 0,
    vulnerable: 0,
    weak: 0,
    strength: 0,
    alive: true,
    patternIndex: 0,
    intent: t.pattern[0],
  };
}

/** Advance to the enemy's next intent and return it (called after the enemy has acted). */
export function advanceIntent(enemy) {
  const t = ENEMIES[enemy.id];
  enemy.patternIndex = (enemy.patternIndex + 1) % t.pattern.length;
  enemy.intent = t.pattern[enemy.patternIndex];
  return enemy.intent;
}

/** The normal enemies that can guard a plain room at a given floor (deeper floors bring tougher ones). */
export function rollEncounter(random, floor) {
  const pool = ['ash_wisp', 'cinder_hound'];
  if (floor >= 2) pool.push('ember_wraith');
  if (floor >= 3) pool.push('slag_golem');
  const count = floor >= 5 && random() < 0.5 ? 2 : random() < 0.35 ? 2 : 1;
  const out = [];
  for (let i = 0; i < count; i += 1) {
    out.push(pool[Math.floor(random() * pool.length)]);
  }
  if (out.length === 0) out.push('ash_wisp');
  return out;
}
