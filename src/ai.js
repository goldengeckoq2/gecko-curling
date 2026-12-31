import { PHYSICS, SHEET } from './config.js';

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function drawPlan(random) {
  const x = SHEET.centerX + (random() - 0.5) * 22;
  const y = SHEET.buttonY + (random() - 0.5) * 18;
  return { label: 'DRAW TO BUTTON', x, y, rotation: random() < 0.5 ? -0.5 : 0.5 };
}

export function chooseShot(state, random) {
  const yellow = state.stones.filter((stone) => stone.active && stone.team === 'yellow');
  const red = state.stones.filter((stone) => stone.active && stone.team === 'red');
  const closestYellow = yellow.sort((a, b) => distance(a, { x: SHEET.centerX, y: SHEET.buttonY }) - distance(b, { x: SHEET.centerX, y: SHEET.buttonY }))[0];
  const closestRed = red.sort((a, b) => distance(a, { x: SHEET.centerX, y: SHEET.buttonY }) - distance(b, { x: SHEET.centerX, y: SHEET.buttonY }))[0];

  let plan;
  if (closestYellow && distance(closestYellow, { x: SHEET.centerX, y: SHEET.buttonY }) < 90) {
    if (distance(closestYellow, { x: SHEET.centerX, y: SHEET.buttonY }) < 35 && random() < 0.55) {
      plan = {
        label: 'FREEZE', x: closestYellow.x + (random() - 0.5) * 5,
        y: closestYellow.y + 32, rotation: random() < 0.5 ? -0.65 : 0.65,
      };
    } else {
      plan = {
        label: 'TAKEOUT', x: closestYellow.x + (random() - 0.5) * 4,
        y: closestYellow.y - 20, rotation: random() < 0.5 ? -0.8 : 0.8,
      };
    }
  } else if (closestRed && distance(closestRed, { x: SHEET.centerX, y: SHEET.buttonY }) < 58) {
    plan = {
      label: 'HIT & ROLL', x: closestRed.x + (random() - 0.5) * 14,
      y: closestRed.y - 30, rotation: random() < 0.5 ? -0.9 : 0.9,
    };
  } else if (state.thrown.red < 4 && state.thrown.yellow < 4 && !closestRed) {
    plan = {
      label: 'GUARD', x: SHEET.centerX + (random() - 0.5) * 28,
      y: SHEET.farHog - 25, rotation: random() < 0.5 ? -0.6 : 0.6,
    };
  } else {
    plan = drawPlan(random);
  }

  const noise = plan.label === 'TAKEOUT' || plan.label === 'HIT & ROLL' ? 3.2 : 5.2;
  plan.x = clamp(plan.x + (random() - 0.5) * noise * 2, SHEET.left + 30, SHEET.right - 30);
  plan.y = clamp(plan.y + (random() - 0.5) * noise * 2, SHEET.backLine + 29, SHEET.farHog + 80);

  const distanceToTarget = Math.hypot(plan.x - SHEET.centerX, plan.y - SHEET.hackY);
  const desiredSpeed = Math.sqrt(2 * PHYSICS.friction * distanceToTarget) * (plan.label === 'TAKEOUT' ? 1.12 : 1.02);
  plan.weight = clamp((desiredSpeed - 83) / 125, 0.06, 0.92);
  return plan;
}

export function playerShotLabel(plan) {
  return plan.label;
}
