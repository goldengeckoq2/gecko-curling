import { PHYSICS, SHEET, STONE_RADIUS, STONES_PER_TEAM } from './config.js';

function makeStone(team, index, x, y) {
  return {
    team, index, x, y, vx: 0, vy: 0, rotation: 0, moving: false,
    active: true, swept: false, passedFarHog: false, releasedLegal: true,
  };
}

function distanceToButton(stone) {
  return Math.hypot(stone.x - SHEET.centerX, stone.y - SHEET.buttonY);
}

function inHouse(stone) {
  return stone.active && distanceToButton(stone) <= SHEET.house12;
}

export function createWorld(random) {
  const state = {
    end: 1, phase: 'title', stones: [],
    thrown: { yellow: 0, red: 0 },
    scores: { yellow: [0, 0, 0, 0], red: [0, 0, 0, 0] },
    total: { yellow: 0, red: 0 },
    hammer: 'red', current: 'yellow', turn: 1,
    activeStone: null, sweepHeld: false, brush: [],
    lastShot: 'DRAW TO BUTTON', lastResult: null,
    endWinner: null, endPoints: 0, winner: null, aiPlan: null,
    animationTime: 0, flash: 0,
  };

  function resetEndState() {
    state.stones = [];
    state.thrown = { yellow: 0, red: 0 };
    state.current = state.hammer === 'yellow' ? 'red' : 'yellow';
    state.turn = 1;
    state.activeStone = null;
    state.sweepHeld = false;
    state.brush = [];
    state.lastShot = 'DRAW TO BUTTON';
    state.lastResult = null;
    state.endWinner = null;
    state.endPoints = 0;
    state.aiPlan = null;
  }

  function newGame() {
    state.end = 1;
    state.phase = 'play';
    state.scores = { yellow: [0, 0, 0, 0], red: [0, 0, 0, 0] };
    state.total = { yellow: 0, red: 0 };
    state.hammer = 'red';
    state.winner = null;
    state.animationTime = 0;
    state.flash = 0;
    resetEndState();
  }

  function resetToTitle() {
    newGame();
    state.phase = 'title';
  }

  function remaining(team) {
    return Math.max(0, STONES_PER_TEAM - state.thrown[team]);
  }

  function finishEnd() {
    const stones = state.stones.filter(inHouse);
    const yellow = stones.filter((stone) => stone.team === 'yellow')
      .sort((a, b) => distanceToButton(a) - distanceToButton(b));
    const red = stones.filter((stone) => stone.team === 'red')
      .sort((a, b) => distanceToButton(a) - distanceToButton(b));
    let points = 0;
    let scoringTeam = null;
    if (yellow.length && (!red.length || distanceToButton(yellow[0]) < distanceToButton(red[0]))) {
      scoringTeam = 'yellow';
      points = yellow.filter((stone) => !red.length || distanceToButton(stone) < distanceToButton(red[0])).length;
    } else if (red.length) {
      scoringTeam = 'red';
      points = red.filter((stone) => !yellow.length || distanceToButton(stone) < distanceToButton(yellow[0])).length;
    }
    if (scoringTeam) {
      state.scores[scoringTeam][state.end - 1] = points;
      state.total[scoringTeam] += points;
      state.hammer = scoringTeam === 'yellow' ? 'red' : 'yellow';
    } else {
      state.scores.yellow[state.end - 1] = 0;
      state.scores.red[state.end - 1] = 0;
    }
    state.endWinner = scoringTeam;
    state.endPoints = points;
    state.lastResult = scoringTeam
      ? `${scoringTeam === 'yellow' ? 'YELLOW' : 'RED'} SCORES ${points}`
      : 'BLANK END · HAMMER STAYS';
    state.phase = 'summary';
  }

  function settleTurn() {
    if (state.activeStone) {
      const stone = state.activeStone;
      state.activeStone = null;
      if (!stone.releasedLegal || !stone.passedFarHog
        || stone.y - STONE_RADIUS < SHEET.backLine) stone.active = false;
    }
    if (state.stones.some((stone) => stone.active && stone.moving)) return;
    state.sweepHeld = false;
    if (remaining('yellow') === 0 && remaining('red') === 0) {
      finishEnd();
      return;
    }
    state.current = state.current === 'yellow' ? 'red' : 'yellow';
    state.turn += 1;
    state.aiPlan = null;
  }

  function throwStone(team, aim, weight, rotation, label) {
    if (state.phase !== 'play' || state.current !== team || remaining(team) <= 0 || state.activeStone) return false;
    const stone = makeStone(team, state.thrown[team], SHEET.centerX, SHEET.hackY);
    const dx = aim.x - stone.x;
    const dy = aim.y - stone.y;
    const length = Math.max(1, Math.hypot(dx, dy));
    const speed = 83 + Math.max(0, Math.min(1, weight)) * 125;
    stone.vx = (dx / length) * speed;
    stone.vy = (dy / length) * speed;
    stone.rotation = Math.max(-1, Math.min(1, rotation));
    stone.releasedLegal = stone.y + STONE_RADIUS < SHEET.nearHog;
    stone.moving = true;
    state.stones.push(stone);
    state.thrown[team] += 1;
    state.activeStone = stone;
    state.lastShot = label || (team === 'yellow' ? 'DRAW TO BUTTON' : 'AI DRAW');
    state.sweepHeld = false;
    return true;
  }

  function addBrush(stone) {
    const ahead = stone.y - STONE_RADIUS - 12;
    for (let index = 0; index < 3; index += 1) {
      state.brush.push({
        x: stone.x + (random() - 0.5) * 31,
        y: ahead + (random() - 0.5) * 16,
        angle: (random() - 0.5) * 0.55,
        life: 0.62 + random() * 0.4,
        size: 12 + random() * 17,
      });
    }
    if (state.brush.length > 200) state.brush.splice(0, state.brush.length - 200);
  }

  function stepStone(stone, dt) {
    if (!stone.active || !stone.moving) return;
    const speed = Math.hypot(stone.vx, stone.vy);
    if (speed < PHYSICS.stopSpeed) {
      stone.vx = 0;
      stone.vy = 0;
      stone.moving = false;
      return;
    }
    const sweeping = state.sweepHeld && stone === state.activeStone && stone.team === 'yellow';
    const friction = PHYSICS.friction * (sweeping ? 0.25 : 1);
    const curlScale = sweeping ? 0.17 : 1;
    const curl = PHYSICS.curl * curlScale * stone.rotation
      * Math.min(2.2, PHYSICS.minimumCurlSpeed / Math.max(speed, 1));
    const oldVx = stone.vx;
    const oldVy = stone.vy;
    stone.vx += (-oldVy / speed) * curl * dt;
    stone.vy += (oldVx / speed) * curl * dt;
    const updatedSpeed = Math.hypot(stone.vx, stone.vy);
    if (updatedSpeed > 0) {
      const loss = Math.min(updatedSpeed, friction * dt);
      stone.vx *= (updatedSpeed - loss) / updatedSpeed;
      stone.vy *= (updatedSpeed - loss) / updatedSpeed;
    }
    stone.x += stone.vx * dt;
    stone.y += stone.vy * dt;
    if (stone.y + STONE_RADIUS < SHEET.farHog) stone.passedFarHog = true;
    if (stone.x - STONE_RADIUS < SHEET.left) {
      stone.x = SHEET.left + STONE_RADIUS;
      stone.vx = Math.abs(stone.vx) * PHYSICS.sideBounce;
    } else if (stone.x + STONE_RADIUS > SHEET.right) {
      stone.x = SHEET.right - STONE_RADIUS;
      stone.vx = -Math.abs(stone.vx) * PHYSICS.sideBounce;
    }
    if (stone.y - STONE_RADIUS < SHEET.backLine) {
      stone.y = SHEET.backLine + STONE_RADIUS;
      stone.vy = Math.abs(stone.vy) * PHYSICS.backBounce;
      stone.active = false;
      stone.moving = false;
    }
    if (stone.y + STONE_RADIUS > SHEET.bottom) {
      stone.y = SHEET.bottom - STONE_RADIUS;
      stone.vy = -Math.abs(stone.vy) * PHYSICS.backBounce;
    }
    stone.swept = sweeping;
    if (sweeping) addBrush(stone);
  }

  function collideStones() {
    const stones = state.stones;
    for (let first = 0; first < stones.length; first += 1) {
      const a = stones[first];
      if (!a.active) continue;
      for (let second = first + 1; second < stones.length; second += 1) {
        const b = stones[second];
        if (!b.active) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const distance = Math.hypot(dx, dy);
        const diameter = STONE_RADIUS * 2;
        if (distance >= diameter) continue;
        const nx = distance === 0 ? 1 : dx / distance;
        const ny = distance === 0 ? 0 : dy / distance;
        const overlap = (diameter - distance) / 2;
        a.x -= nx * overlap;
        a.y -= ny * overlap;
        b.x += nx * overlap;
        b.y += ny * overlap;
        const relative = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (relative < 0) {
          const impulse = -(1 + PHYSICS.stoneRestitution) * relative / 2;
          a.vx -= impulse * nx;
          a.vy -= impulse * ny;
          b.vx += impulse * nx;
          b.vy += impulse * ny;
          if (Math.hypot(a.vx, a.vy) > PHYSICS.stopSpeed) a.moving = true;
          if (Math.hypot(b.vx, b.vy) > PHYSICS.stopSpeed) b.moving = true;
        }
      }
    }
  }

  function step(dt) {
    state.animationTime += dt;
    state.flash = Math.max(0, state.flash - dt);
    for (let index = state.brush.length - 1; index >= 0; index -= 1) {
      state.brush[index].life -= dt;
      if (state.brush[index].life <= 0) state.brush.splice(index, 1);
    }
    for (const stone of state.stones) stepStone(stone, dt);
    collideStones();
    if (state.activeStone && !state.stones.some((stone) => stone.active && stone.moving)) settleTurn();
  }

  function continueAfterSummary() {
    if (state.phase !== 'summary') return;
    if (state.end >= END_COUNT) {
      state.phase = 'gameover';
      state.winner = state.total.yellow > state.total.red
        ? 'yellow'
        : state.total.red > state.total.yellow ? 'red' : 'tie';
    } else {
      state.end += 1;
      state.phase = 'play';
      resetEndState();
    }
  }

  function setSweep(held) {
    state.sweepHeld = Boolean(held);
  }

  function loadStage(data) {
    Object.assign(state, data);
  }

  resetToTitle();
  return {
    state, newGame, resetToTitle, step, throwStone, continueAfterSummary, setSweep,
    remaining, distanceToButton, inHouse, loadStage,
  };
}
