// Boot, input handling and the one animation loop. The game moves through screens: title, the map,
// a battle, a card reward, the deck view and the end. Interactions are resolved on click or key,
// not per-frame, so the loop only repaints (for the pulsing prompt and the idle enemy motion).
//
// ?seed=N fixes the map. ?shot=cover|map|reward|victory (with &seed=N) stages a deterministic
// scene instead of playing, paints it twice and sets window.__shotReady for the screenshotter.
import { BEST_KEY, CARD, FIELD, LAYOUT } from './config.js';
import { createRandom } from './random.js';
import { createRun, nextOptions, stepTo, roomEnemies, restHeal, offerRewards, takeReward } from './map.js';
import { createCombat, playCard, endTurn } from './combat.js';
import { createInput, ACTION_BACK, ACTION_CONFIRM, ACTION_END_TURN, ACTION_TOGGLE_DECK } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}
function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    /* storage may be off; the best then lasts this visit */
  }
}

// ---- hit-testing geometry, kept in step with render.js ----

function handCardRect(index, count) {
  const totalW = count * CARD.w + (count - 1) * CARD.gap;
  const startX = FIELD.width / 2 - totalW / 2;
  return { x: startX + index * (CARD.w + CARD.gap), y: LAYOUT.handY, w: CARD.w, h: CARD.h };
}
function endTurnRect() {
  return { ...LAYOUT.endTurn };
}
function mapNodePos(node, run) {
  const left = 150;
  const right = FIELD.width - 150;
  const bottom = 648;
  const top = 118;
  const floorH = (bottom - top) / (run.map.length - 1);
  return { x: left + node.x * (right - left), y: bottom - node.floor * floorH };
}
function rewardRect(index) {
  const totalW = 3 * 190 + 2 * 40;
  const startX = FIELD.width / 2 - totalW / 2;
  return { x: startX + index * 230, y: 250, w: 190, h: 262 };
}
function inside(p, r) {
  return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
}

// ---- the interactive game ----

function runInteractive(seed) {
  const state = {
    screen: 'title',
    run: createRun(createRandom(seed)),
    combat: null,
    message: '',
    showDeck: false,
    endWon: false,
    victoryPending: false,
    rewardFrom: 'combat',
  };
  const input = createInput(canvas);

  function announce(msg) {
    status.textContent = msg;
  }

  function enterMap() {
    state.screen = 'map';
    state.message = '';
    announce('The map. Choose a path upward.');
  }

  function startCombat(type) {
    state.combat = createCombat(state.run.random, state.run.deck, roomEnemies(state.run, type), {
      hp: state.run.hp,
      maxHp: state.run.maxHp,
    });
    state.victoryPending = type === 'boss';
    state.screen = 'combat';
    announce(`A battle begins. ${state.combat.player.hp} health.`);
  }

  function chooseOption(opt) {
    const type = stepTo(state.run, opt.index);
    if (type === 'combat' || type === 'elite' || type === 'boss') {
      startCombat(type);
    } else if (type === 'rest') {
      const gained = restHeal(state.run);
      state.message = `The campfire restores ${gained} HP.`;
      state.screen = 'map';
      announce(state.message);
    } else if (type === 'treasure') {
      state.run.gold += 30;
      offerRewards(state.run);
      state.rewardFrom = 'treasure';
      state.screen = 'reward';
      announce('A treasure chest. Choose a card.');
    } else {
      // an unknown room: a shrine that either heals or pays
      if (state.run.random() < 0.5) {
        const gained = restHeal(state.run);
        state.message = `A quiet shrine restores ${gained} HP.`;
        state.screen = 'map';
        announce(state.message);
      } else {
        state.run.gold += 25;
        offerRewards(state.run);
        state.rewardFrom = 'event';
        state.screen = 'reward';
        announce('A wandering merchant. Choose a card.');
      }
    }
  }

  function onCombatWon() {
    state.run.hp = state.combat.player.hp;
    state.run.gold += 18 + state.run.depth * 3;
    offerRewards(state.run);
    state.rewardFrom = 'combat';
    state.screen = 'reward';
    announce('Victory. Choose a card.');
  }

  function onCombatLost() {
    state.run.hp = 0;
    state.endWon = false;
    saveBest(Math.max(readBest(), state.run.depth + 1));
    state.screen = 'end';
    announce('You have fallen.');
  }

  function afterReward() {
    if (state.victoryPending) {
      state.victoryPending = false;
      state.endWon = true;
      saveBest(Math.max(readBest(), state.run.depth + 1));
      state.screen = 'end';
      announce('The Spire is conquered.');
    } else {
      state.screen = 'map';
    }
  }

  function selectReward(index) {
    if (index >= 0 && index < state.run.rewardChoices.length) takeReward(state.run, index);
    else state.run.rewardChoices = [];
    afterReward();
  }

  function firstAliveIndex() {
    return state.combat.enemies.findIndex((e) => e.alive);
  }

  function doEndTurn() {
    if (!state.combat || state.combat.phase !== 'player') return;
    endTurn(state.combat);
    if (state.combat.phase === 'lost') onCombatLost();
    else if (state.combat.phase === 'won') onCombatWon();
  }

  function playHandCard(index) {
    if (!state.combat || state.combat.phase !== 'player') return;
    const target = firstAliveIndex();
    if (target < 0) return;
    const ok = playCard(state.combat, index, target);
    if (!ok) return;
    if (state.combat.phase === 'won') onCombatWon();
    else if (state.combat.phase === 'lost') onCombatLost();
  }

  function clickMap(p) {
    const options = nextOptions(state.run);
    for (const opt of options) {
      const pos = mapNodePos(opt.node, state.run);
      const r = opt.node.type === 'boss' ? 30 : 24;
      if ((p.x - pos.x) ** 2 + (p.y - pos.y) ** 2 <= (r + 6) ** 2) {
        chooseOption(opt);
        return;
      }
    }
  }

  function clickCombat(p) {
    if (inside(p, endTurnRect())) {
      doEndTurn();
      return;
    }
    const hand = state.combat.hand;
    for (let i = 0; i < hand.length; i += 1) {
      if (inside(p, handCardRect(i, hand.length))) {
        playHandCard(i);
        return;
      }
    }
  }

  function clickReward(p) {
    for (let i = 0; i < state.run.rewardChoices.length; i += 1) {
      if (inside(p, rewardRect(i))) {
        selectReward(i);
        return;
      }
    }
  }

  function handleClick(click) {
    const p = renderer.toField(click.clientX, click.clientY);
    if (state.showDeck) {
      state.showDeck = false;
      return;
    }
    if (state.screen === 'title') enterMap();
    else if (state.screen === 'map') clickMap(p);
    else if (state.screen === 'combat') clickCombat(p);
    else if (state.screen === 'reward') clickReward(p);
    else if (state.screen === 'end') {
      state.run = createRun(createRandom((seedParam + 1) * 7919 || Date.now()));
      state.endWon = false;
      enterMap();
    }
  }

  function handleKeys() {
    const actions = input.takeActions();
    const digit = input.takeDigit();
    if (actions & ACTION_TOGGLE_DECK) {
      if (state.screen === 'combat' || state.screen === 'map') state.showDeck = !state.showDeck;
      return;
    }
    if (actions & ACTION_BACK && state.showDeck) {
      state.showDeck = false;
      return;
    }
    if (digit && state.screen === 'combat') { playHandCard(digit - 1); return; }
    if (digit && state.screen === 'reward') { selectReward(digit - 1); return; }
    if (actions & ACTION_END_TURN && state.screen === 'combat') { doEndTurn(); return; }
    if (actions & ACTION_CONFIRM) {
      if (state.screen === 'title') enterMap();
      else if (state.screen === 'end') {
        state.run = createRun(createRandom((seedParam + 1) * 7919 || Date.now()));
        state.endWon = false;
        enterMap();
      } else if (state.screen === 'reward') selectReward(-1);
    }
  }

  function currentView() {
    return {
      screen: state.screen,
      run: state.run,
      combat: state.combat,
      message: state.combat && state.screen === 'combat' ? state.combat.message : state.message,
      best: readBest(),
      won: state.endWon,
      victory: state.victoryPending,
    };
  }

  function frame() {
    requestAnimationFrame(frame);
    let click;
    while ((click = input.takeClick())) handleClick(click);
    handleKeys();
    if (state.showDeck) renderer.draw({ screen: 'deck', run: state.run });
    else renderer.draw(currentView());
  }

  announce('Emberdeck. Press Space or click to begin.');
  requestAnimationFrame(frame);
}

function runShot(name) {
  const seed = Number.isInteger(seedParam) ? seedParam : 1;
  const scene = stageShot(name, seed);
  let painted = 0;
  function paint() {
    renderer.draw(scene.view);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

const initialSeed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);
if (shot) runShot(shot);
else runInteractive(initialSeed);
