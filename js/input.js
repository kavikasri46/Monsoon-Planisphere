(() => {
  class InputController {
    constructor(canvas, game) {
      this.canvas = canvas;
      this.game = game;
      this.hitTargets = [];
      this.hoveredId = null;
      this.dragState = null;

      this._onPointerDown = this._onPointerDown.bind(this);
      this._onPointerMove = this._onPointerMove.bind(this);
      this._onPointerUp = this._onPointerUp.bind(this);
      this._onKeyDown = this._onKeyDown.bind(this);

      this.canvas.addEventListener('pointerdown', this._onPointerDown);
      window.addEventListener('pointermove', this._onPointerMove);
      window.addEventListener('pointerup', this._onPointerUp);
      window.addEventListener('keydown', this._onKeyDown);
    }

    setHitTargets(targets) {
      this.hitTargets = targets || [];
    }

    _toVirtualCoords(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return { x: 0, y: 0 };
      return {
        x: ((clientX - rect.left) / rect.width) * 1280,
        y: ((clientY - rect.top) / rect.height) * 720,
      };
    }

    _hitTest(x, y) {
      for (let i = this.hitTargets.length - 1; i >= 0; i--) {
        const t = this.hitTargets[i];
        if (t.shape === 'circle') {
          const dx = x - t.x;
          const dy = y - t.y;
          const dist = Math.hypot(dx, dy);
          const inner = t.innerRadius || 0;
          if (dist <= t.radius && dist >= inner) return t;
        } else if (t.shape === 'rect') {
          if (x >= t.x && x <= t.x + t.w && y >= t.y && y <= t.y + t.h) return t;
        }
      }
      return null;
    }

    _onPointerDown(e) {
      if (this.game.state !== 'PLAYING') return;
      const pt = this._toVirtualCoords(e.clientX, e.clientY);
      const hit = this._hitTest(pt.x, pt.y);
      if (!hit) return;

      this.game.audio.unlock();

      if (hit.type === 'rotate-ccw') {
        this.game.focusMechanism(hit.mechId);
        this.game.rotateMechanism(hit.mechId, -1);
      } else if (hit.type === 'rotate-cw') {
        this.game.focusMechanism(hit.mechId);
        this.game.rotateMechanism(hit.mechId, 1);
      } else if (hit.type === 'confirm' || hit.type === 'lever') {
        this.game.focusMechanism(hit.mechId);
        this.game.confirmMechanism(hit.mechId);
      } else if (hit.type === 'drain') {
        this.game.pullDrainLever(hit.drainId);
      } else if (hit.type === 'wheel-ring') {
        this.game.focusMechanism(hit.mechId);
        const startAngle = Math.atan2(pt.y - hit.y, pt.x - hit.x);
        this.dragState = {
          mechId: hit.mechId,
          cx: hit.x,
          cy: hit.y,
          lastAngle: startAngle,
          accum: 0,
          moved: false,
        };
      }
    }

    _onPointerMove(e) {
      const pt = this._toVirtualCoords(e.clientX, e.clientY);
      if (this.dragState && this.game.state === 'PLAYING') {
        const curAngle = Math.atan2(pt.y - this.dragState.cy, pt.x - this.dragState.cx);
        let delta = curAngle - this.dragState.lastAngle;
        while (delta > Math.PI) delta -= Math.PI * 2;
        while (delta < -Math.PI) delta += Math.PI * 2;
        this.dragState.lastAngle = curAngle;
        this.dragState.accum += delta;

        const stepRad = (Math.PI * 2) / 8;
        if (Math.abs(this.dragState.accum) >= stepRad * 0.68) {
          const dir = this.dragState.accum > 0 ? 1 : -1;
          this.dragState.accum -= dir * stepRad;
          this.dragState.moved = true;
          this.game.rotateMechanism(this.dragState.mechId, dir);
        }
        this.canvas.style.cursor = 'grabbing';
        return;
      }

      if (this.game.state !== 'PLAYING') {
        this.hoveredId = null;
        this.canvas.style.cursor = 'default';
        return;
      }

      const hit = this._hitTest(pt.x, pt.y);
      this.hoveredId = hit ? hit.hitId : null;
      if (!hit) {
        this.canvas.style.cursor = 'default';
      } else if (hit.disabled) {
        this.canvas.style.cursor = 'not-allowed';
      } else if (hit.type === 'wheel-ring') {
        this.canvas.style.cursor = 'grab';
      } else {
        this.canvas.style.cursor = 'pointer';
      }
    }

    _onPointerUp() {
      if (this.dragState) {
        if (!this.dragState.moved && this.game.state === 'PLAYING') {
          // Clicking a celestial node / wheel rim nudges clockwise if unlocked
          this.game.rotateMechanism(this.dragState.mechId, 1);
        }
        this.dragState = null;
        this.canvas.style.cursor = 'default';
      }
    }

    _onKeyDown(e) {
      if (e.repeat) return;

      if (e.code === 'KeyM') {
        e.preventDefault();
        this.game.toggleMute();
        return;
      }

      if (this.game.state === 'PAUSED') {
        if (e.code === 'Escape' || e.code === 'KeyP') {
          e.preventDefault();
          this.game.resumeGame();
        } else if (e.code === 'KeyR') {
          e.preventDefault();
          this.game.restartLevel();
        }
        return;
      }

      if (this.game.state === 'TUTORIAL' && e.code === 'Escape') {
        e.preventDefault();
        this.game.completeTutorialAndReturn();
        return;
      }

      if (this.game.state === 'SETTINGS' && e.code === 'Escape') {
        e.preventDefault();
        this.game.closeSettings();
        return;
      }

      if (this.game.state === 'LEVEL_SELECT' && e.code === 'Escape') {
        e.preventDefault();
        this.game.setState('MAIN_MENU');
        return;
      }

      if (this.game.state === 'GAME_OVER' || this.game.state === 'LEVEL_COMPLETED') {
        if (e.code === 'KeyR') {
          e.preventDefault();
          this.game.restartLevel();
        }
        return;
      }

      if (this.game.state !== 'PLAYING') return;

      switch (e.code) {
        case 'ArrowLeft':
          e.preventDefault();
          this.game.rotateActive(-1);
          break;
        case 'ArrowRight':
          e.preventDefault();
          this.game.rotateActive(1);
          break;
        case 'Space':
          e.preventDefault();
          this.game.confirmActive();
          break;
        case 'Tab':
        case 'ArrowDown':
          e.preventDefault();
          this.game.cycleMechanism(1);
          break;
        case 'ArrowUp':
          e.preventDefault();
          this.game.cycleMechanism(-1);
          break;
        case 'KeyR':
          e.preventDefault();
          this.game.restartLevel();
          break;
        case 'Escape':
        case 'KeyP':
          e.preventDefault();
          this.game.pauseGame();
          break;
      }
    }

    destroy() {
      this.canvas.removeEventListener('pointerdown', this._onPointerDown);
      window.removeEventListener('pointermove', this._onPointerMove);
      window.removeEventListener('pointerup', this._onPointerUp);
      window.removeEventListener('keydown', this._onKeyDown);
    }
  }

  window.MonsoonApp = window.MonsoonApp || {};
  window.MonsoonApp.InputController = InputController;
})();
