// Keyboard and mouse input. Movement keys give a unit direction; the action
// keys edge-trigger (a press counts once until it is released).
const MOVE_KEYS = {
  ArrowUp: [0, -1],
  KeyW: [0, -1],
  ArrowDown: [0, 1],
  KeyS: [0, 1],
  ArrowLeft: [-1, 0],
  KeyA: [-1, 0],
  ArrowRight: [1, 0],
  KeyD: [1, 0],
};

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    // Edge-triggered actions, consumed by the game loop each step.
    passPressed: false,
    shootPressed: false,
    anyPressed: false,
    // Mouse position in logical (1280x720) coordinates, or null.
    mouse: null,
    mousePressed: false,
  };

  function keyDown(event) {
    if (event.repeat) return;
    input.keys.add(event.code);
    input.anyPressed = true;
    if (event.code === 'KeyX' || event.code === 'Space') {
      input.passPressed = true;
      event.preventDefault();
    }
    if (event.code === 'KeyZ' || event.code === 'KeyC') input.shootPressed = true;
    if (event.code.startsWith('Arrow')) event.preventDefault();
  }
  function keyUp(event) {
    input.keys.delete(event.code);
  }
  function mouseMove(event) {
    const rect = canvas.getBoundingClientRect();
    input.mouse = {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  }
  function mouseDown(event) {
    mouseMove(event);
    input.mousePressed = true;
    input.anyPressed = true;
  }
  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  canvas.addEventListener('mousemove', mouseMove);
  canvas.addEventListener('mousedown', mouseDown);
  return input;
}

/** The movement direction from the keys held, normalised. */
export function moveDirection(input) {
  let x = 0;
  let y = 0;
  for (const code of input.keys) {
    const dir = MOVE_KEYS[code];
    if (dir) {
      x += dir[0];
      y += dir[1];
    }
  }
  const len = Math.hypot(x, y);
  if (len === 0) return { x: 0, y: 0 };
  return { x: x / len, y: y / len };
}

export function sprintHeld(input) {
  return input.keys.has('ShiftLeft') || input.keys.has('ShiftRight');
}

/** Clear the edge-triggered flags after the game loop has read them. */
export function consumeEdges(input) {
  input.passPressed = false;
  input.shootPressed = false;
  input.mousePressed = false;
  input.anyPressed = false;
}
