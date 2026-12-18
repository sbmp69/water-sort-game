import './styles.css';
import { BoardCanvas } from './engine/boardCanvas';
import {
  canPour,
  generateLevel,
  hasAnyValidMove,
  isLevelWon,
  isTubeComplete
} from './engine/levelGenerator';
import {
  BACKGROUND_THEMES,
  MoveRecord,
  ScreenName,
  TUBE_CAPACITY,
  TUBE_THEMES,
  TubeState
} from './engine/types';
import { initAds, purchaseRemoveAds, showInterstitialIfDue, showRewardedAd } from './services/ads';
import { loadProgress, PlayerProgress, saveProgress } from './state/storage';
import { feedback } from './utils/feedback';

const app = document.getElementById('app')!;

let progress: PlayerProgress = loadProgress();
let screen: ScreenName = 'home';
let tubes: TubeState[] = [];
let history: MoveRecord[] = [];
let selectedIndex: number | null = null;
let boardCanvas: BoardCanvas | null = null;
let modal: 'win' | 'deadlock' | 'themes' | 'settings' | null = null;
let levelPage = 0;

function applyTheme(): void {
  const bg = BACKGROUND_THEMES.find((b) => b.id === progress.selectedBackground) || BACKGROUND_THEMES[0];
  document.documentElement.style.setProperty('--bg', bg.bg);
  feedback.soundEnabled = progress.soundEnabled;
  feedback.hapticsEnabled = progress.hapticsEnabled;
}

function startLevel(level: number): void {
  progress.currentLevel = level;
  saveProgress(progress);
  tubes = generateLevel(level);
  history = [];
  selectedIndex = null;
  modal = null;
  screen = 'game';
  render();
}

function handleTubeTap(index: number): void {
  if (modal || !boardCanvas || boardCanvas.isAnimating()) return;

  if (selectedIndex === null) {
    if (tubes[index].layers.length === 0 || isTubeComplete(tubes[index])) return;
    selectedIndex = index;
    feedback.playTap();
    feedback.tapHaptic();
    boardCanvas.setState(tubes, selectedIndex, progress.selectedTubeTheme);
    return;
  }

  if (selectedIndex === index) {
    selectedIndex = null;
    feedback.playTap();
    boardCanvas.setState(tubes, null, progress.selectedTubeTheme);
    return;
  }

  const fromIdx = selectedIndex;
  const toIdx = index;
  if (!canPour(tubes[fromIdx], tubes[toIdx])) {
    selectedIndex = tubes[toIdx].layers.length > 0 && !isTubeComplete(tubes[toIdx]) ? toIdx : null;
    feedback.playTap();
    boardCanvas.setState(tubes, selectedIndex, progress.selectedTubeTheme);
    return;
  }

  // Execute pour
  const src = tubes[fromIdx];
  const dst = tubes[toIdx];
  const color = src.layers[src.layers.length - 1];
  let runLen = 0;
  for (let i = src.layers.length - 1; i >= 0 && src.layers[i] === color; i--) {
    runLen++;
  }
  const count = Math.min(runLen, TUBE_CAPACITY - dst.layers.length);

  history.push({
    from: fromIdx,
    to: toIdx,
    color,
    count,
    prevFromHidden: src.hiddenCount,
    prevToHidden: dst.hiddenCount
  });

  selectedIndex = null;
  feedback.playPour();
  feedback.tapHaptic();

  boardCanvas.playPourAnimation(fromIdx, toIdx, color, count, () => {
    for (let m = 0; m < count; m++) {
      dst.layers.push(src.layers.pop()!);
    }
    if (src.hiddenCount > 0 && src.hiddenCount >= src.layers.length) {
      src.hiddenCount = Math.max(0, src.layers.length - 1);
    }

    boardCanvas?.setState(tubes, null, progress.selectedTubeTheme);

    if (isTubeComplete(dst)) {
      feedback.playTubeComplete();
      feedback.sealHaptic();
      boardCanvas?.spawnConfetti(toIdx);
    }

    if (isLevelWon(tubes)) {
      onLevelComplete();
    } else if (!hasAnyValidMove(tubes)) {
      modal = 'deadlock';
      renderModal();
    }
  });
}

function onLevelComplete(): void {
  feedback.playWinChord();
  boardCanvas?.spawnConfetti();
  if (!progress.completedLevels.includes(progress.currentLevel)) {
    progress.completedLevels.push(progress.currentLevel);
  }
  if (progress.currentLevel >= progress.highestUnlockedLevel) {
    progress.highestUnlockedLevel = progress.currentLevel + 1;
  }
  progress.coins += 25;
  saveProgress(progress);
  showInterstitialIfDue(progress.adsRemoved);
  setTimeout(() => {
    modal = 'win';
    renderModal();
  }, 550);
}

function handleUndo(): void {
  if (history.length === 0 || (boardCanvas && boardCanvas.isAnimating())) return;
  if (progress.undoCount <= 0) {
    showRewardedAd('extra_undo').then((ok) => {
      if (ok) {
        progress.undoCount += 5;
        saveProgress(progress);
        render();
      }
    });
    return;
  }
  const last = history.pop()!;
  for (let i = 0; i < last.count; i++) {
    tubes[last.from].layers.push(tubes[last.to].layers.pop()!);
  }
  tubes[last.from].hiddenCount = last.prevFromHidden;
  tubes[last.to].hiddenCount = last.prevToHidden;
  progress.undoCount--;
  saveProgress(progress);
  modal = null;
  render();
}

function handleAddTube(): void {
  if (tubes.length >= 14) return;
  if (progress.extraTubeCount > 0) {
    progress.extraTubeCount--;
    tubes.push({ layers: [], hiddenCount: 0 });
    saveProgress(progress);
    modal = null;
    render();
    return;
  }
  showRewardedAd('extra_tube').then((ok) => {
    if (ok) {
      tubes.push({ layers: [], hiddenCount: 0 });
      modal = null;
      render();
    }
  });
}

function render(): void {
  applyTheme();
  if (boardCanvas) {
    boardCanvas.destroy();
    boardCanvas = null;
  }

  if (screen === 'home') {
    app.innerHTML = `
      <div class="screen">
        <div class="home-center">
          <div class="logo-vial">
            <span style="background:#F43F5E"></span>
            <span style="background:#2563EB"></span>
            <span style="background:#10B981"></span>
            <span style="background:#F59E0B"></span>
          </div>
          <div>
            <h1 class="title">Pour Craft</h1>
            <p class="subtitle">Minimalist Water Sort Puzzle</p>
          </div>
          <button id="play-btn" class="btn btn-primary">Play Level ${progress.currentLevel}</button>
          <div class="home-actions">
            <button id="levels-btn" class="btn btn-secondary">Levels</button>
            <button id="themes-btn" class="btn btn-secondary">Themes</button>
            <button id="settings-btn" class="btn btn-secondary">Settings</button>
          </div>
        </div>
      </div>
    `;
    document.getElementById('play-btn')!.onclick = () => startLevel(progress.currentLevel);
    document.getElementById('levels-btn')!.onclick = () => {
      levelPage = Math.floor((progress.currentLevel - 1) / 50);
      screen = 'levels';
      render();
    };
    document.getElementById('themes-btn')!.onclick = () => {
      modal = 'themes';
      renderModal();
    };
    document.getElementById('settings-btn')!.onclick = () => {
      modal = 'settings';
      renderModal();
    };
  } else if (screen === 'levels') {
    const start = levelPage * 50 + 1;
    const end = Math.min(1000, start + 49);
    let cells = '';
    for (let lvl = start; lvl <= end; lvl++) {
      const completed = progress.completedLevels.includes(lvl);
      const isCurrent = lvl === progress.currentLevel;
      const locked = lvl > progress.highestUnlockedLevel;
      const cls = locked ? 'locked' : isCurrent ? 'current' : completed ? 'completed' : '';
      cells += `<button class="level-cell ${cls}" data-lvl="${lvl}" ${locked ? 'disabled' : ''}>${lvl}</button>`;
    }

    app.innerHTML = `
      <div class="screen">
        <div class="hud-top">
          <button id="back-home" class="icon-btn">←</button>
          <div class="pill">Levels ${start}–${end}</div>
          <div class="pill">🪙 ${progress.coins}</div>
        </div>
        <div class="levels-grid">${cells}</div>
        <div class="hud-bottom">
          <button id="prev-page" class="btn btn-secondary" ${levelPage === 0 ? 'disabled' : ''}>Prev 50</button>
          <button id="next-page" class="btn btn-secondary" ${end >= 1000 ? 'disabled' : ''}>Next 50</button>
        </div>
      </div>
    `;
    document.getElementById('back-home')!.onclick = () => {
      screen = 'home';
      render();
    };
    document.getElementById('prev-page')!.onclick = () => {
      if (levelPage > 0) {
        levelPage--;
        render();
      }
    };
    document.getElementById('next-page')!.onclick = () => {
      if (end < 1000) {
        levelPage++;
        render();
      }
    };
    document.querySelectorAll('.level-cell:not(.locked)').forEach((el) => {
      el.addEventListener('click', () => {
        const lvl = Number((el as HTMLElement).dataset.lvl);
        startLevel(lvl);
      });
    });
  } else {
    app.innerHTML = `
      <div class="screen">
        <div class="hud-top">
          <button id="home-btn" class="icon-btn">🏠</button>
          <div class="pill">Level ${progress.currentLevel}</div>
          <div class="pill">🪙 ${progress.coins}</div>
          <button id="restart-btn" class="icon-btn">↻</button>
          <button id="game-settings-btn" class="icon-btn">⚙️</button>
        </div>
        <div class="board-stage">
          <canvas id="board-canvas"></canvas>
        </div>
        <div class="hud-bottom">
          <button id="undo-btn" class="action-btn">
            <span>↩️ Undo</span>
            <span class="badge">${progress.undoCount > 0 ? progress.undoCount : 'Ad'}</span>
          </button>
          <button id="add-tube-btn" class="action-btn">
            <span>🧪 +1 Tube</span>
            <span class="badge">${progress.extraTubeCount > 0 ? progress.extraTubeCount : 'Ad'}</span>
          </button>
          <button id="sound-toggle-btn" class="action-btn">
            <span>${progress.soundEnabled ? '🔊 Sound' : '🔇 Muted'}</span>
          </button>
        </div>
      </div>
    `;

    const canvas = document.getElementById('board-canvas') as HTMLCanvasElement;
    boardCanvas = new BoardCanvas(canvas, handleTubeTap);
    boardCanvas.setState(tubes, selectedIndex, progress.selectedTubeTheme);

    document.getElementById('home-btn')!.onclick = () => {
      screen = 'home';
      render();
    };
    document.getElementById('restart-btn')!.onclick = () => startLevel(progress.currentLevel);
    document.getElementById('game-settings-btn')!.onclick = () => {
      modal = 'settings';
      renderModal();
    };
    document.getElementById('undo-btn')!.onclick = handleUndo;
    document.getElementById('add-tube-btn')!.onclick = handleAddTube;
    document.getElementById('sound-toggle-btn')!.onclick = () => {
      progress.soundEnabled = !progress.soundEnabled;
      saveProgress(progress);
      render();
    };
  }

  renderModal();
}

function renderModal(): void {
  const existing = document.getElementById('modal-root');
  if (existing) existing.remove();
  if (!modal) return;

  const backdrop = document.createElement('div');
  backdrop.id = 'modal-root';
  backdrop.className = 'modal-backdrop';

  if (modal === 'win') {
    backdrop.innerHTML = `
      <div class="modal-card">
        <h2>Level ${progress.currentLevel} Complete!</h2>
        <p>You earned +25 coins 🪙</p>
        <button id="double-coins-btn" class="btn btn-secondary">2x Coins (Watch Ad)</button>
        <button id="next-lvl-btn" class="btn btn-primary">Next Level</button>
      </div>
    `;
    app.appendChild(backdrop);
    document.getElementById('double-coins-btn')!.onclick = async () => {
      const ok = await showRewardedAd('double_coins');
      if (ok) {
        progress.coins += 25;
        saveProgress(progress);
        startLevel(progress.currentLevel + 1);
      }
    };
    document.getElementById('next-lvl-btn')!.onclick = () => startLevel(progress.currentLevel + 1);
  } else if (modal === 'deadlock') {
    backdrop.innerHTML = `
      <div class="modal-card">
        <h2>Out of Moves</h2>
        <p>No valid pours remain. Undo, add an extra tube, or restart.</p>
        <button id="dl-undo" class="btn btn-secondary">Undo Last Move</button>
        <button id="dl-tube" class="btn btn-primary">+1 Empty Tube</button>
        <button id="dl-restart" class="btn btn-secondary">Restart Level</button>
      </div>
    `;
    app.appendChild(backdrop);
    document.getElementById('dl-undo')!.onclick = handleUndo;
    document.getElementById('dl-tube')!.onclick = handleAddTube;
    document.getElementById('dl-restart')!.onclick = () => startLevel(progress.currentLevel);
  } else if (modal === 'themes') {
    const tubeBtns = TUBE_THEMES.map((t) => {
      const unlocked = progress.unlockedTubeThemes.includes(t.id);
      const selected = progress.selectedTubeTheme === t.id;
      return `<button class="btn btn-secondary" data-tube="${t.id}">
        ${t.name} ${selected ? '✓' : unlocked ? '' : `(🪙 ${t.cost})`}
      </button>`;
    }).join('');

    const bgBtns = BACKGROUND_THEMES.map((b) => {
      const unlocked = progress.unlockedBackgrounds.includes(b.id);
      const selected = progress.selectedBackground === b.id;
      return `<button class="btn btn-secondary" data-bg="${b.id}">
        ${b.name} ${selected ? '✓' : unlocked ? '' : `(🪙 ${b.cost})`}
      </button>`;
    }).join('');

    backdrop.innerHTML = `
      <div class="modal-card">
        <h2>Themes Shop (🪙 ${progress.coins})</h2>
        <p>Tube Shapes</p>
        ${tubeBtns}
        <p>Backgrounds</p>
        ${bgBtns}
        <button id="close-modal" class="btn btn-primary">Done</button>
      </div>
    `;
    app.appendChild(backdrop);
    backdrop.querySelectorAll('[data-tube]').forEach((el) => {
      el.addEventListener('click', () => {
        const id = (el as HTMLElement).dataset.tube as PlayerProgress['selectedTubeTheme'];
        const theme = TUBE_THEMES.find((t) => t.id === id)!;
        if (progress.unlockedTubeThemes.includes(id)) {
          progress.selectedTubeTheme = id;
        } else if (progress.coins >= theme.cost) {
          progress.coins -= theme.cost;
          progress.unlockedTubeThemes.push(id);
          progress.selectedTubeTheme = id;
        }
        saveProgress(progress);
        render();
      });
    });
    backdrop.querySelectorAll('[data-bg]').forEach((el) => {
      el.addEventListener('click', () => {
        const id = (el as HTMLElement).dataset.bg!;
        const bg = BACKGROUND_THEMES.find((b) => b.id === id)!;
        if (progress.unlockedBackgrounds.includes(id)) {
          progress.selectedBackground = id;
        } else if (progress.coins >= bg.cost) {
          progress.coins -= bg.cost;
          progress.unlockedBackgrounds.push(id);
          progress.selectedBackground = id;
        }
        saveProgress(progress);
        render();
      });
    });
    document.getElementById('close-modal')!.onclick = () => {
      modal = null;
      renderModal();
    };
  } else if (modal === 'settings') {
    backdrop.innerHTML = `
      <div class="modal-card">
        <h2>Settings</h2>
        <div class="setting-row">
          <span>Sound Effects</span>
          <button id="set-sound" class="btn btn-secondary">${progress.soundEnabled ? 'ON' : 'OFF'}</button>
        </div>
        <div class="setting-row">
          <span>Haptics</span>
          <button id="set-haptics" class="btn btn-secondary">${progress.hapticsEnabled ? 'ON' : 'OFF'}</button>
        </div>
        <button id="remove-ads-btn" class="btn btn-secondary" ${progress.adsRemoved ? 'disabled' : ''}>
          ${progress.adsRemoved ? 'Ads Removed ✓' : 'Remove Ads (IAP)'}
        </button>
        <button id="close-modal" class="btn btn-primary">Close</button>
      </div>
    `;
    app.appendChild(backdrop);
    document.getElementById('set-sound')!.onclick = () => {
      progress.soundEnabled = !progress.soundEnabled;
      saveProgress(progress);
      render();
    };
    document.getElementById('set-haptics')!.onclick = () => {
      progress.hapticsEnabled = !progress.hapticsEnabled;
      saveProgress(progress);
      render();
    };
    document.getElementById('remove-ads-btn')!.onclick = async () => {
      const ok = await purchaseRemoveAds();
      if (ok) {
        progress.adsRemoved = true;
        saveProgress(progress);
        renderModal();
      }
    };
    document.getElementById('close-modal')!.onclick = () => {
      modal = null;
      renderModal();
    };
  }
}

initAds(progress.adsRemoved);
render();
