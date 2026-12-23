export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.camera = { x: 0, y: 0, shake: 0, shakeTime: 0 };
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  setCamera(targetX, targetY, shake = 0) {
    const lerpFactor = 0.1;
    this.camera.x += (targetX - this.canvas.width / 2 - this.camera.x) * lerpFactor;
    this.camera.y += (targetY - this.canvas.height / 2 - this.camera.y) * lerpFactor;
    
    if (shake > 0) {
      this.camera.shake = shake;
      this.camera.shakeTime = 0.15;
    }
  }

  snapCamera(x, y) {
    this.camera.x = x - this.canvas.width / 2;
    this.camera.y = y - this.canvas.height / 2;
  }

  updateCamera(dt) {
    if (this.camera.shakeTime > 0) {
      this.camera.shakeTime -= dt;
      this.camera.shake *= 0.85;
    } else {
      this.camera.shake = 0;
    }
  }

  beginFrame() {
    this.ctx.fillStyle = '#08140c';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    
    if (this.camera.shake > 0) {
      this.ctx.save();
      this.ctx.translate(
        (Math.random() - 0.5) * this.camera.shake * 10,
        (Math.random() - 0.5) * this.camera.shake * 10
      );
    }
  }

  endFrame() {
    if (this.camera.shake > 0) {
      this.ctx.restore();
    }
  }

  addScreenShake(amount) {
    this.camera.shake = Math.max(this.camera.shake, amount);
    this.camera.shakeTime = 0.15;
  }

  getContext() {
    return this.ctx;
  }

  getCamera() {
    return this.camera;
  }
}
