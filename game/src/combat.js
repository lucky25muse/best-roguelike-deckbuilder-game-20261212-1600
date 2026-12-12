// The turn-based fight: draw a hand, spend energy to play cards, end the turn and let the enemies
// act on their telegraphed intents. Pure rules and state, no drawing and no browser, so the whole
// fight can be stepped by the interactive game and by the deterministic screenshot scenes alike.
import { RUN } from './config.js';
import { createEnemy, advanceIntent } from './enemies.js';

function shuffle(list, random) {
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

export function aliveEnemies(state) {
  return state.enemies.filter((e) => e.alive);
}

function playerDamage(state, enemy, base) {
  let amount = base + state.player.strength;
  if (state.player.weak > 0) amount = Math.floor(amount * 0.75);
  if (enemy.vulnerable > 0) amount = Math.floor(amount * 1.5);
  const absorbed = Math.min(enemy.block, amount);
  enemy.block -= absorbed;
  enemy.hp -= amount - absorbed;
  if (enemy.hp <= 0) {
    enemy.hp = 0;
    enemy.alive = false;
  }
  return amount;
}

function enemyDamage(state, enemy, base) {
  let amount = base + enemy.strength;
  if (enemy.weak > 0) amount = Math.floor(amount * 0.75);
  if (state.player.vulnerable > 0) amount = Math.floor(amount * 1.5);
  const absorbed = Math.min(state.player.block, amount);
  state.player.block -= absorbed;
  state.player.hp -= amount - absorbed;
  if (state.player.hp < 0) state.player.hp = 0;
  return amount;
}

export function drawCards(state, count) {
  for (let i = 0; i < count; i += 1) {
    if (state.drawPile.length === 0) {
      if (state.discard.length === 0) return;
      state.drawPile = shuffle(state.discard, state.random);
      state.discard = [];
    }
    if (state.hand.length >= 10) return;
    state.hand.push(state.drawPile.pop());
  }
}

function startPlayerTurn(state) {
  state.player.block = 0;
  state.player.energy = state.player.maxEnergy;
  if (state.player.weak > 0) state.player.weak -= 1;
  if (state.player.vulnerable > 0) state.player.vulnerable -= 1;
  state.turn += 1;
  drawCards(state, RUN.handSize);
  state.phase = 'player';
  state.message = `Turn ${state.turn}`;
}

function applyEffect(state, card, effect, targetIndex) {
  const targets = effect.target === 'all'
    ? aliveEnemies(state)
    : [state.enemies[targetIndex] && state.enemies[targetIndex].alive ? state.enemies[targetIndex] : aliveEnemies(state)[0]].filter(Boolean);
  switch (effect.kind) {
    case 'damage':
      for (const enemy of targets) playerDamage(state, enemy, effect.amount);
      break;
    case 'block':
      state.player.block += effect.amount;
      break;
    case 'ember':
      for (const enemy of targets) enemy.ember += effect.amount;
      break;
    case 'weak':
      for (const enemy of targets) enemy.weak += effect.amount;
      break;
    case 'vulnerable':
      for (const enemy of targets) enemy.vulnerable += effect.amount;
      break;
    case 'strength':
      state.player.strength += effect.amount;
      break;
    case 'draw':
      drawCards(state, effect.amount);
      break;
    case 'energy':
      state.player.energy += effect.amount;
      break;
    case 'heal':
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + effect.amount);
      break;
    case 'selfDamage':
      state.player.hp = Math.max(0, state.player.hp - effect.amount);
      break;
    default:
      break;
  }
}

/** Play the card at hand[index] on the enemy at targetIndex. Returns true when it was played. */
export function playCard(state, index, targetIndex) {
  if (state.phase !== 'player') return false;
  const card = state.hand[index];
  if (!card || card.unplayable || card.cost > state.player.energy) return false;
  state.player.energy -= card.cost;
  state.message = card.name;
  for (const effect of card.effects) applyEffect(state, card, effect, targetIndex);
  state.hand.splice(index, 1);
  if (card.exhaust) state.exhaust.push(card);
  else state.discard.push(card);
  if (aliveEnemies(state).length === 0) {
    state.phase = 'won';
    state.message = 'Victory';
  } else if (state.player.hp <= 0) {
    state.phase = 'lost';
  }
  return true;
}

/** End the player's turn: discard the hand, run every enemy's intent, then begin the next turn. */
export function endTurn(state) {
  if (state.phase !== 'player') return;
  state.discard.push(...state.hand);
  state.hand = [];
  state.phase = 'enemy';

  for (const enemy of state.enemies) {
    if (!enemy.alive) continue;
    enemy.block = 0;
    if (enemy.ember > 0) {
      enemy.hp -= enemy.ember;
      enemy.ember -= 1;
      if (enemy.hp <= 0) {
        enemy.hp = 0;
        enemy.alive = false;
        continue;
      }
    }
    const intent = enemy.intent;
    switch (intent.type) {
      case 'attack':
        for (let h = 0; h < (intent.hits || 1); h += 1) enemyDamage(state, enemy, intent.value);
        break;
      case 'block':
        enemy.block += intent.value;
        break;
      case 'buff':
        enemy.strength += intent.strength;
        break;
      case 'debuff':
        state.player[intent.status] = (state.player[intent.status] || 0) + intent.value;
        break;
      case 'defend_attack':
        enemy.block += intent.block;
        enemyDamage(state, enemy, intent.value);
        break;
      default:
        break;
    }
    if (state.player.hp <= 0) {
      state.player.hp = 0;
      state.phase = 'lost';
      return;
    }
  }

  for (const enemy of state.enemies) {
    if (!enemy.alive) continue;
    if (enemy.vulnerable > 0) enemy.vulnerable -= 1;
    if (enemy.weak > 0) enemy.weak -= 1;
    advanceIntent(enemy);
  }
  startPlayerTurn(state);
}

/**
 * A fresh fight. `deck` is the run deck (card instances, copied), `enemyIds` the foes. `hp`/`maxHp`
 * carry the run's health into the fight.
 */
export function createCombat(random, deck, enemyIds, { hp, maxHp, energy }) {
  const state = {
    random,
    player: { hp, maxHp, block: 0, strength: 0, weak: 0, vulnerable: 0, energy: 0, maxEnergy: energy ?? RUN.startEnergy },
    enemies: enemyIds.map((id) => createEnemy(id, random)),
    drawPile: shuffle(deck.map((c) => ({ ...c })), random),
    hand: [],
    discard: [],
    exhaust: [],
    turn: 0,
    phase: 'player',
    message: '',
  };
  startPlayerTurn(state);
  return state;
}
