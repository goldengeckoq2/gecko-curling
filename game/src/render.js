import {
  COLORS, END_COUNT, FONT, SHEET, STONE_RADIUS, STONES_PER_TEAM, TEAMS, VIEW,
} from './config.js';

const STONE_LABELS = ['LEAD', 'SECOND', 'THIRD', 'SKIP'];

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_SUMMARY = 'summary';
export const SCREEN_GAMEOVER = 'gameover';

function roundedRect(context, x, y, width, height, radius, fill, stroke) {
  context.beginPath();
  context.roundRect(x, y, width, height, radius);
  if (fill) {
    context.fillStyle = fill;
    context.fill();
  }
  if (stroke) {
    context.strokeStyle = stroke;
    context.stroke();
  }
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const viewport = { scale: 1, x: 0, y: 0 };
  let pixelRatio = 1;

  function resize() {
    pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(window.innerWidth * pixelRatio);
    canvas.height = Math.round(window.innerHeight * pixelRatio);
    viewport.scale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
    viewport.x = (canvas.width - VIEW.width * viewport.scale) / 2;
    viewport.y = (canvas.height - VIEW.height * viewport.scale) / 2;
  }

  function toWorld(clientX, clientY) {
    const bounds = canvas.getBoundingClientRect();
    return {
      x: ((clientX - bounds.left) * pixelRatio - viewport.x) / viewport.scale,
      y: ((clientY - bounds.top) * pixelRatio - viewport.y) / viewport.scale,
    };
  }

  function text(value, x, y, size, color, align = 'left', weight = 500) {
    context.font = `${weight} ${size}px ${FONT}`;
    context.textAlign = align;
    context.textBaseline = 'middle';
    context.fillStyle = color;
    context.fillText(value, x, y);
  }

  function drawBackground(time) {
    context.fillStyle = COLORS.background;
    context.fillRect(0, 0, VIEW.width, VIEW.height);
    context.save();
    context.globalAlpha = 0.16;
    context.strokeStyle = '#29485a';
    context.lineWidth = 1;
    for (let x = 26; x < VIEW.width; x += 38) {
      context.beginPath();
      context.moveTo(x, 96);
      context.lineTo(x, VIEW.height);
      context.stroke();
    }
    for (let y = 110; y < VIEW.height; y += 38) {
      context.beginPath();
      context.moveTo(0, y);
      context.lineTo(VIEW.width, y);
      context.stroke();
    }
    context.globalAlpha = 0.24;
    context.fillStyle = '#29546b';
    context.beginPath();
    context.arc(1180, 330, 205 + Math.sin(time) * 3, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function drawScoreboard(state) {
    roundedRect(context, 25, 16, 1230, 66, 14, '#0d2535', '#244357');
    context.fillStyle = COLORS.gold;
    context.beginPath();
    context.arc(54, 49, 13, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#eaf7fb';
    context.beginPath();
    context.arc(54, 49, 5, 0, Math.PI * 2);
    context.fill();
    text('HOUSE CALL', 77, 42, 16, COLORS.text, 'left', 800);
    text('CURLING CLUB', 77, 61, 8, COLORS.muted, 'left', 700);

    const tableX = 268;
    const teamWidth = 130;
    const colWidth = 58;
    text('END', tableX + teamWidth + 5, 28, 8, COLORS.muted, 'center', 800);
    for (let end = 0; end < END_COUNT; end += 1) {
      text(String(end + 1), tableX + teamWidth + colWidth * (end + 0.5), 28, 9, COLORS.muted, 'center', 700);
    }
    text('TOT', tableX + teamWidth + colWidth * 4 + 30, 28, 8, COLORS.muted, 'center', 800);
    ['yellow', 'red'].forEach((team, row) => {
      const y = 43 + row * 20;
      context.fillStyle = TEAMS[team].color;
      context.beginPath();
      context.arc(tableX + 6, y, 4, 0, Math.PI * 2);
      context.fill();
      text(team === 'yellow' ? 'YELLOW' : 'RED', tableX + 18, y, 9, row === 0 ? COLORS.text : COLORS.muted, 'left', 800);
      for (let end = 0; end < END_COUNT; end += 1) {
        const score = state.scores[team][end];
        text(score === 0 && end >= state.end ? '—' : String(score),
          tableX + teamWidth + colWidth * (end + 0.5), y, 10, COLORS.text, 'center', 700);
      }
      text(String(state.total[team]), tableX + teamWidth + colWidth * 4 + 30, y, 12, COLORS.gold, 'center', 800);
    });

    const hammerX = 1060;
    roundedRect(context, hammerX, 26, 174, 44, 9, '#173548', '#2a4b60');
    text(`END ${state.end} OF ${END_COUNT}`, hammerX + 12, 39, 10, COLORS.text, 'left', 800);
    context.fillStyle = TEAMS[state.hammer].color;
    context.beginPath();
    context.arc(hammerX + 17, 56, 4, 0, Math.PI * 2);
    context.fill();
    text(`${state.hammer.toUpperCase()} HAMMER`, hammerX + 29, 56, 8, COLORS.muted, 'left', 800);
    text(`TURN ${String(Math.min(state.turn, 16)).padStart(2, '0')}`, 1218, 48, 10, COLORS.text, 'right', 800);
  }

  function drawSheet(time) {
    const width = SHEET.right - SHEET.left;
    const height = SHEET.bottom - SHEET.top;
    context.save();
    context.shadowColor = 'rgba(0,0,0,.32)';
    context.shadowBlur = 24;
    roundedRect(context, SHEET.left - 10, SHEET.top - 5, width + 20, height + 12, 13, '#d2f3f8', '#477b91');
    context.restore();

    const gradient = context.createLinearGradient(SHEET.left, SHEET.top, SHEET.right, SHEET.bottom);
    gradient.addColorStop(0, COLORS.iceLight);
    gradient.addColorStop(0.52, COLORS.ice);
    gradient.addColorStop(1, '#afddea');
    context.fillStyle = gradient;
    context.fillRect(SHEET.left, SHEET.top, width, height);

    context.save();
    context.beginPath();
    context.rect(SHEET.left, SHEET.top, width, height);
    context.clip();
    context.globalAlpha = 0.13;
    context.strokeStyle = '#ffffff';
    context.lineWidth = 1;
    for (let i = 0; i < 32; i += 1) {
      const x = SHEET.left + ((i * 73 + 19) % width);
      const y = SHEET.top + ((i * 91 + 38) % height);
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(x + ((i % 3) - 1) * 20, y + 32 + (i % 8) * 4);
      context.stroke();
    }
    context.globalAlpha = 0.09;
    context.fillStyle = '#ffffff';
    for (let i = 0; i < 15; i += 1) {
      const x = SHEET.left + 18 + i * 31;
      context.beginPath();
      context.ellipse(x, 344 + Math.sin(time * 0.35 + i) * 78, 3, 19, 0, 0, Math.PI * 2);
      context.fill();
    }
    context.restore();

    context.lineWidth = 2;
    context.strokeStyle = '#578ca0';
    context.strokeRect(SHEET.left, SHEET.top, width, height);

    drawHouse();
    context.save();
    context.strokeStyle = 'rgba(42,105,130,.75)';
    context.lineWidth = 1.5;
    context.setLineDash([6, 6]);
    context.beginPath();
    context.moveTo(SHEET.centerX, SHEET.top);
    context.lineTo(SHEET.centerX, SHEET.bottom);
    context.stroke();
    context.restore();

    line(SHEET.left, SHEET.backLine, SHEET.right, SHEET.backLine, '#376c83', 2);
    line(SHEET.left, SHEET.farHog, SHEET.right, SHEET.farHog, '#37758e', 2);
    line(SHEET.left, SHEET.nearHog, SHEET.right, SHEET.nearHog, '#37758e', 2);
    line(SHEET.left, SHEET.bottom - 34, SHEET.right, SHEET.bottom - 34, '#54879a', 1);
    line(SHEET.centerX - 18, SHEET.hackY, SHEET.centerX + 18, SHEET.hackY, '#537f90', 2);
    for (const x of [SHEET.centerX - 10, SHEET.centerX + 10]) {
      context.beginPath();
      context.arc(x, SHEET.bottom - 14, 3, 0, Math.PI * 2);
      context.fillStyle = '#558092';
      context.fill();
    }
    text('BACK LINE', SHEET.left - 14, SHEET.backLine, 8, '#48778a', 'right', 800);
    text('FAR HOG', SHEET.left - 14, SHEET.farHog, 8, '#48778a', 'right', 800);
    text('NEAR HOG', SHEET.left - 14, SHEET.nearHog, 8, '#48778a', 'right', 800);
    text('TEE LINE', SHEET.right + 14, SHEET.buttonY, 8, '#48778a', 'left', 800);
    text('HACK', SHEET.centerX + 28, SHEET.hackY, 8, '#48778a', 'left', 800);
  }

  function line(x1, y1, x2, y2, color, width) {
    context.beginPath();
    context.moveTo(x1, y1);
    context.lineTo(x2, y2);
    context.strokeStyle = color;
    context.lineWidth = width;
    context.stroke();
  }

  function drawHouse() {
    const cx = SHEET.centerX;
    const cy = SHEET.buttonY;
    context.fillStyle = '#e5faff';
    context.beginPath();
    context.arc(cx, cy, SHEET.house12, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#5ca8c2';
    context.beginPath();
    context.arc(cx, cy, SHEET.house8, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#f9ffff';
    context.beginPath();
    context.arc(cx, cy, SHEET.house4, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#e96b70';
    context.beginPath();
    context.arc(cx, cy, SHEET.button, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#fff';
    context.beginPath();
    context.arc(cx, cy, 4, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = 'rgba(40,100,124,.4)';
    context.lineWidth = 1;
    for (const radius of [SHEET.house12, SHEET.house8, SHEET.house4]) {
      context.beginPath();
      context.arc(cx, cy, radius, 0, Math.PI * 2);
      context.stroke();
    }
    line(SHEET.left, cy, SHEET.right, cy, 'rgba(35,91,115,.65)', 1);
  }

  function drawBrush(brush) {
    context.save();
    for (const mark of brush) {
      context.globalAlpha = Math.min(0.78, mark.life);
      context.translate(mark.x, mark.y);
      context.rotate(mark.angle);
      context.strokeStyle = COLORS.sweep;
      context.lineWidth = 2.2;
      context.lineCap = 'round';
      context.beginPath();
      context.moveTo(-mark.size * 0.55, -3);
      context.lineTo(mark.size * 0.45, 3);
      context.moveTo(-mark.size * 0.45, 3);
      context.lineTo(mark.size * 0.32, -4);
      context.stroke();
      context.setTransform(viewport.scale, 0, 0, viewport.scale, viewport.x, viewport.y);
    }
    context.restore();
  }

  function drawStone(stone, order, time) {
    if (!stone.active) return;
    const team = TEAMS[stone.team];
    context.save();
    context.shadowColor = 'rgba(25,49,60,.32)';
    context.shadowBlur = stone.moving ? 9 : 4;
    context.shadowOffsetY = 3;
    context.fillStyle = '#314754';
    context.beginPath();
    context.arc(stone.x, stone.y, STONE_RADIUS + 1, 0, Math.PI * 2);
    context.fill();
    context.shadowColor = 'transparent';
    const stoneGradient = context.createRadialGradient(stone.x - 4, stone.y - 5, 2, stone.x, stone.y, STONE_RADIUS);
    stoneGradient.addColorStop(0, '#f2f6f7');
    stoneGradient.addColorStop(0.72, '#c6d3d7');
    stoneGradient.addColorStop(1, '#8799a0');
    context.fillStyle = stoneGradient;
    context.beginPath();
    context.arc(stone.x, stone.y, STONE_RADIUS, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#5d7882';
    context.lineWidth = 1;
    context.stroke();

    const angle = stone.moving ? Math.atan2(stone.vy, stone.vx) : time * 0.15 + order * 1.7;
    context.save();
    context.translate(stone.x, stone.y);
    context.rotate(angle);
    roundedRect(context, -9, -5, 17, 10, 4, team.color, team.dark);
    context.fillStyle = team.pale;
    context.beginPath();
    context.arc(-4, 0, 1.7, 0, Math.PI * 2);
    context.fill();
    context.restore();
    context.restore();
  }

  function predictPath(aim, weight, rotation) {
    const dx = aim.x - SHEET.centerX;
    const dy = aim.y - SHEET.hackY;
    const magnitude = Math.max(1, Math.hypot(dx, dy));
    const speed = 83 + weight * 125;
    let vx = dx / magnitude * speed;
    let vy = dy / magnitude * speed;
    let x = SHEET.centerX;
    let y = SHEET.hackY;
    const points = [{ x, y }];
    for (let index = 0; index < 280; index += 1) {
      const currentSpeed = Math.hypot(vx, vy);
      if (currentSpeed < 8 || y < SHEET.backLine + 15 || y > SHEET.bottom - 10) break;
      const curl = 10.5 * rotation * Math.min(2.2, 32 / Math.max(currentSpeed, 1));
      const oldVx = vx;
      const oldVy = vy;
      vx += (-oldVy / currentSpeed) * curl / 60;
      vy += (oldVx / currentSpeed) * curl / 60;
      const nextSpeed = Math.hypot(vx, vy);
      const loss = Math.min(nextSpeed, 29 / 60);
      vx *= (nextSpeed - loss) / nextSpeed;
      vy *= (nextSpeed - loss) / nextSpeed;
      x += vx / 60;
      y += vy / 60;
      if (x < SHEET.left + STONE_RADIUS || x > SHEET.right - STONE_RADIUS) break;
      if (index % 4 === 0) points.push({ x, y });
    }
    return points;
  }

  function drawAim(aim, weight, rotation, dragging, time) {
    const points = predictPath(aim, weight, rotation);
    context.save();
    context.setLineDash([5, 7]);
    context.lineWidth = 2;
    context.strokeStyle = 'rgba(27,76,99,.58)';
    context.beginPath();
    points.forEach((point, index) => {
      if (index === 0) context.moveTo(point.x, point.y);
      else context.lineTo(point.x, point.y);
    });
    context.stroke();
    context.restore();
    const endpoint = points[points.length - 1];
    context.save();
    context.strokeStyle = 'rgba(255,255,255,.82)';
    context.lineWidth = 1.5;
    context.beginPath();
    context.arc(endpoint.x, endpoint.y, 11 + Math.sin(time * 4) * 1.5, 0, Math.PI * 2);
    context.moveTo(endpoint.x - 18, endpoint.y);
    context.lineTo(endpoint.x + 18, endpoint.y);
    context.moveTo(endpoint.x, endpoint.y - 18);
    context.lineTo(endpoint.x, endpoint.y + 18);
    context.stroke();
    context.restore();
    const targetX = Math.max(SHEET.left + 10, Math.min(SHEET.right - 10, aim.x));
    const targetY = Math.max(SHEET.backLine + 20, Math.min(SHEET.farHog + 120, aim.y));
    context.fillStyle = dragging ? '#ffffff' : 'rgba(26,79,99,.58)';
    context.beginPath();
    context.arc(targetX, targetY, 4, 0, Math.PI * 2);
    context.fill();
  }

  function drawSidePanels(state, input, isPlayerTurn) {
    roundedRect(context, 26, 105, 330, 246, 14, '#10293a', '#214357');
    text('THE LINEUP', 48, 131, 10, COLORS.muted, 'left', 800);
    text('YELLOW', 48, 165, 18, TEAMS.yellow.color, 'left', 800);
    text('YOU · SKIP', 48, 185, 9, COLORS.muted, 'left', 700);
    text(`${STONES_PER_TEAM - state.thrown.yellow} LEFT`, 328, 167, 14, COLORS.text, 'right', 800);
    text('STONES REMAINING', 328, 184, 8, COLORS.muted, 'right', 700);
    for (let index = 0; index < STONES_PER_TEAM; index += 1) {
      drawMiniStone(53 + index * 34, 218, TEAMS.yellow.color, index < state.thrown.yellow);
    }
    line(48, 244, 333, 244, '#28485a', 1);
    text('RED', 48, 270, 18, TEAMS.red.color, 'left', 800);
    text('CURLING CLUB · AI', 48, 289, 9, COLORS.muted, 'left', 700);
    text(`${STONES_PER_TEAM - state.thrown.red} LEFT`, 328, 271, 14, COLORS.text, 'right', 800);
    for (let index = 0; index < STONES_PER_TEAM; index += 1) {
      drawMiniStone(53 + index * 34, 319, TEAMS.red.color, index < state.thrown.red);
    }

    roundedRect(context, 26, 366, 330, 288, 14, '#10293a', '#214357');
    text('SHOT DESK', 48, 393, 10, COLORS.muted, 'left', 800);
    const label = isPlayerTurn ? 'YOUR DELIVERY' : state.aiPlan ? 'AI IS SETTING UP' : 'SHOT IN PLAY';
    text(label, 48, 425, 14, isPlayerTurn ? COLORS.gold : COLORS.text, 'left', 800);
    const shotLabel = state.aiPlan?.label ?? state.lastShot;
    text(shotLabel, 48, 450, 11, COLORS.green, 'left', 800);
    text(isPlayerTurn ? 'Move mouse to aim · hold + drag for weight' : 'Watch the line · sweep your stones with Space', 48, 478, 9, COLORS.muted);
    text('WEIGHT', 48, 517, 9, COLORS.muted, 'left', 800);
    roundedRect(context, 48, 531, 278, 9, 5, '#26485a');
    const weight = input?.weight?.() ?? 0.34;
    roundedRect(context, 48, 531, 278 * weight, 9, 5, COLORS.gold);
    text(weight < 0.28 ? 'DRAW' : weight > 0.7 ? 'PEEL' : 'CONTROL', 48, 555, 8, COLORS.gold, 'left', 800);
    text(`CURL  ${input?.rotation?.() < 0 ? '↶ LEFT' : 'RIGHT ↷'}`, 326, 555, 8, COLORS.muted, 'right', 700);
    line(48, 578, 333, 578, '#28485a', 1);
    text('ARROWS   fine aim', 48, 599, 9, COLORS.text);
    text('Q / E   curl   ·   P pause   ·   R restart', 48, 621, 8, COLORS.muted);
    text('Space: sweep while your stone is moving', 48, 641, 8, COLORS.muted);

    roundedRect(context, 924, 105, 330, 134, 14, '#10293a', '#214357');
    text('ON THE SHEET', 947, 131, 10, COLORS.muted, 'left', 800);
    text(isPlayerTurn ? 'Your turn' : state.current === 'red' ? 'AI deliberating' : 'Stone in motion', 947, 162, 15, COLORS.text, 'left', 750);
    const currentTeam = state.current === 'yellow' ? TEAMS.yellow : TEAMS.red;
    context.fillStyle = currentTeam.color;
    context.beginPath();
    context.arc(951, 193, 5, 0, Math.PI * 2);
    context.fill();
    text(`${currentTeam.name.toUpperCase()} TO THROW`, 965, 193, 9, COLORS.muted, 'left', 800);
    text(`#${Math.min(8, state.thrown[state.current] + (state.activeStone ? 0 : 1))}`, 1228, 193, 15, COLORS.text, 'right', 800);

    roundedRect(context, 924, 254, 330, 228, 14, '#10293a', '#214357');
    text('SHOT CALL', 947, 281, 10, COLORS.muted, 'left', 800);
    text(state.aiPlan?.label ?? state.lastShot, 947, 312, 17, COLORS.gold, 'left', 800);
    text('AI reads the house and chooses:', 947, 344, 9, COLORS.muted);
    const choices = [
      ['DRAW', 'park it close to the button'],
      ['GUARD', 'hide a stone in front'],
      ['TAKEOUT', 'remove the opposing shot'],
      ['FREEZE', 'nestle against a stone'],
      ['HIT & ROLL', 'make contact, roll away'],
    ];
    choices.forEach(([title, detail], index) => {
      const y = 370 + index * 20;
      const active = state.aiPlan?.label === title || (!state.aiPlan && state.lastShot === title);
      context.fillStyle = active ? COLORS.gold : '#416073';
      context.beginPath();
      context.arc(952, y, active ? 3.5 : 2.5, 0, Math.PI * 2);
      context.fill();
      text(title, 963, y, 8, active ? COLORS.text : COLORS.muted, 'left', 800);
      text(detail, 1030, y, 8, active ? COLORS.text : '#7895a5');
    });

    roundedRect(context, 924, 498, 330, 156, 14, '#10293a', '#214357');
    text('END STRATEGY', 947, 525, 10, COLORS.muted, 'left', 800);
    text(state.hammer === 'yellow' ? 'Hammer: YELLOW' : 'Hammer: RED', 947, 555, 12, TEAMS[state.hammer].color, 'left', 800);
    text('Last stone advantage · 1 per end', 947, 577, 8, COLORS.muted);
    const houseStones = state.stones.filter((stone) => stone.active && Math.hypot(stone.x - SHEET.centerX, stone.y - SHEET.buttonY) <= SHEET.house12);
    text(`${houseStones.length} rock${houseStones.length === 1 ? '' : 's'} in the house`, 947, 608, 10, COLORS.text, 'left', 700);
    text('Closest stone scores; blank keeps hammer.', 947, 631, 8, COLORS.muted);
  }

  function drawMiniStone(x, y, color, used) {
    context.fillStyle = used ? color : '#254354';
    context.beginPath();
    context.arc(x, y, 8, 0, Math.PI * 2);
    context.fill();
    if (used) {
      context.fillStyle = '#f1f5f6';
      context.beginPath();
      context.arc(x, y, 3, 0, Math.PI * 2);
      context.fill();
    } else {
      context.strokeStyle = '#658190';
      context.lineWidth = 1;
      context.stroke();
    }
  }

  function drawTurnCallout(state, isPlayerTurn, time) {
    const message = state.activeStone
      ? state.sweepHeld ? 'SWEEP  ·  KEEP IT STRAIGHT' : `${state.lastShot}  ·  IN PLAY`
      : isPlayerTurn ? 'YOUR SHOT  ·  AIM & DELIVER' : 'AI SHOT  ·  CHOOSING ITS LINE';
    roundedRect(context, 455, 640, 370, 28, 8, '#103042', '#47788a');
    if (state.sweepHeld) {
      context.fillStyle = COLORS.gold;
      context.beginPath();
      context.arc(472, 654, 4 + Math.sin(time * 12) * 1.1, 0, Math.PI * 2);
      context.fill();
    }
    text(message, 640, 654, 9, COLORS.text, 'center', 800);
  }

  function drawPanel(title, subtitle, prompt, accent = COLORS.gold) {
    context.fillStyle = 'rgba(4,14,23,.66)';
    context.fillRect(0, 0, VIEW.width, VIEW.height);
    context.save();
    context.shadowColor = 'rgba(0,0,0,.45)';
    context.shadowBlur = 28;
    roundedRect(context, 350, 184, 580, 352, 24, '#102b3c', '#3e697d');
    context.restore();
    context.fillStyle = accent;
    context.fillRect(390, 216, 50, 3);
    text(title, 640, 270, 38, COLORS.text, 'center', 800);
    text(subtitle, 640, 319, 13, COLORS.muted, 'center', 500);
    line(421, 355, 859, 355, '#2b4d60', 1);
    text('8 STONES EACH', 640, 389, 10, COLORS.gold, 'center', 800);
    text('Draw close · guard the house · take out their shot', 640, 414, 10, COLORS.text, 'center', 500);
    text('Mouse aims  /  drag sets weight  /  release to throw', 640, 440, 9, COLORS.muted, 'center');
    text('SPACE sweep  ·  ← → ↑ ↓ fine aim  ·  Q / E curl', 640, 460, 9, COLORS.muted, 'center');
    roundedRect(context, 484, 482, 312, 35, 10, '#1d465b');
    text(prompt, 640, 500, 11, accent, 'center', 800);
  }

  function drawSummary(state, finalReady = false) {
    context.fillStyle = 'rgba(4,14,23,.70)';
    context.fillRect(0, 0, VIEW.width, VIEW.height);
    roundedRect(context, 416, 205, 448, 310, 22, '#102b3c', '#477488');
    text(finalReady ? 'FINAL SCORE' : `END ${state.end} COMPLETE`, 640, 251, 11, COLORS.gold, 'center', 800);
    text(finalReady ? 'A great game.' : state.lastResult, 640, 297, 26, COLORS.text, 'center', 800);
    text('YELLOW', 516, 352, 11, TEAMS.yellow.color, 'center', 800);
    text(String(state.total.yellow), 516, 391, 28, COLORS.text, 'center', 800);
    text('RED', 764, 352, 11, TEAMS.red.color, 'center', 800);
    text(String(state.total.red), 764, 391, 28, COLORS.text, 'center', 800);
    text(finalReady ? `WINNER  ·  ${state.winner === 'tie' ? 'TIE GAME' : state.winner.toUpperCase()}` : `HAMMER NEXT END  ·  ${state.hammer.toUpperCase()}`,
      640, 438, 10, state.winner === 'yellow' ? TEAMS.yellow.color : state.winner === 'red' ? TEAMS.red.color : COLORS.muted, 'center', 800);
    roundedRect(context, 528, 467, 224, 29, 8, '#1d465b');
    text(finalReady ? 'ENTER to play again' : 'ENTER for next end', 640, 481, 9, COLORS.text, 'center', 800);
  }

  function draw(state, screen, input = null, options = {}) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.setTransform(viewport.scale, 0, 0, viewport.scale, viewport.x, viewport.y);
    drawBackground(state.animationTime);
    drawScoreboard(state);
    drawSheet(state.animationTime);
    const isPlayerTurn = state.current === 'yellow' && !state.activeStone && state.phase === 'play';
    if (screen === SCREEN_PLAY && isPlayerTurn && input) {
      drawAim(input.aim(), input.weight(), input.rotation(), input.isDragging(), state.animationTime);
    } else if (options.forceAim) {
      drawAim(options.aim, options.weight, options.rotation, false, state.animationTime);
    }
    drawBrush(state.brush);
    state.stones.forEach((stone, index) => drawStone(stone, index, state.animationTime));
    drawSidePanels(state, input, isPlayerTurn);
    drawTurnCallout(state, isPlayerTurn, state.animationTime);

    if (screen === SCREEN_TITLE) {
      drawPanel('House Call', 'Four ends. Sixteen stones. One perfect line.', 'PRESS ENTER OR CLICK TO PLAY');
    } else if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', 'The ice is yours when you are ready.', 'PRESS P OR ENTER TO RESUME', COLORS.green);
    } else if (screen === SCREEN_SUMMARY) {
      drawSummary(state);
    } else if (screen === SCREEN_GAMEOVER) {
      drawSummary(state, true);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, toWorld };
}
