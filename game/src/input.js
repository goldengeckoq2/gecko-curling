export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;

export function createInput(canvas, toWorld) {
  const keys = new Set();
  let actions = 0;
  let aim = { x: 640, y: 181 };
  let weight = 0.34;
  let rotation = 1;
  let drag = null;
  let queuedThrow = null;

  window.addEventListener('keydown', (event) => {
    if (['Space', 'Enter', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.code)) {
      event.preventDefault();
    }
    keys.add(event.code);
    if (!event.repeat && event.code === 'Enter') actions |= ACTION_CONFIRM;
    else if (!event.repeat && event.code === 'KeyP') actions |= ACTION_PAUSE;
    else if (!event.repeat && event.code === 'KeyR') actions |= ACTION_RESTART;
    else if (!event.repeat && event.code === 'KeyQ') rotation = -1;
    else if (!event.repeat && event.code === 'KeyE') rotation = 1;
  });

  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
  });
  window.addEventListener('blur', () => {
    keys.clear();
    drag = null;
  });

  canvas.addEventListener('pointermove', (event) => {
    if (drag && event.pointerId !== drag.pointerId) return;
    if (drag) {
      const vertical = Math.abs(event.clientY - drag.startY);
      weight = Math.max(0, Math.min(1, 0.12 + vertical / 260));
      return;
    }
    const point = toWorld(event.clientX, event.clientY);
    aim = {
      x: Math.max(405, Math.min(875, point.x)),
      y: Math.max(108, Math.min(438, point.y)),
    };
  });

  canvas.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    drag = { pointerId: event.pointerId, startY: event.clientY };
    const point = toWorld(event.clientX, event.clientY);
    aim = {
      x: Math.max(405, Math.min(875, point.x)),
      y: Math.max(108, Math.min(438, point.y)),
    };
  });

  canvas.addEventListener('pointerup', (event) => {
    if (!drag || drag.pointerId !== event.pointerId) return;
    queuedThrow = { aim: { ...aim }, weight, rotation };
    actions |= ACTION_CONFIRM;
    drag = null;
  });

  canvas.addEventListener('pointercancel', () => {
    drag = null;
  });

  canvas.addEventListener('wheel', (event) => {
    rotation = event.deltaY < 0 ? -1 : 1;
    event.preventDefault();
  }, { passive: false });

  function steer(dt) {
    const speed = 90 * dt;
    if (keys.has('ArrowLeft')) aim.x -= speed;
    if (keys.has('ArrowRight')) aim.x += speed;
    if (keys.has('ArrowUp')) aim.y -= speed;
    if (keys.has('ArrowDown')) aim.y += speed;
    aim.x = Math.max(405, Math.min(875, aim.x));
    aim.y = Math.max(108, Math.min(438, aim.y));
  }

  return {
    takeActions() {
      const value = actions;
      actions = 0;
      return value;
    },
    takeThrow() {
      const value = queuedThrow;
      queuedThrow = null;
      return value;
    },
    aim() {
      return { ...aim };
    },
    weight() {
      return weight;
    },
    rotation() {
      return rotation;
    },
    sweeping() {
      return keys.has('Space');
    },
    isDragging() {
      return drag !== null;
    },
    steer,
  };
}
