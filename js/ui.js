(() => {
  class UIManager {
    constructor(game) {
      this.game = game;
      this.resetArmed = false;
      this.resetTimer = null;

      this.screens = {
        MAIN_MENU: document.getElementById('screen-menu'),
        LEVEL_SELECT: document.getElementById('screen-levels'),
        TUTORIAL: document.getElementById('screen-tutorial'),
        SETTINGS: document.getElementById('screen-settings'),
        PAUSED: document.getElementById('screen-pause'),
        LEVEL_COMPLETED: document.getElementById('screen-complete'),
        GAME_OVER: document.getElementById('screen-gameover'),
        FINAL_VICTORY: document.getElementById('screen-victory'),
      };

      this.hud = {
        root: document.getElementById('hud-overlay'),
        levelBadge: document.getElementById('hud-level-badge'),
        levelName: document.getElementById('hud-level-name'),
        objective: document.getElementById('hud-objective'),
        waterCard: document.getElementById('hud-water-card'),
        waterTimer: document.getElementById('hud-water-timer'),
        waterBarWrap: document.getElementById('hud-water-bar-wrap'),
        waterFill: document.getElementById('hud-water-fill'),
        waterMarkers: document.getElementById('hud-water-markers'),
        waterStatus: document.getElementById('hud-water-status'),
        progress: document.getElementById('hud-constellation-progress'),
        leversList: document.getElementById('hud-levers-list'),
        banner: document.getElementById('hud-alert-banner'),
        soundIcon: document.getElementById('hud-sound-icon'),
      };

      this._bindEvents();
    }

    _bindEvents() {
      const g = this.game;

      // Main Menu
      document.getElementById('btn-start-game').addEventListener('click', () => {
        g.audio.playClick();
        g.startLevel(1);
      });
      document.getElementById('btn-continue-game').addEventListener('click', () => {
        g.audio.playClick();
        g.continueGame();
      });
      document.getElementById('btn-level-select').addEventListener('click', () => {
        g.audio.playClick();
        g.setState('LEVEL_SELECT');
      });
      document.getElementById('btn-how-to-play').addEventListener('click', () => {
        g.audio.playClick();
        g.openTutorial('MAIN_MENU');
      });
      document.getElementById('btn-settings').addEventListener('click', () => {
        g.audio.playClick();
        g.openSettings('MAIN_MENU');
      });
      document.getElementById('btn-menu-sound').addEventListener('click', () => {
        g.toggleMute();
        g.audio.playClick();
      });

      // Generic Back buttons
      document.querySelectorAll('[data-nav]').forEach((btn) => {
        btn.addEventListener('click', () => {
          g.audio.playClick();
          g.setState(btn.dataset.nav);
        });
      });

      // Tutorial
      document.getElementById('btn-tutorial-close').addEventListener('click', () => {
        g.audio.playClick();
        g.completeTutorialAndReturn();
      });
      document.getElementById('btn-tutorial-play').addEventListener('click', () => {
        g.audio.playClick();
        g.markTutorialDone();
        g.startLevel(1);
      });

      // Settings
      document.getElementById('btn-settings-close').addEventListener('click', () => {
        g.audio.playClick();
        g.closeSettings();
      });
      document.getElementById('btn-setting-mute').addEventListener('click', () => {
        g.toggleMute();
        g.audio.playClick();
      });
      document.getElementById('range-ambience').addEventListener('input', (e) => {
        g.updateSetting('ambienceVolume', Number(e.target.value) / 100);
      });
      document.getElementById('range-sfx').addEventListener('input', (e) => {
        g.updateSetting('sfxVolume', Number(e.target.value) / 100);
      });
      document.getElementById('btn-setting-fx').addEventListener('click', () => {
        g.audio.playClick();
        g.updateSetting('highFx', !g.saveData.settings.highFx);
      });
      document.getElementById('btn-reset-save').addEventListener('click', () => {
        const btn = document.getElementById('btn-reset-save');
        if (!this.resetArmed) {
          this.resetArmed = true;
          btn.textContent = 'Confirm Reset?';
          clearTimeout(this.resetTimer);
          this.resetTimer = setTimeout(() => {
            this.resetArmed = false;
            btn.textContent = 'Reset Data';
          }, 3000);
          return;
        }
        this.resetArmed = false;
        clearTimeout(this.resetTimer);
        btn.textContent = 'Reset Data';
        g.resetProgress();
        g.audio.playClick();
      });

      // HUD Controls
      document.getElementById('btn-hud-restart').addEventListener('click', () => {
        g.audio.playClick();
        g.restartLevel();
      });
      document.getElementById('btn-hud-sound').addEventListener('click', () => {
        g.toggleMute();
        g.audio.playClick();
      });
      document.getElementById('btn-hud-pause').addEventListener('click', () => {
        g.audio.playClick();
        g.pauseGame();
      });

      // Pause
      document.getElementById('btn-pause-resume').addEventListener('click', () => {
        g.audio.playClick();
        g.resumeGame();
      });
      document.getElementById('btn-pause-restart').addEventListener('click', () => {
        g.audio.playClick();
        g.restartLevel();
      });
      document.getElementById('btn-pause-howto').addEventListener('click', () => {
        g.audio.playClick();
        g.openTutorial('PAUSED');
      });
      document.getElementById('btn-pause-settings').addEventListener('click', () => {
        g.audio.playClick();
        g.openSettings('PAUSED');
      });
      document.getElementById('btn-pause-menu').addEventListener('click', () => {
        g.audio.playClick();
        g.setState('MAIN_MENU');
      });

      // Level Complete
      document.getElementById('btn-complete-next').addEventListener('click', () => {
        g.audio.playClick();
        g.advanceAfterComplete();
      });
      document.getElementById('btn-complete-replay').addEventListener('click', () => {
        g.audio.playClick();
        g.restartLevel();
      });
      document.getElementById('btn-complete-menu').addEventListener('click', () => {
        g.audio.playClick();
        g.setState('MAIN_MENU');
      });

      // Game Over
      document.getElementById('btn-gameover-restart').addEventListener('click', () => {
        g.audio.playClick();
        g.restartLevel();
      });
      document.getElementById('btn-gameover-levels').addEventListener('click', () => {
        g.audio.playClick();
        g.setState('LEVEL_SELECT');
      });
      document.getElementById('btn-gameover-menu').addEventListener('click', () => {
        g.audio.playClick();
        g.setState('MAIN_MENU');
      });

      // Final Victory
      document.getElementById('btn-victory-replay').addEventListener('click', () => {
        g.audio.playClick();
        g.startLevel(1);
      });
      document.getElementById('btn-victory-levels').addEventListener('click', () => {
        g.audio.playClick();
        g.setState('LEVEL_SELECT');
      });
      document.getElementById('btn-victory-menu').addEventListener('click', () => {
        g.audio.playClick();
        g.setState('MAIN_MENU');
      });
    }

    syncState(state, saveData) {
      Object.entries(this.screens).forEach(([key, el]) => {
        if (!el) return;
        el.classList.toggle('active', key === state);
      });

      const showHud = state === 'PLAYING' || state === 'PAUSED';
      this.hud.root.classList.toggle('hidden', !showHud);

      this.syncSettingsUI(saveData);
      if (state === 'MAIN_MENU') this.syncMenuUI(saveData);
      if (state === 'LEVEL_SELECT') this.renderLevelSelect(saveData);
    }

    syncMenuUI(saveData) {
      const levels = Object.values(saveData.levels || {});
      const totalBest = levels.reduce((sum, l) => sum + (l.bestScore || 0), 0);
      const totalStars = levels.reduce((sum, l) => sum + (l.bestStars || 0), 0);
      const maxStars = levels.length * 3;

      document.getElementById('menu-progress-summary').textContent =
        `Total Best Score: ${totalBest.toLocaleString()} • Stars: ${totalStars} / ${maxStars}`;

      const contBtn = document.getElementById('btn-continue-game');
      const hasProgress = (saveData.levels[1] && saveData.levels[1].completed) || saveData.unlockedLevel > 1;
      contBtn.textContent = hasProgress
        ? `Continue (Level ${saveData.unlockedLevel})`
        : 'Continue (Level 1)';
    }

    syncSettingsUI(saveData) {
      const s = saveData.settings;
      const muted = Boolean(s.muted);
      document.getElementById('btn-menu-sound').textContent = `Sound: ${muted ? 'OFF' : 'ON'}`;
      document.getElementById('btn-setting-mute').textContent = muted ? 'OFF' : 'ON';
      this.hud.soundIcon.textContent = muted ? '🔇' : '🔊';
      document.getElementById('range-ambience').value = Math.round(s.ambienceVolume * 100);
      document.getElementById('range-sfx').value = Math.round(s.sfxVolume * 100);
      document.getElementById('btn-setting-fx').textContent = s.highFx ? 'HIGH' : 'BALANCED';
    }

    renderLevelSelect(saveData) {
      const grid = document.getElementById('levels-grid');
      grid.innerHTML = '';

      const levelIds = Object.keys(window.MonsoonApp.Levels)
        .map(Number)
        .sort((a, b) => a - b);

      levelIds.forEach((lvlId) => {
        const def = window.MonsoonApp.Levels[lvlId];
        const prog = saveData.levels[lvlId] || { completed: false, bestScore: 0, bestStars: 0, bestTime: null };
        const unlocked = lvlId <= saveData.unlockedLevel;
        const stars = '★'.repeat(prog.bestStars) + '☆'.repeat(3 - prog.bestStars);

        const card = document.createElement('div');
        card.className = `level-card ${unlocked ? '' : 'locked'}`;
        card.innerHTML = `
          <div class="level-card-top">
            <span class="hud-eyebrow">LEVEL ${def.id} • ${def.difficulty.toUpperCase()}</span>
            <span class="level-stars">${stars}</span>
          </div>
          <h3>${def.name}</h3>
          <div class="level-meta">${def.description}</div>
          <div class="level-score-line">
            ${
              prog.completed
                ? `Best Score: ${prog.bestScore.toLocaleString()}${prog.bestTime ? ` • Best Time: ${prog.bestTime}s` : ''}`
                : unlocked
                  ? 'Ready to Play'
                  : `Complete Level ${lvlId - 1} to Unlock`
            }
          </div>
          <button class="btn ${unlocked ? 'btn-primary' : 'btn-ghost'} btn-sm" ${unlocked ? '' : 'disabled'}>
            ${unlocked ? (prog.completed ? 'Replay Level' : 'Play Level') : 'Locked'}
          </button>
        `;

        if (unlocked) {
          card.querySelector('button').addEventListener('click', () => {
            this.game.audio.playClick();
            this.game.startLevel(lvlId);
          });
        }
        grid.appendChild(card);
      });
    }

    initHudForLevel(level) {
      this.hud.levelBadge.textContent = `LEVEL ${level.id}`;
      this.hud.levelName.textContent = level.name;

      // Water markers for each 10-second stage
      this.hud.waterMarkers.innerHTML = '';
      for (let i = 1; i < level.maxWaterStages; i++) {
        this.hud.waterMarkers.appendChild(document.createElement('span'));
      }
      this.hideBanner();
    }

    updateHud(snapshot) {
      const { level, waterStage, waterCountdown, waterRatio, mechanisms, drainLevers, portals } = snapshot;

      const solvedPortals = portals.filter((p) => p.opened).length;
      this.hud.progress.textContent = `${solvedPortals} / ${portals.length}`;

      if (level.id === 1) {
        const m = mechanisms[0];
        this.hud.objective.textContent = m.locked
          ? 'Celestial sky portal awakening!'
          : m.isAligned
            ? 'Stars aligned! Press SPACE or click LOCK.'
            : "Align the star-wheel to match Rohini's Monsoon Arc.";
      } else {
        const remaining = mechanisms.filter((m) => !m.locked).length;
        this.hud.objective.textContent =
          remaining === 0
            ? 'All sky portals awakened!'
            : `Solve lower levers first — ${remaining} mechanism${remaining > 1 ? 's' : ''} remaining.`;
      }

      // Water HUD
      const pct = Math.round(Math.min(1, Math.max(0, waterRatio)) * 100);
      this.hud.waterFill.style.width = `${pct}%`;
      this.hud.waterBarWrap.setAttribute('aria-valuenow', String(pct));
      this.hud.waterTimer.textContent = `Next rise: ${Math.max(0, waterCountdown).toFixed(1)}s`;
      this.hud.waterTimer.classList.toggle('imminent', waterCountdown > 0 && waterCountdown <= 2.5);

      this.hud.waterFill.classList.remove('caution', 'danger');
      this.hud.waterCard.classList.remove('warning', 'danger');
      if (waterRatio >= 0.75) {
        this.hud.waterFill.classList.add('danger');
        this.hud.waterCard.classList.add('danger');
        this.hud.waterStatus.textContent = `CRITICAL OVERFLOW RISK — Tier ${waterStage} / ${level.maxWaterStages}`;
      } else if (waterRatio >= 0.45) {
        this.hud.waterFill.classList.add('caution');
        this.hud.waterCard.classList.add('warning');
        this.hud.waterStatus.textContent = `Rising Runoff — Tier ${waterStage} / ${level.maxWaterStages}`;
      } else {
        this.hud.waterStatus.textContent = `Safe Level — Tier ${waterStage} / ${level.maxWaterStages}`;
      }

      // Control lever status pills
      const pills = [];
      for (const d of drainLevers) {
        const cls = d.pulled ? 'locked' : d.submerged ? 'submerged' : 'active';
        const stateTxt = d.pulled ? 'Open' : d.submerged ? 'Flooded' : '10s';
        pills.push(`<span class="lever-pill ${cls}">${d.shortLabel}: ${stateTxt}</span>`);
      }
      for (const m of mechanisms) {
        const cls = m.locked ? 'locked' : m.submerged ? 'submerged' : 'active';
        const focusedCls = !m.locked && !m.submerged && m.id === snapshot.activeMechId ? ' focused' : '';
        const stateTxt = m.locked ? 'Locked' : m.submerged ? 'Submerged' : m.isAligned ? 'Ready' : 'Active';
        pills.push(`<span class="lever-pill ${cls}${focusedCls}">${m.shortLabel}: ${stateTxt}</span>`);
      }
      this.hud.leversList.innerHTML = pills.join('');
    }

    showBanner(text, variant = 'info', duration = 2.6) {
      this.hud.banner.textContent = text;
      this.hud.banner.className = `hud-banner ${variant}`;
      clearTimeout(this._bannerTimeout);
      if (duration > 0) {
        this._bannerTimeout = setTimeout(() => this.hideBanner(), duration * 1000);
      }
    }

    hideBanner() {
      this.hud.banner.classList.add('hidden');
    }

    showLevelComplete(result) {
      document.getElementById('complete-title').textContent = `Level ${result.levelId} Complete!`;
      document.getElementById('complete-stars').textContent =
        '★'.repeat(result.stars) + '☆'.repeat(3 - result.stars);
      document.getElementById('complete-rating').textContent =
        `Performance Rating: ${result.rating}${result.isNewHigh ? ' • NEW HIGH SCORE!' : ''}`;
      const totalLevels = this.game.CONFIG.TOTAL_LEVELS || Object.keys(window.MonsoonApp.Levels).length;
      document.getElementById('btn-complete-next').textContent =
        result.levelId < totalLevels ? `Proceed to Level ${result.levelId + 1}` : 'View Final Victory';

      document.getElementById('complete-breakdown').innerHTML = `
        <div class="score-row"><span>Completion Time</span><span>${result.elapsed.toFixed(1)}s</span></div>
        <div class="score-row"><span>Stage Completion</span><span>+${result.baseScore}</span></div>
        <div class="score-row"><span>Water Safety Bonus</span><span>+${result.waterBonus}</span></div>
        <div class="score-row"><span>Speed &amp; Time Bonus</span><span>+${result.timeBonus}</span></div>
        <div class="score-row"><span>Precision Accuracy Bonus</span><span>+${result.accuracyBonus}</span></div>
        <div class="score-row total"><span>Total Level Score</span><span>${result.totalScore.toLocaleString()}</span></div>
      `;
    }

    showGameOver(info) {
      document.getElementById('gameover-reason').textContent = info.reason;
      document.getElementById('gameover-stats').innerHTML = `
        <div class="score-row"><span>Stage</span><span>Level ${info.levelId}: ${info.levelName}</span></div>
        <div class="score-row"><span>Constellations Aligned</span><span>${info.portalsOpened} / ${info.portalsTotal}</span></div>
        <div class="score-row"><span>Water Tier Reached</span><span>${info.waterStage} / ${info.maxWaterStages}</span></div>
        <div class="score-row"><span>Time Survived</span><span>${info.elapsed.toFixed(1)}s</span></div>
      `;
    }

    showFinalVictory(saveData) {
      const levelDefs = window.MonsoonApp.Levels;
      const levelIds = Object.keys(levelDefs).map(Number).sort((a, b) => a - b);
      let total = 0;
      let stars = 0;
      const rows = levelIds.map((id) => {
        const prog = saveData.levels[id] || { bestScore: 0, bestStars: 0 };
        total += prog.bestScore || 0;
        stars += prog.bestStars || 0;
        return `<div class="score-row"><span>Level ${id} — ${levelDefs[id].name}</span><span>${(prog.bestScore || 0).toLocaleString()} (${prog.bestStars || 0}★)</span></div>`;
      });
      const maxStars = levelIds.length * 3;
      document.getElementById('victory-stars').textContent = `${stars} / ${maxStars} ★`;
      document.getElementById('victory-summary').innerHTML = `
        ${rows.join('')}
        <div class="score-row total"><span>Combined High Score</span><span>${total.toLocaleString()}</span></div>
      `;
    }
  }

  window.MonsoonApp = window.MonsoonApp || {};
  window.MonsoonApp.UIManager = UIManager;
})();
