// Keyboard + mouse input. The main action (charge / cast / hook / reel) is
// SPACE or holding the mouse on the scene; clicks on the panel hit buttons.
export class Input {
  constructor(canvas, game) {
    this.held = false;       // main action currently held
    this.pressed = false;    // edge: went down this frame
    this.released = false;   // edge: went up this frame
    this.mouse = { x: 0, y: 0 };
    this.game = game;

    const isActionKey = (e) => e.code === 'Space' || e.code === 'ArrowDown';
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      if (isActionKey(e)) {
        e.preventDefault();
        if (!this.held) this.pressed = true;
        this.held = true;
        game.onActionDown();
      } else {
        game.onKey(e.code);
      }
    });
    window.addEventListener('keyup', (e) => {
      if (isActionKey(e)) {
        e.preventDefault();
        this.held = false;
        this.released = true;
        game.onActionUp();
      }
    });

    const toGame = (e) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: (e.clientX - rect.left) * (canvas.width / rect.width),
        y: (e.clientY - rect.top) * (canvas.height / rect.height),
      };
    };
    canvas.addEventListener('pointermove', (e) => { this.mouse = toGame(e); });
    canvas.addEventListener('pointerdown', (e) => {
      const p = toGame(e);
      this.mouse = p;
      if (game.onPanelClick(p.x, p.y)) return;
      if (!this.held) this.pressed = true;
      this.held = true;
      game.onActionDown();
    });
    window.addEventListener('pointerup', () => {
      if (this.held) {
        this.held = false;
        this.released = true;
        game.onActionUp();
      }
    });
  }

  endFrame() {
    this.pressed = false;
    this.released = false;
  }
}
