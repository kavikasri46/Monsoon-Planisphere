(() => {
  class MonsoonPlanisphereGame {
    constructor() {
      this.canvas = document.getElementById('game-canvas');
      this.STATES = window.MonsoonApp.GAME_STATES;
      this.CONFIG = window.MonsoonApp.CONFIG;
      this.storage = window.MonsoonApp.Storage;
      this.audio = window.MonsoonApp.Audio;
      this.levels = window.MonsoonApp.Levels;
      this.particles = window.MonsoonApp.Particles;
      this.renderer = new window.MonsoonApp.GameRenderer(this.canvas);
      this.input = new window.MonsoonApp.InputController(this.canvas, this);
      this.ui = new window.MonsoonApp.UIManager(this);

      this.state = this.STATES.INITIALIZING;
      this.returnState = this.STATES.MAIN_MENU;
      this.saveData = this.storage.load();
      this.audio.applySettings(this.saveData.settings);

      this.currentLevelId = 1;
      this.runtime = null;
      this.globalTime = 0;
      this.lastFrameTs = 0;
      this._rafId = null;

      this._initBackdrop();
      this._bindLifecycleEvents();
      this.setState(this.STATES.MAIN_MENU);
      this._startLoop();
    }

    _bindLifecycleEvents() {
      document.addEventListener('visibilitychange', () => {
        if (document.hidden && this.state === this.STATES.PLAYING) {
          this.pauseGame();
        }
      });
    }

    _initBackdrop() {
      const def = this.levels[1];
      this.backdrop = this._createLevelRuntime(def, true);
      this.particles.configure(def.rainCount, this.saveData.settings.highFx);
    }

    _createLevelRuntime(def, isMenuBackdrop = false) {
      const stepRad = (Math.PI * 2) / 8;
      const mechanisms = def.mechanisms.map((m) => ({
        ...m,
        currentStep: m.initialStep,
        visualAngle: m.initialStep * stepRad,
        targetAngle: m.initialStep * stepRad,
        isAligned: m.initialStep === m.targetStep,
        locked: false,
        submerged: false,
      }));

      const drainLevers = (def.drainLevers || []).map((d) => ({
        ...d,
        pulled: false,
        submerged: false,
      }));

      const portals = def.portals.map((p) => ({
        ...p,
        opened: false,
        openProgress: 0,
      }));

      return {
        level: def,
        isMenuBackdrop,
        time: 0,
        elapsed: 0,
        waterStage: 0,
        waterCountdown: def.waterInterval,
        waterY: def.waterHeights[0],
        targetWaterY: def.waterHeights[0],
        lightningAlpha: 0,
        lightningCooldown: 4.5,
        mechanisms,
        drainLevers,
        portals,
        activeMechId: mechanisms[0] ? mechanisms[0].id : null,
        rotationsUsed: 0,
        misclicks: 0,
        levelWonPending: false,
        victoryDelay: 0,
        floodSurgePending: false,
        floodSurgeReason: '',
        surgeDelay: 0,
      };
    }

    setState(nextState) {
      this.state = nextState;
      if (nextState !== this.STATES.PLAYING) {
        this.input.setHitTargets([]);
      }
      this.ui.syncState(nextState, this.saveData);
      if (nextState === 'MAIN_MENU' || nextState === 'LEVEL_SELECT') {
        this.audio.setRainIntensity(0.32);
        this.particles.configure(this.levels[1].rainCount, this.saveData.settings.highFx);
      }
    }

    openTutorial(fromState) {
      this.returnState = fromState || 'MAIN_MENU';
      this.setState('TUTORIAL');
    }

    completeTutorialAndReturn() {
      this.markTutorialDone();
      this.setState(this.returnState || 'MAIN_MENU');
    }

    markTutorialDone() {
      this.saveData.tutorialCompleted = true;
      this.storage.save(this.saveData);
    }

    openSettings(fromState) {
      this.returnState = fromState || 'MAIN_MENU';
      this.setState('SETTINGS');
    }

    closeSettings() {
      this.setState(this.returnState || 'MAIN_MENU');
    }

    updateSetting(key, value) {
      this.saveData.settings[key] = value;
      this.storage.save(this.saveData);
      this.audio.applySettings(this.saveData.settings);
      if (key === 'highFx') {
        const count = this.runtime ? this.runtime.level.rainCount : this.levels[1].rainCount;
        this.particles.configure(count, value);
      }
      this.ui.syncSettingsUI(this.saveData);
    }

    toggleMute() {
      this.audio.unlock();
      this.updateSetting('muted', !this.saveData.settings.muted);
    }

    resetProgress() {
      this.saveData = this.storage.reset();
      this.audio.applySettings(this.saveData.settings);
      this.particles.configure(this.levels[1].rainCount, this.saveData.settings.highFx);
      this.ui.syncState(this.state, this.saveData);
    }

    continueGame() {
      this.startLevel(this.saveData.unlockedLevel || 1);
    }

    startLevel(levelId) {
      const def = this.levels[levelId];
      if (!def) return;
      this.audio.unlock();
      this.currentLevelId = levelId;
      this.runtime = this._createLevelRuntime(def, false);
      this.particles.clearTransient();
      this.particles.configure(def.rainCount, this.saveData.settings.highFx);
      this.audio.setRainIntensity(def.rainIntensity);
      this.ui.initHudForLevel(def);
      this.setState('PLAYING');

      if (levelId === 1) {
        this.ui.showBanner("Rotate the star-wheel to match Rohini's Arc, then press SPACE.", 'info', 4.5);
      } else if (levelId === 2) {
        this.ui.showBanner('PRIORITY: Pull Drain Valve (<10s) & solve West Lower Wheel (<20s)!', 'info', 4.5);
      } else if (levelId === 3) {
        this.ui.showBanner('CLOUDBURST: Lock West Basin rings (<20s/30s) before East Ridge (<40s)!', 'info', 4.5);
      } else if (levelId === 4) {
        this.ui.showBanner('TRIPLE SLUICE: Clear floor drains (<10s), then sweep West → Center → East!', 'info', 4.5);
      } else {
        this.ui.showBanner('ZENITH FINALE: Harmonize all 4 rings from lowest tier upward!', 'info', 4.5);
      }
    }

    restartLevel() {
      this.startLevel(this.currentLevelId);
    }

    pauseGame() {
      if (this.state !== 'PLAYING') return;
      this.setState('PAUSED');
    }

    resumeGame() {
      if (this.state !== 'PAUSED') return;
      this.setState('PLAYING');
    }

    advanceAfterComplete() {
      const totalLevels = this.CONFIG.TOTAL_LEVELS || Object.keys(this.levels).length;
      if (this.currentLevelId < totalLevels) {
        this.startLevel(this.currentLevelId + 1);
      } else {
        this.ui.showFinalVictory(this.saveData);
        this.setState('FINAL_VICTORY');
      }
    }

    focusMechanism(mechId) {
      if (!this.runtime) return;
      const m = this.runtime.mechanisms.find((item) => item.id === mechId);
      if (m && !m.locked && !m.submerged) {
        this.runtime.activeMechId = mechId;
      }
    }

    cycleMechanism(dir = 1) {
      if (!this.runtime || this.state !== 'PLAYING') return;
      const available = this.runtime.mechanisms.filter((m) => !m.locked && !m.submerged);
      if (available.length <= 1) return;
      const idx = available.findIndex((m) => m.id === this.runtime.activeMechId);
      const next = available[(idx + dir + available.length) % available.length];
      this.runtime.activeMechId = next.id;
      this.audio.playClick();
    }

    rotateActive(dir) {
      if (!this.runtime || this.state !== 'PLAYING') return;
      if (!this.runtime.activeMechId) return;
      this.rotateMechanism(this.runtime.activeMechId, dir);
    }

    confirmActive() {
      if (!this.runtime || this.state !== 'PLAYING') return;
      if (!this.runtime.activeMechId) return;
      this.confirmMechanism(this.runtime.activeMechId);
    }

    rotateMechanism(mechId, dir) {
      if (!this.runtime || this.state !== 'PLAYING') return;
      if (this.runtime.levelWonPending || this.runtime.floodSurgePending) return;

      const mech = this.runtime.mechanisms.find((m) => m.id === mechId);
      if (!mech) return;
      if (mech.locked) return;
      if (mech.submerged) {
        this.audio.playError();
        this.ui.showBanner(`${mech.shortLabel} lever is submerged and locked!`, 'danger', 2.4);
        return;
      }

      const stepRad = (Math.PI * 2) / mech.steps;
      mech.currentStep = (mech.currentStep + dir + mech.steps) % mech.steps;
      mech.targetAngle += dir * stepRad;
      mech.isAligned = mech.currentStep === mech.targetStep;
      this.runtime.rotationsUsed += 1;

      this.audio.playRotate(mech.currentStep);
      if (mech.isAligned) {
        this.audio.playAligned();
        this.particles.emitBurst(mech.x, mech.y, '#ffe27a', 14, 95);
      }
    }

    confirmMechanism(mechId) {
      if (!this.runtime || this.state !== 'PLAYING') return;
      if (this.runtime.levelWonPending || this.runtime.floodSurgePending) return;

      const mech = this.runtime.mechanisms.find((m) => m.id === mechId);
      if (!mech || mech.locked) return;
      if (mech.submerged) {
        this.audio.playError();
        this.ui.showBanner(`${mech.shortLabel} lever is submerged under monsoon water!`, 'danger', 2.5);
        return;
      }

      if (!mech.isAligned) {
        this.runtime.misclicks += 1;
        this.audio.playError();
        this.ui.showBanner('Not aligned yet — match all golden stars to their sockets!', 'danger', 2.2);
        return;
      }

      mech.locked = true;
      this.audio.playConfirm();
      this.particles.emitBurst(mech.x, mech.y, '#57e5f2', 26, 155);

      // Check owning portal
      const portal = this.runtime.portals.find((p) => p.id === mech.portalId);
      if (portal && !portal.opened) {
        const allPortalDone = portal.wheelIds.every((wid) => {
          const w = this.runtime.mechanisms.find((m) => m.id === wid);
          return w && w.locked;
        });
        if (allPortalDone) {
          portal.opened = true;
          this.audio.playPortalOpen();
          this.particles.emitBurst(portal.x, portal.y, '#9d7bf0', 34, 180);
          this.particles.emitBurst(portal.x, portal.y, '#f5c85c', 22, 130);
          this.ui.showBanner(`${portal.name} Activated!`, 'success', 2.4);
        } else {
          this.ui.showBanner(`${mech.shortLabel} Locked! Align the inner ring to open the portal.`, 'success', 2.6);
        }
      }

      // Auto-advance focus to next unlocked, non-submerged mechanism
      const next = this.runtime.mechanisms.find((m) => !m.locked && !m.submerged);
      this.runtime.activeMechId = next ? next.id : null;

      // Check full level completion
      if (this.runtime.portals.every((p) => p.opened)) {
        this.runtime.levelWonPending = true;
        this.runtime.victoryDelay = 1.4;
        this.ui.showBanner('All Celestial Sky Portals Opened!', 'success', 3);
      }
    }

    pullDrainLever(drainId) {
      if (!this.runtime || this.state !== 'PLAYING') return;
      if (this.runtime.levelWonPending || this.runtime.floodSurgePending) return;
      const drain = this.runtime.drainLevers.find((d) => d.id === drainId);
      if (!drain || drain.pulled) return;
      if (drain.submerged) {
        this.audio.playError();
        this.ui.showBanner('Drain Valve is submerged!', 'danger', 2);
        return;
      }

      drain.pulled = true;
      this.runtime.waterCountdown += drain.bonusSeconds;
      this.audio.playLeverPull();
      this.particles.emitBurst(drain.x, drain.y, '#57e5f2', 18, 120);
      this.ui.showBanner(`Spillway Open! +${drain.bonusSeconds}s before next water rise.`, 'success', 2.8);
    }

    _startLoop() {
      if (this._rafId !== null) return;
      this.lastFrameTs = performance.now();
      const tick = (now) => {
        const dt = Math.min(0.05, Math.max(0, (now - this.lastFrameTs) / 1000));
        this.lastFrameTs = now;
        this._update(dt);
        this._render();
        this._rafId = window.requestAnimationFrame(tick);
      };
      this._rafId = window.requestAnimationFrame(tick);
    }

    _update(dt) {
      this.globalTime += dt;

      if (this.state === 'PLAYING' && this.runtime) {
        this._updateGameplay(dt);
      } else {
        // Gentle animated menu backdrop
        this.backdrop.time += dt;
        const m = this.backdrop.mechanisms[0];
        if (m) m.visualAngle += dt * 0.22;
        this.particles.update(dt, this.backdrop.waterY, 0.35);
      }
    }

    _updateGameplay(dt) {
      const rt = this.runtime;
      const lvl = rt.level;
      rt.time += dt;

      // Smooth wheel rotation interpolation
      for (const m of rt.mechanisms) {
        m.visualAngle += (m.targetAngle - m.visualAngle) * Math.min(1, dt * 14);
      }

      // Smooth portal opening animation & ambient celestial motes
      for (const p of rt.portals) {
        const target = p.opened ? 1 : 0;
        p.openProgress += (target - p.openProgress) * Math.min(1, dt * 2.6);
        if (p.opened && Math.random() < 0.35) {
          this.particles.emitPortalMote(p.x, p.y, p.radius);
        }
      }

      // Smooth water height transition
      rt.waterY += (rt.targetWaterY - rt.waterY) * Math.min(1, dt * 3.4);

      // Storm lightning flashes in Levels 2+
      if (lvl.id >= 2) {
        rt.lightningCooldown -= dt;
        if (rt.lightningCooldown <= 0) {
          rt.lightningAlpha = 0.85;
          rt.lightningCooldown = Math.max(2.5, 7 - lvl.id * 0.7) + Math.random() * 5;
          this.audio.playThunder();
        }
        rt.lightningAlpha = Math.max(0, rt.lightningAlpha - dt * 2.2);
      }

      // Victory celebration delay before showing Level Complete modal
      if (rt.levelWonPending) {
        rt.victoryDelay -= dt;
        this.particles.update(dt, rt.waterY, lvl.rainIntensity);
        this.ui.updateHud(this._buildSnapshot(rt));
        if (rt.victoryDelay <= 0) {
          this._finishLevelVictory();
        }
        return;
      }

      // Rapid flood surge after a critical lower lever is submerged
      if (rt.floodSurgePending) {
        rt.surgeDelay -= dt;
        rt.targetWaterY = lvl.waterHeights[lvl.maxWaterStages];
        rt.waterY += (rt.targetWaterY - rt.waterY) * Math.min(1, dt * 2.8);
        this.particles.update(dt, rt.waterY, 1.0);
        this.ui.updateHud(this._buildSnapshot(rt));
        if (rt.surgeDelay <= 0) {
          this._triggerGameOver(rt.floodSurgeReason);
        }
        return;
      }

      // Active gameplay timer & 10-second monsoon water rise cycle
      rt.elapsed += dt;
      rt.waterCountdown -= dt;
      if (rt.waterCountdown <= 0) {
        rt.waterCountdown += lvl.waterInterval;
        this._advanceWaterStage();
      }

      this.particles.update(dt, rt.waterY, lvl.rainIntensity);
      this.ui.updateHud(this._buildSnapshot(rt));
    }

    _advanceWaterStage() {
      const rt = this.runtime;
      const lvl = rt.level;
      rt.waterStage += 1;
      rt.targetWaterY = lvl.waterHeights[Math.min(rt.waterStage, lvl.maxWaterStages)];

      // Check overflow condition
      if (rt.waterStage >= lvl.maxWaterStages) {
        rt.waterCountdown = 0;
        this._triggerGameOver(
          'Monsoon runoff overflowed the terrace sluices before the constellations could be aligned.'
        );
        return;
      }

      const isDanger = rt.waterStage >= lvl.maxWaterStages - 1;
      this.audio.playWaterRise(isDanger);

      // Check drain lever submersion
      for (const d of rt.drainLevers) {
        if (!d.pulled && !d.submerged && rt.waterStage >= d.submergeStage) {
          d.submerged = true;
          this.audio.playSubmerged();
          this.particles.emitBubbles(d.x, d.y, 16);
          this.ui.showBanner(`${d.label} submerged! Prioritize West Lower Wheel!`, 'danger', 2.8);
        }
      }

      // Check mechanism control lever submersion
      let criticalSubmerged = null;
      for (const m of rt.mechanisms) {
        if (!m.locked && !m.submerged && rt.waterStage >= m.lever.submergeStage) {
          m.submerged = true;
          this.audio.playSubmerged();
          this.particles.emitBubbles(m.lever.x, m.lever.y, 20);
          criticalSubmerged = m;
        }
      }

      if (criticalSubmerged) {
        rt.floodSurgePending = true;
        rt.surgeDelay = 2.4;
        rt.floodSurgeReason = `${criticalSubmerged.label} control lever was submerged before being locked, causing uncontrolled sluice overflow!`;
        this.ui.showBanner(
          `CRITICAL: ${criticalSubmerged.shortLabel} submerged! Sluices overflowing!`,
          'danger',
          3.0
        );
      } else if (isDanger) {
        this.ui.showBanner('WARNING: Monsoon water near overflow threshold!', 'danger', 2.8);
      }
    }

    _finishLevelVictory() {
      const rt = this.runtime;
      const lvl = rt.level;

      const baseScores = { 1: 1000, 2: 1800, 3: 2400, 4: 3000, 5: 3800 };
      const parTimes = { 1: 25, 2: 35, 3: 38, 4: 40, 5: 42 };
      const baseScore = baseScores[lvl.id] || 1000 + lvl.id * 500;
      const remainingStages = Math.max(0, lvl.maxWaterStages - rt.waterStage);
      const waterBonus = remainingStages * 250;
      const parTime = parTimes[lvl.id] || 35;
      const timeBonus = Math.max(0, Math.round((parTime - rt.elapsed) * 35)) + 150;
      const accuracyBonus = Math.max(0, 400 - rt.misclicks * 100);
      const totalScore = baseScore + waterBonus + timeBonus + accuracyBonus;

      let stars = 1;
      let rating = 'B';
      if (remainingStages >= 3 && rt.misclicks <= 1) {
        stars = 3;
        rating = 'S';
      } else if (remainingStages >= 2) {
        stars = 2;
        rating = 'A';
      }

      // Persist progression
      const totalLevels = this.CONFIG.TOTAL_LEVELS || Object.keys(this.levels).length;
      const prev = this.saveData.levels[lvl.id] || {};
      const isNewHigh = totalScore > (prev.bestScore || 0);
      const bestTime =
        prev.bestTime === null || prev.bestTime === undefined
          ? Number(rt.elapsed.toFixed(1))
          : Math.min(prev.bestTime, Number(rt.elapsed.toFixed(1)));
      this.saveData.levels[lvl.id] = {
        completed: true,
        bestScore: Math.max(prev.bestScore || 0, totalScore),
        bestStars: Math.max(prev.bestStars || 0, stars),
        bestTime,
      };
      if (lvl.id < totalLevels && this.saveData.unlockedLevel < lvl.id + 1) {
        this.saveData.unlockedLevel = lvl.id + 1;
      }
      this.storage.save(this.saveData);

      this.audio.playLevelComplete();
      this.ui.showLevelComplete({
        levelId: lvl.id,
        stars,
        rating,
        baseScore,
        waterBonus,
        timeBonus,
        accuracyBonus,
        totalScore,
        elapsed: rt.elapsed,
        isNewHigh,
      });
      this.setState('LEVEL_COMPLETED');
    }

    _triggerGameOver(reason) {
      const rt = this.runtime;
      this.audio.playGameOver();
      this.ui.showGameOver({
        levelId: rt.level.id,
        levelName: rt.level.name,
        reason,
        portalsOpened: rt.portals.filter((p) => p.opened).length,
        portalsTotal: rt.portals.length,
        waterStage: Math.min(rt.waterStage, rt.level.maxWaterStages),
        maxWaterStages: rt.level.maxWaterStages,
        elapsed: rt.elapsed,
      });
      this.setState('GAME_OVER');
    }

    _buildSnapshot(rt) {
      const lvl = rt.level;
      const minY = lvl.waterHeights[lvl.maxWaterStages];
      const maxY = lvl.waterHeights[0];
      const waterRatio = Math.max(0, Math.min(1, (maxY - rt.waterY) / Math.max(1, maxY - minY)));
      return {
        time: rt.time,
        level: lvl,
        isMenuBackdrop: rt.isMenuBackdrop,
        waterY: rt.waterY,
        waterStage: rt.waterStage,
        waterCountdown: rt.waterCountdown,
        waterRatio,
        dangerLevel: waterRatio,
        lightningAlpha: rt.lightningAlpha,
        mechanisms: rt.mechanisms,
        drainLevers: rt.drainLevers,
        portals: rt.portals,
        activeMechId: rt.activeMechId,
      };
    }

    _render() {
      const activeRt =
        this.state === 'PLAYING' ||
        this.state === 'PAUSED' ||
        this.state === 'LEVEL_COMPLETED' ||
        this.state === 'GAME_OVER'
          ? this.runtime || this.backdrop
          : this.backdrop;

      const snapshot = this._buildSnapshot(activeRt);
      const hitTargets = this.renderer.render(snapshot, this.particles, this.input.hoveredId);
      if (this.state === 'PLAYING') {
        this.input.setHitTargets(hitTargets);
      } else {
        this.input.setHitTargets([]);
      }
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    window.MonsoonApp = window.MonsoonApp || {};
    window.MonsoonApp.game = new MonsoonPlanisphereGame();
  });
})();
