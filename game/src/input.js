export class InputManager {
  constructor() {
    this.keys = {
      up: false, down: false, left: false, right: false,
      drift: false, item: false, pause: false
    };
    this.mouseDown = false;
    this.setupListeners();
  }

  setupListeners() {
    window.addEventListener('keydown', (e) => this.onKeyDown(e));
    window.addEventListener('keyup', (e) => this.onKeyUp(e));
    window.addEventListener('mousedown', () => { this.mouseDown = true; });
    window.addEventListener('mouseup', () => { this.mouseDown = false; });
    window.addEventListener('blur', () => this.reset());
  }

  onKeyDown(e) {
    switch (e.code) {
      case 'ArrowUp': case 'KeyW': this.keys.up = true; break;
      case 'ArrowDown': case 'KeyS': this.keys.down = true; break;
      case 'ArrowLeft': case 'KeyA': this.keys.left = true; break;
      case 'ArrowRight': case 'KeyD': this.keys.right = true; break;
      case 'ShiftLeft': case 'ShiftRight': this.keys.drift = true; break;
      case 'Space': this.keys.item = true; e.preventDefault(); break;
      case 'Escape': this.keys.pause = true; break;
    }
  }

  onKeyUp(e) {
    switch (e.code) {
      case 'ArrowUp': case 'KeyW': this.keys.up = false; break;
      case 'ArrowDown': case 'KeyS': this.keys.down = false; break;
      case 'ArrowLeft': case 'KeyA': this.keys.left = false; break;
      case 'ArrowRight': case 'KeyD': this.keys.right = false; break;
      case 'ShiftLeft': case 'ShiftRight': this.keys.drift = false; break;
      case 'Space': this.keys.item = false; break;
      case 'Escape': this.keys.pause = false; break;
    }
  }

  getState() {
    return { ...this.keys };
  }

  getMouseDown() {
    const down = this.mouseDown;
    this.mouseDown = false;
    return down;
  }

  wasPausePressed() {
    const pressed = this.keys.pause;
    this.keys.pause = false;
    return pressed;
  }

  reset() {
    this.keys.up = false;
    this.keys.down = false;
    this.keys.left = false;
    this.keys.right = false;
    this.keys.drift = false;
    this.keys.item = false;
  }
}
