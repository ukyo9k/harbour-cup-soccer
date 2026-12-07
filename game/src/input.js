// Keyboard + mouse input, kept in one place so the game logic never touches
// DOM events directly. Arrow keys and WASD move, Space shoots, Shift sprints,
// mouse click passes toward the click (or shoots when clicked near the goal),
// P pauses, M mutes, R / Enter restarts after full time.

export function createInput(canvas) {
  const keys = new Set();
  const mouse = { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0, down: false };
  let pressed = new Set(); // edge-triggered keys, consumed once per frame

  const GAME_KEYS = [
    'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ',
    'w', 'a', 's', 'd', 'W', 'A', 'S', 'D',
  ];

  function toGameCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return { x: (clientX - rect.left) * scaleX, y: (clientY - rect.top) * scaleY };
  }

  window.addEventListener('keydown', (e) => {
    if (GAME_KEYS.includes(e.key)) e.preventDefault();
    if (!e.repeat) pressed.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    keys.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
  });
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('mousemove', (e) => {
    const p = toGameCoords(e.clientX, e.clientY);
    mouse.x = p.x;
    mouse.y = p.y;
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = toGameCoords(e.clientX, e.clientY);
    mouse.down = true;
    mouse.clicked = true;
    mouse.clickX = p.x;
    mouse.clickY = p.y;
  });
  window.addEventListener('mouseup', () => { mouse.down = false; });

  return {
    // Movement vector from held keys, normalized.
    moveVector() {
      let x = 0, y = 0;
      if (keys.has('ArrowLeft') || keys.has('a')) x -= 1;
      if (keys.has('ArrowRight') || keys.has('d')) x += 1;
      if (keys.has('ArrowUp') || keys.has('w')) y -= 1;
      if (keys.has('ArrowDown') || keys.has('s')) y += 1;
      if (x !== 0 && y !== 0) { x *= Math.SQRT1_2; y *= Math.SQRT1_2; }
      return { x, y };
    },
    sprinting() { return keys.has('Shift'); },
    shootPressed() { return pressed.has(' ') || pressed.has('Spacebar'); },
    passPressed() { return pressed.has('f') || pressed.has('F'); },
    pausePressed() { return pressed.has('p') || pressed.has('P') || pressed.has('Escape'); },
    restartPressed() { return pressed.has('r') || pressed.has('R') || pressed.has('Enter'); },
    mutePressed() { return pressed.has('m') || pressed.has('M'); },
    anyKeyPressed() { return pressed.size > 0; },
    mouse,
    // Called at the end of each frame: edge triggers fire exactly once.
    endFrame() { pressed.clear(); mouse.clicked = false; },
  };
}
