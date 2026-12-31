import { SCREEN_PLAY, SCREEN_SUMMARY, SCREEN_TITLE } from './render.js';

function stone(team, index, x, y, random) {
  const jitter = () => (random() - 0.5) * 2.4;
  return {
    team, index, x: x + jitter(), y: y + jitter(), vx: 0, vy: 0,
    rotation: 0, moving: false, active: true, swept: false,
    passedFarHog: true, releasedLegal: true,
  };
}

function houseStones(random, count = 5) {
  const positions = [
    ['yellow', 0, 620, 167], ['red', 0, 653, 180], ['yellow', 1, 675, 207],
    ['red', 1, 609, 211], ['yellow', 2, 643, 231], ['red', 2, 680, 153],
  ];
  return positions.slice(0, count).map(([team, index, x, y]) => stone(team, index, x, y, random));
}

export function stageShot(name, world, random) {
  if (name === 'play') {
    const stones = houseStones(random, 5);
    const activeStone = {
      ...stone('yellow', 3, 637, 362, random),
      vx: 3.2, vy: -71, rotation: 0.7, moving: true, swept: true, passedFarHog: true,
    };
    stones.push(activeStone);
    const brush = [];
    for (let index = 0; index < 38; index += 1) {
      brush.push({
        x: 637 + (random() - 0.5) * 39,
        y: 321 + index * 0.6 + (random() - 0.5) * 7,
        angle: (random() - 0.5) * 0.55,
        life: 0.8 + random() * 0.2,
        size: 12 + random() * 18,
      });
    }
    world.loadStage({
      end: 3, phase: 'play', stones,
      thrown: { yellow: 4, red: 3 },
      scores: { yellow: [1, 0, 0, 0], red: [0, 2, 0, 0] },
      total: { yellow: 1, red: 2 },
      hammer: 'yellow', current: 'yellow', turn: 8,
      activeStone, sweepHeld: true, brush,
      lastShot: 'DRAW TO BUTTON', lastResult: null,
      endWinner: null, endPoints: 0, winner: null,
      aiPlan: { label: 'DRAW TO BUTTON' }, animationTime: 9.5, flash: 0,
    });
    return { screen: SCREEN_PLAY, aim: { x: 648, y: 184 }, weight: 0.47, rotation: 1 };
  }

  if (name === 'end') {
    world.loadStage({
      end: 3, phase: 'summary', stones: houseStones(random, 6),
      thrown: { yellow: 8, red: 8 },
      scores: { yellow: [1, 0, 2, 0], red: [0, 2, 0, 0] },
      total: { yellow: 3, red: 2 },
      hammer: 'red', current: 'yellow', turn: 16,
      activeStone: null, sweepHeld: false, brush: [],
      lastShot: 'HIT & ROLL', lastResult: 'YELLOW SCORES 2',
      endWinner: 'yellow', endPoints: 2, winner: null,
      aiPlan: null, animationTime: 18.2, flash: 0,
    });
    return { screen: SCREEN_SUMMARY };
  }

  world.loadStage({
    end: 1, phase: 'title', stones: [],
    thrown: { yellow: 0, red: 0 },
    scores: { yellow: [0, 0, 0, 0], red: [0, 0, 0, 0] },
    total: { yellow: 0, red: 0 },
    hammer: 'red', current: 'yellow', turn: 1,
    activeStone: null, sweepHeld: false, brush: [],
    lastShot: 'DRAW TO BUTTON', lastResult: null,
    endWinner: null, endPoints: 0, winner: null, aiPlan: null,
    animationTime: 4, flash: 0,
  });
  return { screen: SCREEN_TITLE };
}
