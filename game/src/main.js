import { Track, TRACK_WIDTH } from './track.js';
import { Kart, createStartingGrid, ITEM_TYPES } from './karts.js';
import { AIDriver, createAI } from './ai.js';
import { ItemManager } from './items.js';
import { Renderer } from './render.js';
import { HUD } from './hud.js';
import { AudioEngine } from './audio.js';
import { InputManager } from './input.js';

const GAME_STATES = {
  START: 'start',
  COUNTDOWN: 'countdown',
  PLAYING: 'playing',
  PAUSED: 'paused',
  FINISHED: 'finished'
};

class Game {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.renderer = new Renderer(this.canvas);
    this.hud = new HUD();
    this.audio = new AudioEngine();
    this.input = new InputManager();
    this.itemManager = new ItemManager();
    
    this.state = GAME_STATES.START;
    this.seed = this.getSeed();
    this.track = new Track(this.seed);
    this.karts = [];
    this.aiDrivers = [];
    this.playerIndex = 0;
    this.maxLaps = 3;
    this.raceStartTime = 0;
    this.countdownTimer = 3;
    this.countdownStep = 0;
    
    this.setupShotMode();
    this.init();
  }

  getSeed() {
    const params = new URLSearchParams(window.location.search);
    return parseInt(params.get('seed') || '1', 10);
  }

  setupShotMode() {
    const params = new URLSearchParams(window.location.search);
    this.shotMode = params.get('shot') || null;
    
    if (this.shotMode === 'start') {
      this.state = GAME_STATES.START;
      this.seed = 1;
    } else if (this.shotMode === 'play') {
      this.state = GAME_STATES.PLAYING;
      this.seed = 1;
    } else if (this.shotMode === 'end') {
      this.state = GAME_STATES.FINISHED;
      this.seed = 1;
    }
  }

  init() {
    this.track = new Track(this.seed);
    this.karts = createStartingGrid(this.track, this.playerIndex);
    this.aiDrivers = createAI(this.karts, this.track, this.playerIndex);
    
    if (this.shotMode) {
      const startScreen = document.getElementById('start-screen');
      if (startScreen) startScreen.style.display = 'none';
    }

    if (this.shotMode === 'play') {
      this.setupMidRaceState();
    } else if (this.shotMode === 'end') {
      this.setupEndState();
    }
    
    const player = this.karts[this.playerIndex];
    if (player) {
      this.renderer.snapCamera(player.x, player.y);
      this.hud.updateLap(player.lap, this.maxLaps);
      this.hud.updatePosition(player.position);
      this.hud.updateSpeed(player.speed);
    }
    
    this.audio.init();
    this.bindUI();
    this.loop(0);
  }

  setupMidRaceState() {
    this.state = GAME_STATES.PLAYING;
    this.raceStartTime = performance.now() - 45000;
    
    for (let i = 0; i < this.karts.length; i++) {
      const kart = this.karts[i];
      const progress = 0.42 + i * 0.012;
      const pt = this.track.getRacingLine(progress);
      const perpX = -Math.sin(pt.angle);
      const perpY = Math.cos(pt.angle);
      const sideOffset = (i % 2 === 0 ? -1 : 1) * 30;
      
      kart.x = pt.x + perpX * sideOffset;
      kart.y = pt.y + perpY * sideOffset;
      kart.angle = pt.angle;
      kart.speed = 240 - i * 5;
      kart.vx = Math.cos(kart.angle) * kart.speed;
      kart.vy = Math.sin(kart.angle) * kart.speed;
      kart.lap = 1;
      kart.progress = progress;
      kart.totalProgress = kart.lap + kart.progress;
      
      if (i === 1) kart.item = 'boost';
      if (i === 3) kart.item = 'shield';
      if (i === 5) kart.item = 'homing';
    }
    
    this.karts[0].item = 'boost';
    this.karts[0].isDrifting = true;
    this.karts[0].driftCharge = 0.8;
    this.karts[0].driftAngle = 1;
    this.karts[0].boostTimer = 0.3;
  }

  setupEndState() {
    this.state = GAME_STATES.FINISHED;
    this.raceStartTime = performance.now() - 120000;
    
    for (let i = 0; i < this.karts.length; i++) {
      const kart = this.karts[i];
      kart.finished = true;
      kart.finishTime = 90000 + i * 2500;
      kart.lap = 2;
      kart.progress = 0.95;
      kart.totalProgress = 2.95;
      
      const pt = this.track.getRacingLine(0.95 - i * 0.02);
      kart.x = pt.x;
      kart.y = pt.y;
      kart.angle = pt.angle;
      kart.speed = 0;
    }
    
    this.karts[0].finishTime = 90000;
    this.karts[0].x = this.track.finishLine.x;
    this.karts[0].y = this.track.finishLine.y;
    this.karts[0].speed = 0;

    const sorted = [...this.karts].sort((a, b) => a.finishTime - b.finishTime);
    this.hud.showResults('YOU WON!', sorted, this.playerIndex);
  }

  bindUI() {
    document.getElementById('start-btn').addEventListener('click', () => this.startRace());
    document.getElementById('resume-btn').addEventListener('click', () => this.resume());
    document.getElementById('restart-btn').addEventListener('click', () => this.restart());
    
    this.canvas.addEventListener('click', () => {
      if (this.state === GAME_STATES.START) this.startRace();
      else if (this.state === GAME_STATES.FINISHED) this.restart();
    });
  }

  startRace() {
    this.hud.hideStartScreen();
    this.state = GAME_STATES.COUNTDOWN;
    this.countdownTimer = 3;
    this.countdownStep = 0;
    this.audio.resume();
    this.audio.playCountdown();
  }

  resume() {
    this.hud.hidePauseMenu();
    this.state = GAME_STATES.PLAYING;
    this.audio.resume();
  }

  restart() {
    this.hud.hideResults();
    this.state = GAME_STATES.START;
    this.hud.showStartScreen();
    this.init();
  }

  updateCountdown(dt) {
    this.countdownTimer -= dt;
    const newStep = Math.ceil(this.countdownTimer);
    
    if (newStep !== this.countdownStep && newStep > 0) {
      this.countdownStep = newStep;
      this.hud.showCountdown(this.countdownStep);
      this.audio.playCountdown();
    } else if (this.countdownTimer <= 0 && this.countdownStep !== 0) {
      this.countdownStep = 0;
      this.hud.showCountdown(0);
      this.audio.playGo();
    } else if (this.countdownTimer <= -0.5) {
      this.hud.hideCountdown();
      this.state = GAME_STATES.PLAYING;
      this.raceStartTime = performance.now();
      this.audio.startEngine();
    }
  }

  update(dt) {
    if (this.shotMode) return;
    if (this.state === GAME_STATES.START) return;

    if (this.state === GAME_STATES.COUNTDOWN) {
      this.updateCountdown(dt);
      return;
    }
    
    if (this.state === GAME_STATES.PAUSED) return;
    
    if (this.state === GAME_STATES.FINISHED) return;

    const input = this.input.getState();
    
    if (this.input.wasPausePressed() && this.state === GAME_STATES.PLAYING) {
      this.pause();
      return;
    }

    this.updateKarts(input, dt);
    this.updatePositions();
    this.checkFinish();
    this.updateCamera();
    this.updateAudio(dt);
    this.track.updateItemBoxes(dt);
  }

  pause() {
    this.state = GAME_STATES.PAUSED;
    this.hud.showPauseMenu();
    this.audio.stopEngine();
  }

  updateKarts(input, dt) {
    for (let i = 0; i < this.karts.length; i++) {
      const kart = this.karts[i];
      let kartInput = input;
      
      if (!kart.isPlayer && this.aiDrivers[i]) {
        kartInput = this.aiDrivers[i].getInput(dt, this.karts[this.playerIndex]);
      }
      
      if (kartInput.item && kart.item) {
        const used = kart.useItem(this.track, this.karts);
        if (used) {
          this.playItemSound(used, kart);
          this.hud.updateItem(null);
        }
      }
      
      if (this.track.checkItemBoxCollision(kart)) {
        const item = this.itemManager.getItemForPosition(kart.position);
        kart.giveItem(item);
        if (kart.isPlayer) {
          this.hud.updateItem(item);
          this.audio.playItemPickup();
        }
      }
      
      kart.update(kartInput, dt, this.track, this.karts);
    }
  }

  playItemSound(item, kart) {
    switch (item) {
      case 'boost': this.audio.playBoost(); break;
      case 'shield': this.audio.playShield(); break;
      case 'slick': this.audio.playSlick(); break;
      case 'homing': this.audio.playHoming(); break;
    }
    if (kart.isPlayer && item === 'boost') {
      this.renderer.addScreenShake(0.3);
    }
  }

  updatePositions() {
    const sorted = [...this.karts].sort((a, b) => b.totalProgress - a.totalProgress);
    sorted.forEach((kart, i) => {
      kart.position = i + 1;
    });
    
    if (this.karts[this.playerIndex]) {
      this.hud.updatePosition(this.karts[this.playerIndex].position);
      this.hud.updateLap(this.karts[this.playerIndex].lap, this.maxLaps);
      this.hud.updateSpeed(this.karts[this.playerIndex].speed);
    }
  }

  checkFinish() {
    const player = this.karts[this.playerIndex];
    if (player && player.lap >= this.maxLaps && player.progress > 0.9 && !player.finished) {
      player.finished = true;
      player.finishTime = performance.now() - this.raceStartTime;
      this.finishRace();
    }
  }

  finishRace() {
    this.state = GAME_STATES.FINISHED;
    this.audio.stopEngine();
    this.audio.playFinish();
    
    for (const kart of this.karts) {
      if (!kart.finished) {
        kart.finished = true;
        kart.finishTime = performance.now() - this.raceStartTime + Math.random() * 5000 + 2000;
      }
    }
    
    const sorted = [...this.karts].sort((a, b) => a.finishTime - b.finishTime);
    const playerPos = sorted.findIndex(k => k.index === this.playerIndex) + 1;
    const message = playerPos === 1 ? 'YOU WON!' : `FINISHED ${playerPos}${['st','nd','rd','th','th','th','th','th'][playerPos-1]}`;
    
    this.hud.showResults(message, sorted, this.playerIndex);
  }

  updateCamera() {
    const player = this.karts[this.playerIndex];
    if (player) {
      let shake = 0;
      if (player.screenShake > 0.3) shake = player.screenShake;
      this.renderer.setCamera(player.x, player.y, shake);
    }
  }

  updateAudio(dt) {
    const player = this.karts[this.playerIndex];
    if (player && this.state === GAME_STATES.PLAYING) {
      this.audio.updateEngine(player.speed, player.maxSpeed, player.boostTimer > 0);
    }
  }

  render() {
    this.renderer.beginFrame();
    
    const camera = this.renderer.getCamera();
    this.track.render(this.renderer.getContext(), camera);
    
    for (const kart of this.karts) {
      kart.render(this.renderer.getContext(), camera);
    }
    
    this.renderer.endFrame();
    
    this.hud.renderMinimap(this.track, this.karts, this.playerIndex);
  }

  loop(timestamp) {
    const dt = Math.min((timestamp - (this.lastTime || timestamp)) / 1000, 1/30);
    this.lastTime = timestamp;
    
    this.update(dt);
    this.render();
    
    requestAnimationFrame((ts) => this.loop(ts));
  }
}

document.addEventListener('DOMContentLoaded', () => {
  new Game();
});
