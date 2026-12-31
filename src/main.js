import { BEST_KEY, MAX_FRAME, SEED_DEFAULT, STEP } from './config.js';
import { chooseShot } from './ai.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createRandom } from './random.js';
import {
  createRenderer, SCREEN_GAMEOVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_SUMMARY, SCREEN_TITLE,
} from './render.js';
import { stageShot } from './shots.js';
import { createWorld } from './world.js';

const params = new URLSearchParams(window.location.search);
const parsedSeed = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(parsedSeed) ? parsedSeed : SEED_DEFAULT;
const random = createRandom(seed);
const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(random);
const renderer = createRenderer(canvas);
const stageName = params.get('shot');

function readBest() {
  try {
    return Number.parseInt(localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(score) {
  try {
    localStorage.setItem(BEST_KEY, String(score));
  } catch {
    // The game remains playable when browser storage is disabled.
  }
}

function announce(message) {
  status.textContent = message;
}

function stageScreenshot(name) {
  const scene = stageShot(name, world, random);
  let paintCount = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, null, scene);
    paintCount += 1;
    if (paintCount < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, renderer.toWorld);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let aiDelay = 0;
  let lastTime = performance.now();

  function beginGame() {
    world.newGame();
    screen = SCREEN_PLAY;
    accumulator = 0;
    aiDelay = 0;
    announce('End 1. You have the first delivery.');
  }

  function endGame() {
    if (world.state.phase === 'gameover') {
      screen = SCREEN_GAMEOVER;
      const score = Math.max(world.state.total.yellow, world.state.total.red);
      if (score > best) {
        best = score;
        saveBest(best);
      }
      announce(`Game over. Yellow ${world.state.total.yellow}, red ${world.state.total.red}.`);
    }
  }

  function handleActions(actions) {
    if (actions & ACTION_RESTART) {
      beginGame();
      return;
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Resumed.');
      }
    }
    if (!(actions & ACTION_CONFIRM)) return;
    if (screen === SCREEN_TITLE || screen === SCREEN_GAMEOVER) beginGame();
    else if (screen === SCREEN_SUMMARY) {
      world.continueAfterSummary();
      screen = world.state.phase === 'gameover' ? SCREEN_GAMEOVER : SCREEN_PLAY;
      aiDelay = 0;
      if (screen === SCREEN_GAMEOVER) endGame();
      else announce(`End ${world.state.end}. Hammer: ${world.state.hammer}.`);
    } else if (screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Resumed.');
    }
  }

  function performPlayerThrow(throwRequest) {
    if (!throwRequest || screen !== SCREEN_PLAY || world.state.current !== 'yellow'
      || world.state.activeStone || world.state.phase !== 'play') return;
    if (world.throwStone('yellow', throwRequest.aim, throwRequest.weight, throwRequest.rotation, 'DRAW TO BUTTON')) {
      announce(`Yellow stone ${world.state.thrown.yellow} is in play.`);
    }
  }

  function updateAi(dt) {
    const state = world.state;
    if (screen !== SCREEN_PLAY || state.phase !== 'play' || state.current !== 'red' || state.activeStone) {
      aiDelay = 0;
      return;
    }
    if (!state.aiPlan) {
      state.aiPlan = chooseShot(state, random);
      aiDelay = 0.8;
      announce(`Red is lining up a ${state.aiPlan.label.toLowerCase()}.`);
      return;
    }
    aiDelay -= dt;
    if (aiDelay <= 0) {
      const plan = state.aiPlan;
      world.throwStone('red', { x: plan.x, y: plan.y }, plan.weight, plan.rotation, plan.label);
      announce(`Red throws ${plan.label.toLowerCase()}.`);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const elapsed = Math.min((now - lastTime) / 1000, MAX_FRAME);
    lastTime = now;
    const previousScreen = screen;
    const actions = input.takeActions();
    handleActions(actions);
    input.steer(elapsed);

    if (screen === SCREEN_PLAY) {
      const request = input.takeThrow();
      if (previousScreen === SCREEN_PLAY) performPlayerThrow(request);
      if (world.state.activeStone?.team === 'yellow') world.setSweep(input.sweeping());
      updateAi(elapsed);
      accumulator += elapsed;
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        world.step(STEP);
        accumulator -= STEP;
        if (world.state.phase === 'summary') {
          screen = SCREEN_SUMMARY;
          announce(world.state.lastResult);
          accumulator = 0;
        } else if (world.state.phase === 'gameover') {
          endGame();
        }
      }
    } else {
      accumulator = 0;
      input.takeThrow();
    }

    renderer.draw(world.state, screen, input);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused while the tab was hidden.');
    }
  });
  announce('House Call. Press Enter to start.');
  requestAnimationFrame(frame);
}

if (stageName) stageScreenshot(stageName);
else runGame();
