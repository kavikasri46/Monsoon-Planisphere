(() => {
  class ParticleSystem {
    constructor() {
      this.rain = [];
      this.splashes = [];
      this.sparks = [];
      this.bubbles = [];
      this.fireflies = [];
      this.highFx = true;
      this.rainCount = 120;
      this.windX = -150;
      this.elapsed = 0;
      this._seedFireflies();
    }

    _seedFireflies() {
      this.fireflies = [];
      for (let i = 0; i < 22; i++) {
        this.fireflies.push({
          x: Math.random() * 1280,
          y: 260 + Math.random() * 380,
          vx: (Math.random() - 0.5) * 18,
          vy: (Math.random() - 0.5) * 14,
          phase: Math.random() * Math.PI * 2,
          size: 1.5 + Math.random() * 2,
        });
      }
    }

    configure(rainCount, highFx) {
      this.highFx = highFx;
      this.rainCount = highFx ? rainCount : Math.floor(rainCount * 0.45);
      while (this.rain.length < this.rainCount) {
        this.rain.push(this._makeDrop(true));
      }
      if (this.rain.length > this.rainCount) {
        this.rain.length = this.rainCount;
      }
    }

    clearTransient() {
      this.splashes = [];
      this.sparks = [];
      this.bubbles = [];
    }

    _makeDrop(randomY = false) {
      return {
        x: Math.random() * 1440 - 40,
        y: randomY ? Math.random() * 720 : -30 - Math.random() * 80,
        len: 12 + Math.random() * 18,
        speed: 580 + Math.random() * 320,
        alpha: 0.14 + Math.random() * 0.25,
      };
    }

    emitBurst(x, y, color = '#f5c85c', count = 24, speed = 160) {
      const total = this.highFx ? count : Math.ceil(count * 0.5);
      for (let i = 0; i < total; i++) {
        const ang = (Math.PI * 2 * i) / total + (Math.random() - 0.5) * 0.4;
        const spd = speed * (0.4 + Math.random() * 0.8);
        this.sparks.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 20,
          life: 0.55 + Math.random() * 0.55,
          maxLife: 1.1,
          size: 2 + Math.random() * 3,
          color,
        });
      }
    }

    emitBubbles(x, y, count = 14) {
      for (let i = 0; i < count; i++) {
        this.bubbles.push({
          x: x + (Math.random() - 0.5) * 44,
          y: y + (Math.random() - 0.5) * 14,
          vy: -30 - Math.random() * 48,
          vx: (Math.random() - 0.5) * 18,
          r: 2 + Math.random() * 4,
          life: 0.9 + Math.random() * 0.9,
          maxLife: 1.8,
        });
      }
    }

    emitSplash(x, y, size = 1) {
      this.splashes.push({
        x,
        y,
        rx: 3 * size,
        ry: 1.2 * size,
        life: 0.35,
        maxLife: 0.35,
        grow: 34 * size,
      });
    }

    emitPortalMote(x, y, radius = 56) {
      if (this.sparks.length > 140) return;
      const ang = Math.random() * Math.PI * 2;
      const dist = radius * (0.4 + Math.random() * 0.7);
      this.sparks.push({
        x: x + Math.cos(ang) * dist,
        y: y + Math.sin(ang) * dist,
        vx: -Math.sin(ang) * 28,
        vy: Math.cos(ang) * 28 - 18,
        life: 0.75,
        maxLife: 0.75,
        size: 1.8 + Math.random() * 2,
        color: Math.random() > 0.45 ? '#57e5f2' : '#f5c85c',
      });
    }

    update(dt, waterY, intensity = 0.5) {
      this.elapsed += dt;
      const gust = Math.sin(this.elapsed * 0.85) * 38 * intensity;
      const wind = -110 - intensity * 120 + gust;
      this.windX = wind;

      for (let i = 0; i < this.rain.length; i++) {
        const d = this.rain[i];
        d.x += wind * dt;
        d.y += d.speed * (0.85 + intensity * 0.35) * dt;
        const hitY = Math.min(waterY, 685);
        if (d.y >= hitY) {
          if (Math.random() < 0.28 && this.splashes.length < 48) {
            this.emitSplash(d.x, hitY, 0.8);
          }
          this.rain[i] = this._makeDrop(false);
        } else if (d.x < -80) {
          d.x = 1320 + Math.random() * 80;
        }
      }

      for (let i = this.splashes.length - 1; i >= 0; i--) {
        const s = this.splashes[i];
        s.life -= dt;
        s.rx += s.grow * dt;
        s.ry += s.grow * 0.32 * dt;
        if (s.life <= 0) this.splashes.splice(i, 1);
      }

      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const p = this.sparks[i];
        p.life -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.97;
        p.vy *= 0.97;
        if (p.life <= 0) this.sparks.splice(i, 1);
      }

      for (let i = this.bubbles.length - 1; i >= 0; i--) {
        const b = this.bubbles[i];
        b.life -= dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (b.life <= 0 || b.y < waterY) this.bubbles.splice(i, 1);
      }

      for (const f of this.fireflies) {
        f.phase += dt * 2.1;
        f.x += (f.vx + Math.sin(f.phase) * 8) * dt;
        f.y += (f.vy + Math.cos(f.phase * 0.8) * 6) * dt;
        if (f.x < 20) f.x = 1260;
        if (f.x > 1260) f.x = 20;
        if (f.y < 230) f.y = 630;
        if (f.y > 640) f.y = 240;
      }
    }

    draw(ctx, waterY) {
      // Rain streaks
      ctx.save();
      ctx.lineWidth = 1.25;
      for (const d of this.rain) {
        ctx.strokeStyle = `rgba(175, 228, 245, ${d.alpha})`;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x + (this.windX * d.len) / 700, d.y + d.len);
        ctx.stroke();
      }

      // Water surface splashes
      for (const s of this.splashes) {
        const a = Math.max(0, s.life / s.maxLife) * 0.45;
        ctx.strokeStyle = `rgba(155, 238, 248, ${a})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(s.x, s.y, s.rx, s.ry, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Submerged bubbles
      for (const b of this.bubbles) {
        const a = Math.max(0, b.life / b.maxLife) * 0.65;
        ctx.strokeStyle = `rgba(170, 245, 255, ${a})`;
        ctx.fillStyle = `rgba(120, 225, 245, ${a * 0.35})`;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Monsoon glow motes / fireflies above water
      for (const f of this.fireflies) {
        if (f.y > waterY - 8) continue;
        const glow = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(f.phase * 1.4));
        ctx.fillStyle = `rgba(245, 220, 120, ${glow})`;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.size, 0, Math.PI * 2);
        ctx.fill();
      }

      // Celestial particle bursts
      for (const p of this.sparks) {
        const a = Math.max(0, p.life / p.maxLife);
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * a), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  window.MonsoonApp = window.MonsoonApp || {};
  window.MonsoonApp.Particles = new ParticleSystem();
})();
