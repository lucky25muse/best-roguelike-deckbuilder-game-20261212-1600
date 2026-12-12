// Every card in Emberdeck: its name, kind, cost, rules text and the effects the combat engine
// resolves. A card template is data only; createCard() gives a playable copy with its own id.
// Effects are a small list of typed steps (damage, block, ember, ...) so combat.js stays generic.

export const CARD_TYPE = { attack: 'attack', skill: 'skill', power: 'power', curse: 'curse' };

/** The starting deck: five Cinder Slashes and four Ash Guards, plus one Ember Jab. */
export const STARTER_DECK = [
  'cinder_slash', 'cinder_slash', 'cinder_slash', 'cinder_slash', 'cinder_slash',
  'ash_guard', 'ash_guard', 'ash_guard', 'ash_guard',
  'ember_jab',
];

/**
 * The library. Each entry:
 *   id, name, type, cost, rarity ('basic'|'common'|'uncommon'|'rare'),
 *   text  — the line drawn on the card,
 *   art   — which emblem the renderer draws ('slash','shield','flame','heart','bolt','skull','swirl','star'),
 *   effects — ordered steps combat.js applies to the chosen enemy or the player,
 *   exhaust — true if the card leaves play for the rest of the fight.
 */
export const CARDS = {
  cinder_slash: {
    id: 'cinder_slash', name: 'Cinder Slash', type: 'attack', cost: 1, rarity: 'basic',
    text: 'Deal 6 damage.', art: 'slash',
    effects: [{ kind: 'damage', amount: 6 }],
  },
  ash_guard: {
    id: 'ash_guard', name: 'Ash Guard', type: 'skill', cost: 1, rarity: 'basic',
    text: 'Gain 5 Block.', art: 'shield',
    effects: [{ kind: 'block', amount: 5 }],
  },
  ember_jab: {
    id: 'ember_jab', name: 'Ember Jab', type: 'attack', cost: 0, rarity: 'basic',
    text: 'Deal 3 damage.\nApply 2 Ember.', art: 'flame',
    effects: [{ kind: 'damage', amount: 3 }, { kind: 'ember', amount: 2 }],
  },
  flame_ward: {
    id: 'flame_ward', name: 'Flame Ward', type: 'skill', cost: 1, rarity: 'common',
    text: 'Gain 8 Block.', art: 'shield',
    effects: [{ kind: 'block', amount: 8 }],
  },
  smolder: {
    id: 'smolder', name: 'Smolder', type: 'attack', cost: 1, rarity: 'common',
    text: 'Deal 4 damage.\nApply 3 Ember.', art: 'flame',
    effects: [{ kind: 'damage', amount: 4 }, { kind: 'ember', amount: 3 }],
  },
  wildfire: {
    id: 'wildfire', name: 'Wildfire', type: 'attack', cost: 2, rarity: 'uncommon',
    text: 'Deal 8 damage to\nALL enemies.', art: 'swirl',
    effects: [{ kind: 'damage', amount: 8, target: 'all' }],
  },
  stoke: {
    id: 'stoke', name: 'Stoke', type: 'power', cost: 1, rarity: 'uncommon',
    text: 'Gain 2 Strength.', art: 'bolt',
    effects: [{ kind: 'strength', amount: 2 }],
  },
  feint: {
    id: 'feint', name: 'Feint', type: 'skill', cost: 1, rarity: 'common',
    text: 'Apply 2 Weak.\nDraw 1 card.', art: 'swirl',
    effects: [{ kind: 'weak', amount: 2 }, { kind: 'draw', amount: 1 }],
  },
  battle_trance: {
    id: 'battle_trance', name: 'Battle Trance', type: 'skill', cost: 0, rarity: 'uncommon',
    text: 'Draw 2 cards.', art: 'star',
    effects: [{ kind: 'draw', amount: 2 }],
  },
  cinderstorm: {
    id: 'cinderstorm', name: 'Cinderstorm', type: 'attack', cost: 2, rarity: 'rare',
    text: 'Deal 14 damage.\nApply 3 Ember.', art: 'flame',
    effects: [{ kind: 'damage', amount: 14 }, { kind: 'ember', amount: 3 }],
  },
  glass_cannon: {
    id: 'glass_cannon', name: 'Glass Cannon', type: 'attack', cost: 1, rarity: 'uncommon',
    text: 'Deal 12 damage.\nLose 3 HP.', art: 'slash',
    effects: [{ kind: 'damage', amount: 12 }, { kind: 'selfDamage', amount: 3 }],
  },
  second_wind: {
    id: 'second_wind', name: 'Second Wind', type: 'skill', cost: 1, rarity: 'uncommon',
    text: 'Heal 6 HP.\nExhaust.', art: 'heart',
    effects: [{ kind: 'heal', amount: 6 }], exhaust: true,
  },
  bulwark: {
    id: 'bulwark', name: 'Bulwark', type: 'skill', cost: 2, rarity: 'common',
    text: 'Gain 14 Block.', art: 'shield',
    effects: [{ kind: 'block', amount: 14 }],
  },
  scorch: {
    id: 'scorch', name: 'Scorch', type: 'attack', cost: 2, rarity: 'rare',
    text: 'Deal 18 damage.\nApply 2 Vulnerable.', art: 'skull',
    effects: [{ kind: 'damage', amount: 18 }, { kind: 'vulnerable', amount: 2 }],
  },
  quickdraw: {
    id: 'quickdraw', name: 'Quickdraw', type: 'skill', cost: 0, rarity: 'common',
    text: 'Draw 1 card.\nGain 1 Energy.\nExhaust.', art: 'bolt',
    effects: [{ kind: 'draw', amount: 1 }, { kind: 'energy', amount: 1 }], exhaust: true,
  },
  ashen_curse: {
    id: 'ashen_curse', name: 'Ashen Curse', type: 'curse', cost: 0, rarity: 'basic',
    text: 'Unplayable.', art: 'skull', unplayable: true,
    effects: [],
  },
};

/** Cards that can appear as a reward after a battle, by rarity. */
export const REWARD_POOL = {
  common: ['flame_ward', 'smolder', 'bulwark', 'quickdraw', 'feint'],
  uncommon: ['wildfire', 'stoke', 'battle_trance', 'glass_cannon', 'second_wind'],
  rare: ['cinderstorm', 'scorch'],
};

let nextCardId = 1;

/** A playable copy of a library card, with a unique id so the same card can appear twice. */
export function createCard(templateId) {
  const t = CARDS[templateId];
  if (!t) throw new Error(`unknown card ${templateId}`);
  return { ...t, uid: nextCardId++ };
}

export function createDeck(templateIds) {
  return templateIds.map(createCard);
}

/** Three cards to choose from after a battle: mostly common, sometimes uncommon, rarely a rare. */
export function rollRewards(random) {
  const pick = () => {
    const r = random();
    const pool = r < 0.12 ? REWARD_POOL.rare : r < 0.5 ? REWARD_POOL.uncommon : REWARD_POOL.common;
    return createCard(pool[Math.floor(random() * pool.length)]);
  };
  const out = [];
  const seen = new Set();
  while (out.length < 3) {
    const card = pick();
    if (seen.has(card.id)) continue;
    seen.add(card.id);
    out.push(card);
  }
  return out;
}
