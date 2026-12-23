export class HUD {
  constructor() {
    this.lapCounter = document.getElementById('lap-counter');
    this.position = document.getElementById('position');
    this.speedometer = document.getElementById('speedometer');
    this.minimap = document.getElementById('minimap');
    this.itemDisplay = document.getElementById('item-display');
    this.countdown = document.getElementById('countdown');
    this.startScreen = document.getElementById('start-screen');
    this.pauseMenu = document.getElementById('pause-menu');
    this.resultsScreen = document.getElementById('results-screen');
    this.resultMessage = document.getElementById('result-message');
    this.resultsList = document.getElementById('results-list');
    
    this.minimapCtx = this.minimap.getContext('2d');
  }

  updateLap(lap, maxLaps) {
    this.lapCounter.textContent = `Lap ${Math.min(lap + 1, maxLaps)}/${maxLaps}`;
  }

  updatePosition(pos) {
    const suffixes = ['st', 'nd', 'rd', 'th', 'th', 'th', 'th', 'th'];
    this.position.textContent = `${pos}${suffixes[pos - 1] || 'th'}`;
  }

  updateSpeed(speed) {
    this.speedometer.textContent = `${Math.round(speed)} km/h`;
  }

  updateItem(item) {
    const icons = { boost: '⚡', shield: '🛡', slick: '💧', homing: '✨' };
    const colors = { boost: '#ffaa00', shield: '#00c8ff', slick: '#8b6914', homing: '#ff33aa' };
    if (item) {
      this.itemDisplay.textContent = icons[item] || '?';
      this.itemDisplay.style.borderColor = colors[item] || '#ffaa00';
      this.itemDisplay.style.color = colors[item] || '#ffaa00';
    } else {
      this.itemDisplay.textContent = '—';
      this.itemDisplay.style.borderColor = '#ffaa00';
      this.itemDisplay.style.color = '#ffaa00';
    }
  }

  showCountdown(num) {
    this.countdown.textContent = num > 0 ? num : 'GO!';
    this.countdown.classList.add('visible');
  }

  hideCountdown() {
    this.countdown.classList.remove('visible');
  }

  showStartScreen() {
    this.startScreen.classList.remove('hidden');
  }

  hideStartScreen() {
    this.startScreen.classList.add('hidden');
  }

  showPauseMenu() {
    this.pauseMenu.classList.remove('hidden');
  }

  hidePauseMenu() {
    this.pauseMenu.classList.add('hidden');
  }

  showResults(message, results, playerIndex) {
    this.resultMessage.textContent = message;
    this.resultsList.innerHTML = '';
    
    results.forEach((result, i) => {
      const row = document.createElement('div');
      row.className = `result-row${i === 0 ? ' winner' : ''}`;
      const isPlayer = result.index === playerIndex;
      row.innerHTML = `
        <span class="pos">${i + 1}${['st','nd','rd','th','th','th','th','th'][i]}</span>
        <span class="name" style="color: ${isPlayer ? '#ffaa00' : result.color}">${isPlayer ? 'YOU' : 'CPU ' + (result.index + 1)}</span>
        <span class="time">${result.finished ? this.formatTime(result.finishTime) : 'DNF'}</span>
      `;
      this.resultsList.appendChild(row);
    });
    
    this.resultsScreen.classList.remove('hidden');
  }

  hideResults() {
    this.resultsScreen.classList.add('hidden');
  }

  formatTime(ms) {
    const minutes = Math.floor(ms / 60000);
    const seconds = Math.floor((ms % 60000) / 1000);
    const centis = Math.floor((ms % 1000) / 10);
    return `${minutes}:${seconds.toString().padStart(2, '0')}.${centis.toString().padStart(2, '0')}`;
  }

  renderMinimap(track, karts, playerIndex) {
    track.renderMinimap(this.minimapCtx, karts, playerIndex);
  }
}
