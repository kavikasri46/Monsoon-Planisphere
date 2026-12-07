(() => {
  class GameRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.palette = window.MonsoonApp.PALETTE || {};
      this.clouds = this._createClouds();
      this.skyStars = this._createSkyStars();
      this.stalks = this._createPaddyStalks();
      this.mountainLayer = this._buildMountainLayer();
    }

    _buildMountainLayer() {
      const off = document.createElement('canvas');
      off.width = 1280;
      off.height = 380;
      const octx = off.getContext('2d');
      this._paintMountains(octx);
      return off;
    }

    _createClouds() {
      return [
        { x: 140, y: 74, w: 260, h: 48, speed: 9, alpha: 0.48 },
        { x: 520, y: 54, w: 340, h: 58, speed: 6.5, alpha: 0.42 },
        { x: 960, y: 82, w: 290, h: 50, speed: 11, alpha: 0.46 },
        { x: 1200, y: 42, w: 240, h: 42, speed: 7.5, alpha: 0.35 },
      ];
    }

    _createSkyStars() {
      const stars = [];
      for (let i = 0; i < 42; i++) {
        stars.push({
          x: (i * 197 + 43) % 1280,
          y: (i * 73 + 19) % 190,
          r: 0.8 + (i % 3) * 0.65,
          phase: i * 0.9,
        });
      }
      return stars;
    }

    _createPaddyStalks() {
      const stalks = [];
      const rows = [
        { y: 318, xStart: 40, xEnd: 310, count: 24 },
        { y: 318, xStart: 970, xEnd: 1240, count: 24 },
        { y: 410, xStart: 20, xEnd: 240, count: 22 },
        { y: 410, xStart: 1040, xEnd: 1260, count: 22 },
        { y: 518, xStart: 20, xEnd: 1180, count: 48 },
        { y: 615, xStart: 30, xEnd: 1250, count: 52 },
      ];
      for (const row of rows) {
        for (let i = 0; i < row.count; i++) {
          const t = i / Math.max(1, row.count - 1);
          stalks.push({
            x: row.xStart + (row.xEnd - row.xStart) * t + ((i * 13) % 7) - 3,
            y: row.y + ((i * 7) % 6) - 3,
            h: 14 + (i % 4) * 4,
            phase: i * 0.55,
          });
        }
      }
      return stalks;
    }

    render(snapshot, particles, hoveredId) {
      const ctx = this.ctx;
      const hitTargets = [];
      const { time, level, waterY, waterRatio, lightningAlpha, isMenuBackdrop } = snapshot;

      ctx.clearRect(0, 0, 1280, 720);

      this._drawSkyAndClouds(ctx, time, lightningAlpha);
      this._drawMountains(ctx);
      this._drawTerracesAndChannels(ctx, time, level);

      // Draw portals behind upper UI plaques
      for (const portal of snapshot.portals) {
        this._drawPortal(ctx, portal, time);
      }

      // Draw drain / spillway relief levers
      for (const drain of snapshot.drainLevers) {
        this._drawDrainLever(ctx, drain, time, waterY, hoveredId, hitTargets, isMenuBackdrop);
      }

      // Draw Target Constellation Plaques
      for (const c of level.constellations) {
        const solved = snapshot.mechanisms
          .filter((m) => m.constellationId === c.id)
          .every((m) => m.locked);
        this._drawConstellationPlaque(ctx, c, level.mechanisms, solved, time);
      }

      // Draw Planisphere mechanisms (grouped by wheel center so concentric rings layer cleanly)
      this._drawMechanisms(ctx, snapshot, hoveredId, hitTargets);

      // Draw rising monsoon water over lower terraces & submerged levers
      const overflowY = level.waterHeights[level.maxWaterStages];
      this._drawWater(ctx, waterY, waterRatio, time, snapshot.dangerLevel, overflowY, isMenuBackdrop);

      // Draw monsoon rain, splashes, submerged bubbles, sparks
      particles.draw(ctx, waterY);

      // Screen-edge warning vignette near overflow
      if (!isMenuBackdrop && snapshot.dangerLevel >= 0.72) {
        this._drawDangerVignette(ctx, snapshot.dangerLevel, time);
      }

      return hitTargets;
    }

    _drawSkyAndClouds(ctx, time, lightningAlpha) {
      const p = this.palette;
      const sky = ctx.createLinearGradient(0, 0, 0, 340);
      sky.addColorStop(0, p.skyTop || '#060c1d');
      sky.addColorStop(0.55, p.skyMid || '#0f2042');
      sky.addColorStop(1, p.skyBottom || '#173c4d');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, 1280, 350);

      // Soft twilight teal-violet horizon glow behind mountain silhouettes
      const horizonGlow = ctx.createRadialGradient(640, 270, 40, 640, 270, 560);
      horizonGlow.addColorStop(0, 'rgba(87, 229, 242, 0.10)');
      horizonGlow.addColorStop(0.55, 'rgba(157, 123, 240, 0.06)');
      horizonGlow.addColorStop(1, 'rgba(6, 12, 29, 0)');
      ctx.fillStyle = horizonGlow;
      ctx.fillRect(0, 90, 1280, 260);

      if (lightningAlpha > 0.01) {
        ctx.fillStyle = `rgba(175, 225, 255, ${lightningAlpha * 0.28})`;
        ctx.fillRect(0, 0, 1280, 340);
      }

      // Twinkling stars
      for (const s of this.skyStars) {
        const tw = 0.25 + 0.65 * (0.5 + 0.5 * Math.sin(time * 2.2 + s.phase));
        ctx.fillStyle = `rgba(255, 244, 200, ${tw})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Drifting monsoon clouds
      for (const c of this.clouds) {
        const cx = ((c.x + time * c.speed) % 1560) - 180;
        ctx.fillStyle = `rgba(16, 33, 58, ${c.alpha})`;
        ctx.beginPath();
        ctx.ellipse(cx, c.y, c.w * 0.5, c.h * 0.55, 0, 0, Math.PI * 2);
        ctx.ellipse(cx - c.w * 0.24, c.y + 8, c.w * 0.3, c.h * 0.42, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + c.w * 0.26, c.y + 10, c.w * 0.32, c.h * 0.4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    _drawMountains(ctx) {
      if (this.mountainLayer) {
        ctx.drawImage(this.mountainLayer, 0, 0);
        return;
      }
      this._paintMountains(ctx);
    }

    _paintMountains(ctx) {
      // Far mountain range
      ctx.fillStyle = '#0e2438';
      ctx.beginPath();
      ctx.moveTo(0, 290);
      ctx.lineTo(140, 212);
      ctx.lineTo(290, 246);
      ctx.lineTo(470, 178);
      ctx.lineTo(660, 232);
      ctx.lineTo(840, 184);
      ctx.lineTo(1030, 226);
      ctx.lineTo(1180, 186);
      ctx.lineTo(1280, 230);
      ctx.lineTo(1280, 360);
      ctx.lineTo(0, 360);
      ctx.closePath();
      ctx.fill();

      // Distant temple observatory silhouettes on mountain ridges
      ctx.fillStyle = '#0a1b2c';
      ctx.fillRect(188, 198, 22, 24);
      ctx.beginPath();
      ctx.moveTo(183, 198);
      ctx.lineTo(199, 174);
      ctx.lineTo(215, 198);
      ctx.closePath();
      ctx.fill();

      ctx.fillRect(1058, 202, 18, 20);
      ctx.beginPath();
      ctx.moveTo(1053, 202);
      ctx.lineTo(1067, 183);
      ctx.lineTo(1081, 202);
      ctx.closePath();
      ctx.fill();

      // Atmospheric valley mist ribbon
      const mist = ctx.createLinearGradient(0, 225, 0, 295);
      mist.addColorStop(0, 'rgba(34, 88, 104, 0)');
      mist.addColorStop(0.5, 'rgba(62, 138, 152, 0.22)');
      mist.addColorStop(1, 'rgba(18, 49, 59, 0)');
      ctx.fillStyle = mist;
      ctx.fillRect(0, 225, 1280, 70);

      // Mid misty mountain ridge
      const midGrad = ctx.createLinearGradient(0, 210, 0, 360);
      midGrad.addColorStop(0, '#12313b');
      midGrad.addColorStop(1, '#10292d');
      ctx.fillStyle = midGrad;
      ctx.beginPath();
      ctx.moveTo(0, 315);
      ctx.quadraticCurveTo(180, 250, 380, 286);
      ctx.quadraticCurveTo(640, 228, 890, 282);
      ctx.quadraticCurveTo(1110, 246, 1280, 295);
      ctx.lineTo(1280, 380);
      ctx.lineTo(0, 380);
      ctx.closePath();
      ctx.fill();
    }

    _drawTerracesAndChannels(ctx, time, level) {
      const tiers = [
        { y: 278, h: 90, topCol: '#1b5336', botCol: '#123c28', wallCol: '#3d4952' },
        { y: 360, h: 96, topCol: '#20633e', botCol: '#14442c', wallCol: '#48545e' },
        { y: 448, h: 98, topCol: '#257045', botCol: '#174c30', wallCol: '#3e4a54' },
        { y: 538, h: 102, topCol: '#1e623d', botCol: '#123e27', wallCol: '#36414a' },
        { y: 632, h: 95, topCol: '#174f32', botCol: '#0f2f20', wallCol: '#2e3840' },
      ];

      tiers.forEach((tier, idx) => {
        const g = ctx.createLinearGradient(0, tier.y, 0, tier.y + tier.h);
        g.addColorStop(0, tier.topCol);
        g.addColorStop(1, tier.botCol);
        ctx.fillStyle = g;
        ctx.beginPath();
        const curve = (idx % 2 === 0 ? 1 : -1) * 14;
        ctx.moveTo(0, tier.y);
        ctx.quadraticCurveTo(320, tier.y + curve, 640, tier.y - curve * 0.5);
        ctx.quadraticCurveTo(960, tier.y + curve, 1280, tier.y);
        ctx.lineTo(1280, tier.y + tier.h);
        ctx.lineTo(0, tier.y + tier.h);
        ctx.closePath();
        ctx.fill();

        // Wet flooded paddy water sheen inside each terrace
        ctx.fillStyle = 'rgba(38, 130, 145, 0.22)';
        ctx.fillRect(0, tier.y + 10, 1280, 22);

        // Stone retaining wall ledge
        ctx.fillStyle = tier.wallCol;
        ctx.fillRect(0, tier.y + tier.h - 14, 1280, 14);
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fillRect(0, tier.y + tier.h - 14, 1280, 2);

        // Stone masonry seams & moss accents
        ctx.strokeStyle = 'rgba(15, 22, 28, 0.45)';
        ctx.lineWidth = 1.5;
        for (let sx = (idx * 29) % 56; sx < 1280; sx += 56) {
          ctx.beginPath();
          ctx.moveTo(sx, tier.y + tier.h - 14);
          ctx.lineTo(sx, tier.y + tier.h);
          ctx.stroke();
          if ((sx + idx * 17) % 112 < 24) {
            ctx.fillStyle = 'rgba(56, 122, 68, 0.42)';
            ctx.fillRect(sx + 3, tier.y + tier.h - 14, 16, 5);
          }
        }
      });

      // Swaying paddy stalks
      ctx.strokeStyle = 'rgba(128, 198, 96, 0.48)';
      ctx.lineWidth = 1.5;
      for (const st of this.stalks) {
        const sway = Math.sin(time * 2.5 + st.phase) * 3.5;
        ctx.beginPath();
        ctx.moveTo(st.x, st.y);
        ctx.quadraticCurveTo(st.x + sway * 0.5, st.y - st.h * 0.6, st.x + sway, st.y - st.h);
        ctx.stroke();
      }

      // Stone sluice channels & waterfalls
      const channels = level.channels
        ? level.channels
        : level.id === 1
          ? [{ x: 640, topY: 270, botY: 710, width: 58, laneLabel: null }]
          : [
              { x: 360, topY: 268, botY: 710, width: 54, laneLabel: 'WEST LOWER LANE' },
              { x: 920, topY: 268, botY: 710, width: 54, laneLabel: 'EAST UPPER LANE' },
            ];

      for (const ch of channels) {
        // Stone channel walls
        ctx.fillStyle = '#2d3740';
        ctx.fillRect(ch.x - ch.width * 0.5 - 10, ch.topY, ch.width + 20, ch.botY - ch.topY);
        ctx.fillStyle = '#103f4d';
        ctx.fillRect(ch.x - ch.width * 0.5, ch.topY, ch.width, ch.botY - ch.topY);

        // Flowing water streaks inside channel
        const flowOffset = (time * 95) % 36;
        ctx.strokeStyle = 'rgba(92, 222, 238, 0.42)';
        ctx.lineWidth = 2;
        for (let y = ch.topY + flowOffset; y < ch.botY; y += 36) {
          ctx.beginPath();
          ctx.moveTo(ch.x - ch.width * 0.25, y);
          ctx.lineTo(ch.x - ch.width * 0.25, Math.min(ch.botY, y + 18));
          ctx.moveTo(ch.x + ch.width * 0.22, y + 12);
          ctx.lineTo(ch.x + ch.width * 0.22, Math.min(ch.botY, y + 28));
          ctx.stroke();
        }

        // Waterfall splash foam where channel cascades over terrace ledges
        [356, 444, 534, 628].forEach((ledgeY, li) => {
          const foamR = 10 + Math.sin(time * 6 + li) * 2.5;
          ctx.fillStyle = 'rgba(180, 246, 255, 0.36)';
          ctx.beginPath();
          ctx.ellipse(ch.x, ledgeY, ch.width * 0.42, foamR * 0.42, 0, 0, Math.PI * 2);
          ctx.fill();
        });

        if (ch.laneLabel) {
          ctx.save();
          ctx.fillStyle = 'rgba(15, 32, 52, 0.78)';
          this._roundRect(ctx, ch.x - 58, 254, 116, 18, 6);
          ctx.fill();
          ctx.fillStyle = '#9fe7f0';
          ctx.font = '700 9.5px "Segoe UI", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(ch.laneLabel, ch.x, 266);
          ctx.restore();
        }
      }
    }

    _drawPortal(ctx, portal, time) {
      const { x, y, radius, openProgress } = portal;
      ctx.save();

      // Stone arch ring
      ctx.strokeStyle = openProgress > 0.1 ? 'rgba(245, 200, 92, 0.85)' : 'rgba(130, 160, 175, 0.35)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.stroke();

      // Rotating astronomical glyphs around ring
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(time * (0.25 + openProgress * 1.1));
      ctx.strokeStyle = openProgress > 0.1 ? 'rgba(87, 229, 242, 0.85)' : 'rgba(110, 150, 170, 0.25)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 10]);
      ctx.beginPath();
      ctx.arc(0, 0, radius - 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      if (openProgress > 0.01) {
        // Swirling celestial portal core
        const r = radius * (0.25 + 0.72 * openProgress);
        const grad = ctx.createRadialGradient(x, y, 4, x, y, r * 1.35);
        grad.addColorStop(0, `rgba(255, 248, 210, ${0.95 * openProgress})`);
        grad.addColorStop(0.38, `rgba(87, 229, 242, ${0.78 * openProgress})`);
        grad.addColorStop(0.75, `rgba(157, 123, 240, ${0.48 * openProgress})`);
        grad.addColorStop(1, 'rgba(20, 40, 80, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, r * 1.35, 0, Math.PI * 2);
        ctx.fill();

        // Spiral arms
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(-time * 2.1);
        for (let i = 0; i < 4; i++) {
          ctx.rotate(Math.PI / 2);
          ctx.strokeStyle = `rgba(245, 225, 145, ${0.55 * openProgress})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(r * 0.25, 0, r * 0.42, 0, Math.PI * 1.1);
          ctx.stroke();
        }
        ctx.restore();
      } else {
        // Dormant misty core
        ctx.fillStyle = 'rgba(15, 28, 52, 0.45)';
        ctx.beginPath();
        ctx.arc(x, y, radius - 10, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    _drawConstellationPlaque(ctx, c, mechanisms, solved, time) {
      const px = c.plaqueX;
      const py = c.plaqueY;
      const w = 166;
      const h = 76;

      ctx.save();
      ctx.fillStyle = solved ? 'rgba(16, 48, 42, 0.88)' : 'rgba(10, 20, 36, 0.84)';
      ctx.strokeStyle = solved ? 'rgba(87, 229, 242, 0.85)' : 'rgba(245, 200, 92, 0.45)';
      ctx.lineWidth = 1.5;
      this._roundRect(ctx, px - w / 2, py - h / 2, w, h, 10);
      ctx.fill();
      ctx.stroke();

      // Label
      ctx.fillStyle = solved ? '#9bf7c6' : '#f5c85c';
      ctx.font = '700 10px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(c.name.toUpperCase(), px, py - 21);

      // Compute exact target positions for each star in the plaque preview
      const previewR = 23;
      const pts = c.stars.map((st, idx) => {
        // Find which mechanism controls this star to apply its targetStep
        let targetStep = c.targetStep;
        const owner = mechanisms.find(
          (m) => m.constellationId === c.id && (!m.starIndices || m.starIndices.includes(idx))
        );
        if (owner) targetStep = owner.targetStep;
        const stepAngle = (360 / c.steps) * targetStep;
        const rad = ((st.angle + stepAngle - 90) * Math.PI) / 180;
        return {
          x: px + Math.cos(rad) * st.r * previewR,
          y: py + 11 + Math.sin(rad) * st.r * previewR,
        };
      });

      // Edges
      ctx.strokeStyle = solved ? 'rgba(87, 229, 242, 0.9)' : 'rgba(140, 220, 235, 0.6)';
      ctx.lineWidth = 1.5;
      for (const [a, b] of c.edges) {
        ctx.beginPath();
        ctx.moveTo(pts[a].x, pts[a].y);
        ctx.lineTo(pts[b].x, pts[b].y);
        ctx.stroke();
      }

      // Stars
      for (const p of pts) {
        const pulse = solved ? 3.2 + Math.sin(time * 5) * 0.5 : 2.6;
        ctx.fillStyle = '#fde28a';
        ctx.beginPath();
        ctx.arc(p.x, p.y, pulse, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawMechanisms(ctx, snapshot, hoveredId, hitTargets) {
      const { level, mechanisms, activeMechId, time, isMenuBackdrop, portals } = snapshot;

      // Group mechanisms sharing a wheel center (e.g. east-outer + east-inner)
      const groups = new Map();
      for (const m of mechanisms) {
        const key = `${m.x},${m.y}`;
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(m);
      }

      for (const group of groups.values()) {
        const primary = group[0];
        const cx = primary.x;
        const cy = primary.y;
        const outerR = Math.max(...group.map((m) => m.radius));
        const constel = level.constellations.find((c) => c.id === primary.constellationId);
        const portal = portals.find((p) => p.id === primary.portalId);
        const allLocked = group.every((m) => m.locked);

        // Celestial beam from wheel up to sky portal when locked
        if (allLocked && portal) {
          ctx.save();
          const beam = ctx.createLinearGradient(cx, cy, portal.x, portal.y);
          beam.addColorStop(0, 'rgba(245, 200, 92, 0.42)');
          beam.addColorStop(0.5, 'rgba(87, 229, 242, 0.35)');
          beam.addColorStop(1, 'rgba(157, 123, 240, 0.52)');
          ctx.strokeStyle = beam;
          ctx.lineWidth = 10 + Math.sin(time * 4) * 2;
          ctx.beginPath();
          ctx.moveTo(cx, cy - outerR * 0.6);
          ctx.lineTo(portal.x, portal.y + portal.radius * 0.4);
          ctx.stroke();
          ctx.restore();
        }

        // Stone base plinth & dark celestial lens
        this._drawWheelBasePlate(ctx, cx, cy, outerR, constel, group, allLocked, time);

        // Draw each rotating ring/wheel in this group
        for (const mech of group) {
          this._drawRotatingRing(ctx, mech, outerR, constel, mech.id === activeMechId, hoveredId, time, isMenuBackdrop);
          if (!isMenuBackdrop && !mech.locked && !mech.submerged) {
            hitTargets.push({
              hitId: `wheel-${mech.id}`,
              type: 'wheel-ring',
              mechId: mech.id,
              shape: 'circle',
              x: mech.x,
              y: mech.y,
              radius: mech.radius,
              innerRadius: mech.ringRole === 'outer' ? 72 : 0,
            });
          }
        }

        // Central astrolabe hub
        ctx.save();
        const hubGrad = ctx.createRadialGradient(cx - 4, cy - 4, 2, cx, cy, 18);
        hubGrad.addColorStop(0, '#ffe394');
        hubGrad.addColorStop(0.6, '#b8832c');
        hubGrad.addColorStop(1, '#5d3e11');
        ctx.fillStyle = hubGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#241808';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();

        // Draw levers & rotation buttons for each mechanism in group
        for (const mech of group) {
          this._drawMechControls(
            ctx,
            mech,
            mech.id === activeMechId,
            hoveredId,
            time,
            hitTargets,
            isMenuBackdrop,
            snapshot.waterStage
          );
        }
      }
    }

    _drawWheelBasePlate(ctx, cx, cy, outerR, constel, group, allLocked, time) {
      ctx.save();

      // Stone pedestal shadow & ring
      ctx.fillStyle = '#252f38';
      ctx.beginPath();
      ctx.arc(cx, cy, outerR + 18, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = allLocked ? '#57e5f2' : '#6f7e8a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, outerR + 15, 0, Math.PI * 2);
      ctx.stroke();

      // Engraved sector notches
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4 - Math.PI / 2;
        ctx.strokeStyle = i === 0 ? '#f5c85c' : 'rgba(210, 225, 235, 0.35)';
        ctx.lineWidth = i === 0 ? 3 : 1.5;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * (outerR + 4), cy + Math.sin(a) * (outerR + 4));
        ctx.lineTo(cx + Math.cos(a) * (outerR + 14), cy + Math.sin(a) * (outerR + 14));
        ctx.stroke();
      }

      // Deep night-sky celestial lens plate
      const lens = ctx.createRadialGradient(cx, cy, 10, cx, cy, outerR);
      lens.addColorStop(0, '#13244b');
      lens.addColorStop(0.7, '#0b1631');
      lens.addColorStop(1, '#060d1e');
      ctx.fillStyle = lens;
      ctx.beginPath();
      ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
      ctx.fill();

      // Ghost target star sockets & constellation guide lines on the fixed lens plate
      if (constel) {
        const targetPts = constel.stars.map((st, idx) => {
          const owner = group.find((m) => !m.starIndices || m.starIndices.includes(idx)) || group[0];
          const stepDeg = (360 / owner.steps) * owner.targetStep;
          const rad = ((st.angle + stepDeg - 90) * Math.PI) / 180;
          return {
            x: cx + Math.cos(rad) * st.r * outerR * 0.92,
            y: cy + Math.sin(rad) * st.r * outerR * 0.92,
          };
        });

        ctx.strokeStyle = allLocked ? 'rgba(87, 229, 242, 0.9)' : 'rgba(87, 229, 242, 0.22)';
        ctx.lineWidth = allLocked ? 2.5 : 1.4;
        if (!allLocked) ctx.setLineDash([4, 5]);
        for (const [a, b] of constel.edges) {
          ctx.beginPath();
          ctx.moveTo(targetPts[a].x, targetPts[a].y);
          ctx.lineTo(targetPts[b].x, targetPts[b].y);
          ctx.stroke();
        }
        ctx.setLineDash([]);

        // Target sockets
        for (const p of targetPts) {
          ctx.strokeStyle = allLocked ? '#57e5f2' : 'rgba(245, 200, 92, 0.52)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 7 + Math.sin(time * 3) * 0.8, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      ctx.restore();
    }

    _drawRotatingRing(ctx, mech, outerR, constel, isActive, hoveredId, time, isMenuBackdrop = false) {
      const { x: cx, y: cy, radius, visualAngle, ringRole, starIndices, isAligned, locked, submerged } = mech;
      const outerRefR = outerR;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(visualAngle);

      // Ring brass track
      const rimColor = locked
        ? '#57e5f2'
        : submerged
          ? '#4b5a64'
          : isAligned
            ? '#ffe078'
            : isActive
              ? '#e5b34b'
              : '#9f7b38';

      ctx.strokeStyle = rimColor;
      ctx.lineWidth = ringRole === 'inner' ? 3 : 4;
      ctx.beginPath();
      ctx.arc(0, 0, radius - 3, 0, Math.PI * 2);
      ctx.stroke();

      if (ringRole === 'outer') {
        // Semi-transparent mask annulus so outer vs inner ring separation is crystal clear
        ctx.strokeStyle = 'rgba(22, 48, 72, 0.45)';
        ctx.lineWidth = 34;
        ctx.beginPath();
        ctx.arc(0, 0, radius - 20, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Active highlight glow
      if (isActive && !locked && !submerged) {
        ctx.strokeStyle = `rgba(245, 200, 92, ${0.28 + 0.16 * Math.sin(time * 4)})`;
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.arc(0, 0, radius - 3, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Rotating spokes & engraved astronomical degree ticks
      ctx.strokeStyle = 'rgba(215, 175, 95, 0.25)';
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 18, Math.sin(a) * 18);
        ctx.lineTo(Math.cos(a) * (radius - 6), Math.sin(a) * (radius - 6));
        ctx.stroke();
      }

      ctx.strokeStyle = 'rgba(245, 200, 92, 0.36)';
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 24; i++) {
        const a = (i * Math.PI * 2) / 24;
        const inner = i % 3 === 0 ? radius - 10 : radius - 7;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
        ctx.lineTo(Math.cos(a) * (radius - 3), Math.sin(a) * (radius - 3));
        ctx.stroke();
      }

      // Golden apex marker triangle on rim (12 o'clock at step 0)
      ctx.fillStyle = locked ? '#57e5f2' : '#f5c85c';
      ctx.beginPath();
      ctx.moveTo(0, -(radius + 1));
      ctx.lineTo(-7, -(radius - 11));
      ctx.lineTo(7, -(radius - 11));
      ctx.closePath();
      ctx.fill();

      // Rotating constellation stars belonging to this wheel/ring
      if (constel) {
        const indices = starIndices || constel.stars.map((_, idx) => idx);
        const starPts = indices.map((idx) => {
          const st = constel.stars[idx];
          const rad = ((st.angle - 90) * Math.PI) / 180;
          return {
            idx,
            x: Math.cos(rad) * st.r * outerRefR * 0.92,
            y: Math.sin(rad) * st.r * outerRefR * 0.92,
          };
        });

        // Connect edges whose endpoints both belong to this ring
        ctx.strokeStyle = locked
          ? 'rgba(87, 229, 242, 0.95)'
          : isAligned
            ? 'rgba(255, 224, 120, 0.9)'
            : 'rgba(245, 200, 92, 0.45)';
        ctx.lineWidth = 2;
        for (const [a, b] of constel.edges) {
          const pa = starPts.find((p) => p.idx === a);
          const pb = starPts.find((p) => p.idx === b);
          if (pa && pb) {
            ctx.beginPath();
            ctx.moveTo(pa.x, pa.y);
            ctx.lineTo(pb.x, pb.y);
            ctx.stroke();
          }
        }

        // Draw golden star nodes
        for (const p of starPts) {
          const haloR = isAligned || locked ? 11 : 8;
          const halo = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, haloR);
          halo.addColorStop(0, '#ffffff');
          halo.addColorStop(0.4, locked ? '#57e5f2' : '#f5c85c');
          halo.addColorStop(1, 'rgba(245, 200, 92, 0)');
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(p.x, p.y, haloR, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#fff9de';
          ctx.beginPath();
          ctx.arc(p.x, p.y, 3.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();

      // Guided hint pulse & directional arc cue in Level 1
      if (!isMenuBackdrop && mech.guidedHint && !locked && !submerged && !isAligned) {
        ctx.save();
        const cueAlpha = 0.48 + 0.32 * Math.sin(time * 3.5);
        ctx.strokeStyle = `rgba(245, 200, 92, ${cueAlpha})`;
        ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.arc(cx, cy, radius + 24, -Math.PI * 0.36, Math.PI * 0.08);
        ctx.stroke();
        ctx.setLineDash([]);

        // Arrowhead on clockwise rotation arc
        const ax = cx + Math.cos(Math.PI * 0.08) * (radius + 24);
        const ay = cy + Math.sin(Math.PI * 0.08) * (radius + 24);
        ctx.fillStyle = `rgba(245, 200, 92, ${cueAlpha + 0.15})`;
        ctx.beginPath();
        ctx.moveTo(ax, ay + 6);
        ctx.lineTo(ax - 7, ay - 4);
        ctx.lineTo(ax + 6, ay - 5);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = 'rgba(245, 200, 92, 0.94)';
        ctx.font = '700 12px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Click ↻, drag wheel, or press → to align stars', cx, cy + radius + 38);
        ctx.restore();
      } else if (!isMenuBackdrop && isAligned && !locked && !submerged) {
        ctx.save();
        ctx.fillStyle = '#57e5f2';
        ctx.font = '800 12px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        const labelY = ringRole === 'inner' ? cy + 148 : cy + radius + 38;
        ctx.fillText('ALIGNED! PRESS SPACE OR CLICK LOCK', cx, labelY);
        ctx.restore();
      }

      if (hoveredId === `wheel-${mech.id}` && !locked && !submerged) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, radius + 2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    _drawMechControls(ctx, mech, isActive, hoveredId, time, hitTargets, isMenuBackdrop, waterStage = 0) {
      const { lever, locked, submerged, isAligned, id, shortLabel } = mech;
      const lx = lever.x;
      const ly = lever.y;

      ctx.save();

      // Brass linkage rod connecting lever pedestal to wheel
      ctx.strokeStyle = submerged ? 'rgba(90, 110, 120, 0.5)' : 'rgba(210, 170, 85, 0.55)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(mech.x + (lx > mech.x ? mech.radius + 14 : -(mech.radius + 14)), mech.y);
      ctx.stroke();

      // Stone console box
      const boxW = 114;
      const boxH = 88;

      // Mechanical brass lever arm atop console
      const armTilt = locked ? 0.45 : submerged ? -0.5 : -0.32;
      const pivotX = lx;
      const pivotY = ly - boxH / 2;
      ctx.save();
      ctx.translate(pivotX, pivotY);
      ctx.rotate(armTilt);
      ctx.strokeStyle = submerged ? '#56646e' : locked ? '#57e5f2' : '#d4a135';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 2);
      ctx.lineTo(0, -18);
      ctx.stroke();
      ctx.fillStyle = submerged ? '#7a4d4d' : locked ? '#84f2b8' : '#f5c85c';
      ctx.beginPath();
      ctx.arc(0, -19, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = submerged ? 'rgba(18, 36, 48, 0.92)' : 'rgba(15, 26, 44, 0.9)';
      ctx.strokeStyle = locked
        ? '#32a86d'
        : submerged
          ? '#e84848'
          : isActive
            ? '#f5c85c'
            : 'rgba(160, 195, 210, 0.35)';
      ctx.lineWidth = isActive && !submerged ? 2.2 : 1.5;
      this._roundRect(ctx, lx - boxW / 2, ly - boxH / 2, boxW, boxH, 11);
      ctx.fill();
      ctx.stroke();

      // Label & Tier
      ctx.fillStyle = submerged ? '#ff9f9f' : '#eef5f8';
      ctx.font = '700 11px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(shortLabel.toUpperCase(), lx, ly - 26);

      ctx.fillStyle = submerged ? '#e84848' : '#9eb6c4';
      ctx.font = '600 9.5px "Segoe UI", sans-serif';
      ctx.fillText(submerged ? 'SUBMERGED' : lever.tierLabel, lx, ly - 14);

      if (!isMenuBackdrop && !locked && !submerged && lever.submergeStage - waterStage <= 2 && lever.submergeStage < 6) {
        const urgent = lever.submergeStage - waterStage <= 1;
        ctx.fillStyle = urgent
          ? `rgba(232, 72, 72, ${0.7 + 0.3 * Math.sin(time * 8)})`
          : 'rgba(247, 201, 72, 0.9)';
        ctx.font = '800 9.5px "Segoe UI", sans-serif';
        ctx.fillText(urgent ? '⚠ SUBMERGING NEXT!' : 'PRIORITY LEVER', lx, ly - boxH / 2 - 28);
      }

      if (locked) {
        ctx.fillStyle = 'rgba(50, 168, 109, 0.25)';
        this._roundRect(ctx, lx - 42, ly - 2, 84, 30, 8);
        ctx.fill();
        ctx.fillStyle = '#8ef5be';
        ctx.font = '800 11px "Segoe UI", sans-serif';
        ctx.fillText('✓ LOCKED', lx, ly + 17);
      } else if (submerged) {
        ctx.fillStyle = 'rgba(232, 72, 72, 0.24)';
        this._roundRect(ctx, lx - 42, ly - 2, 84, 30, 8);
        ctx.fill();
        ctx.fillStyle = '#ffaaaa';
        ctx.font = '800 10.5px "Segoe UI", sans-serif';
        ctx.fillText('🔒 FLOODED', lx, ly + 17);
      } else {
        // CCW & CW Rotate buttons
        const ccwX = lx - 30;
        const cwX = lx + 30;
        const btnY = ly + 7;

        this._drawCircleBtn(ctx, ccwX, btnY, 15, '↺', hoveredId === `ccw-${id}`);
        this._drawCircleBtn(ctx, cwX, btnY, 15, '↻', hoveredId === `cw-${id}`);

        // Confirm / Lock lever button
        const lockY = ly + 28;
        const lockHover = hoveredId === `lock-${id}`;
        ctx.fillStyle = isAligned
          ? lockHover
            ? '#6bf0fc'
            : '#38c7d6'
          : lockHover
            ? 'rgba(245, 200, 92, 0.28)'
            : 'rgba(255, 255, 255, 0.1)';
        this._roundRect(ctx, lx - 40, lockY - 6, 80, 20, 6);
        ctx.fill();
        ctx.fillStyle = isAligned ? '#081826' : '#d2dfe8';
        ctx.font = '800 10px "Segoe UI", sans-serif';
        ctx.fillText(isAligned ? 'LOCK ★' : 'CHECK', lx, lockY + 7);

        if (!isMenuBackdrop) {
          hitTargets.push(
            { hitId: `ccw-${id}`, type: 'rotate-ccw', mechId: id, shape: 'circle', x: ccwX, y: btnY, radius: 16 },
            { hitId: `cw-${id}`, type: 'rotate-cw', mechId: id, shape: 'circle', x: cwX, y: btnY, radius: 16 },
            { hitId: `lock-${id}`, type: 'confirm', mechId: id, shape: 'rect', x: lx - 40, y: lockY - 6, w: 80, h: 20 }
          );
        }
      }

      if (submerged && !isMenuBackdrop) {
        hitTargets.push({
          hitId: `submerged-${id}`,
          type: 'lever',
          mechId: id,
          shape: 'rect',
          x: lx - boxW / 2,
          y: ly - boxH / 2,
          w: boxW,
          h: boxH,
          disabled: true,
        });
      }

      ctx.restore();
    }

    _drawDrainLever(ctx, drain, time, waterY, hoveredId, hitTargets, isMenuBackdrop) {
      const { id, x, y, pulled, submerged, bonusSeconds } = drain;
      ctx.save();

      const w = 112;
      const h = 64;
      ctx.fillStyle = submerged ? 'rgba(18, 36, 48, 0.9)' : 'rgba(14, 28, 46, 0.92)';
      ctx.strokeStyle = pulled
        ? '#32a86d'
        : submerged
          ? '#e84848'
          : `rgba(247, 201, 72, ${0.6 + 0.35 * Math.sin(time * 5)})`;
      ctx.lineWidth = 2;
      this._roundRect(ctx, x - w / 2, y - h / 2, w, h, 10);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = submerged ? '#ff9f9f' : '#f5c85c';
      ctx.font = '700 10.5px "Segoe UI", sans-serif';
      ctx.fillText('DRAIN VALVE', x, y - 14);

      if (pulled) {
        ctx.fillStyle = '#8ef5be';
        ctx.font = '800 11px "Segoe UI", sans-serif';
        ctx.fillText(`✓ OPEN (+${bonusSeconds}s)`, x, y + 8);
      } else if (submerged) {
        ctx.fillStyle = '#ff9c9c';
        ctx.font = '800 10.5px "Segoe UI", sans-serif';
        ctx.fillText('🔒 SUBMERGED', x, y + 8);
      } else {
        const hover = hoveredId === `drain-${id}`;
        ctx.fillStyle = hover ? '#ffd978' : '#f5c85c';
        this._roundRect(ctx, x - 42, y - 2, 84, 22, 6);
        ctx.fill();
        ctx.fillStyle = '#111824';
        ctx.font = '800 10px "Segoe UI", sans-serif';
        ctx.fillText(`PULL (+${bonusSeconds}s)`, x, y + 12);

        if (!isMenuBackdrop) {
          hitTargets.push({
            hitId: `drain-${id}`,
            type: 'drain',
            drainId: id,
            shape: 'rect',
            x: x - w / 2,
            y: y - h / 2,
            w,
            h,
          });
        }
      }

      ctx.restore();
    }

    _drawCircleBtn(ctx, x, y, r, label, hovered) {
      ctx.save();
      ctx.fillStyle = hovered ? 'rgba(245, 200, 92, 0.92)' : 'rgba(255, 255, 255, 0.14)';
      ctx.strokeStyle = hovered ? '#fff0bd' : 'rgba(245, 200, 92, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = hovered ? '#131824' : '#f5f7fa';
      ctx.font = '800 14px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, x, y + 0.5);
      ctx.restore();
    }

    _drawWater(ctx, waterY, waterRatio, time, dangerLevel, overflowY, isMenuBackdrop) {
      if (waterY >= 720) return;
      ctx.save();

      // Overflow threshold gauge lines along terrace edges
      if (!isMenuBackdrop && Number.isFinite(overflowY)) {
        const warnAlpha = dangerLevel > 0.6 ? 0.72 : 0.32;
        ctx.strokeStyle = `rgba(232, 72, 72, ${warnAlpha})`;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(0, overflowY);
        ctx.lineTo(135, overflowY);
        ctx.moveTo(1145, overflowY);
        ctx.lineTo(1280, overflowY);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = `rgba(255, 165, 165, ${warnAlpha + 0.15})`;
        ctx.font = '700 9.5px "Segoe UI", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('OVERFLOW LINE', 10, overflowY - 5);
      }

      const amp = 4.5 + dangerLevel * 3.2;

      // Back wave crest
      ctx.fillStyle = dangerLevel > 0.72 ? 'rgba(180, 72, 62, 0.32)' : 'rgba(18, 128, 146, 0.45)';
      ctx.beginPath();
      ctx.moveTo(0, 720);
      for (let x = 0; x <= 1280; x += 32) {
        const wy = waterY - 4 + Math.sin(x * 0.015 - time * 2.4) * amp;
        ctx.lineTo(x, wy);
      }
      ctx.lineTo(1280, 720);
      ctx.closePath();
      ctx.fill();

      // Front translucent monsoon water body
      const wg = ctx.createLinearGradient(0, waterY, 0, 720);
      if (dangerLevel > 0.78) {
        wg.addColorStop(0, 'rgba(218, 92, 58, 0.58)');
        wg.addColorStop(0.25, 'rgba(32, 124, 142, 0.76)');
        wg.addColorStop(1, 'rgba(8, 36, 52, 0.9)');
      } else {
        wg.addColorStop(0, 'rgba(42, 185, 200, 0.56)');
        wg.addColorStop(0.3, 'rgba(18, 118, 138, 0.74)');
        wg.addColorStop(1, 'rgba(7, 34, 50, 0.9)');
      }
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.moveTo(0, 720);
      for (let x = 0; x <= 1280; x += 24) {
        const wy = waterY + Math.sin(x * 0.02 + time * 3.1) * amp + Math.cos(x * 0.011 - time * 1.7) * 2.5;
        ctx.lineTo(x, wy);
      }
      ctx.lineTo(1280, 720);
      ctx.closePath();
      ctx.fill();

      // Shimmering water surface foam line
      ctx.strokeStyle = dangerLevel > 0.78 ? 'rgba(255, 195, 135, 0.85)' : 'rgba(145, 240, 250, 0.78)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let x = 0; x <= 1280; x += 24) {
        const wy = waterY + Math.sin(x * 0.02 + time * 3.1) * amp + Math.cos(x * 0.011 - time * 1.7) * 2.5;
        if (x === 0) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();

      ctx.restore();
    }

    _drawDangerVignette(ctx, dangerLevel, time) {
      const pulse = 0.5 + 0.5 * Math.sin(time * 6);
      const alpha = Math.min(0.45, (dangerLevel - 0.7) * 1.1 * (0.65 + 0.35 * pulse));
      const grad = ctx.createRadialGradient(640, 360, 340, 640, 360, 720);
      grad.addColorStop(0, 'rgba(232, 72, 72, 0)');
      grad.addColorStop(1, `rgba(232, 72, 72, ${alpha})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1280, 720);
    }

    _roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    }
  }

  window.MonsoonApp = window.MonsoonApp || {};
  window.MonsoonApp.GameRenderer = GameRenderer;
})();
