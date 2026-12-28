(function () {
  const P = (window.Pasture = window.Pasture || {});
  const { seededRandom, lerp, hexAlpha, shiftHex } = P.Utils;

  class Scenery {
    constructor() {
      this.width = 1920;
      this.height = 1080;
      this.stars = [];
      this.clouds = [];
      this.trees = [];
      this.flowers = [];
      this.fgGrass = [];
      this.appleTreeShake = 0;
      this.appleTreeCooldown = 0;
      this.treeApples = [];
      this._generateLayout();
    }

    resize(w, h) {
      this.width = w;
      this.height = h;
    }

    _generateLayout() {
      const rand = seededRandom(2812);

      // Stars
      this.stars = [];
      for (let i = 0; i < 115; i++) {
        this.stars.push({
          x: rand(),
          y: rand() * 0.5,
          r: 0.7 + rand() * 1.6,
          phase: rand() * Math.PI * 2,
          speed: 1.0 + rand() * 2.4,
        });
      }

      // Soft cumulus clouds
      this.clouds = [];
      for (let i = 0; i < 7; i++) {
        const puffs = [];
        const puffCount = 4 + Math.floor(rand() * 3);
        for (let j = 0; j < puffCount; j++) {
          const t = puffCount > 1 ? j / (puffCount - 1) : 0.5;
          puffs.push({
            ox: (t - 0.5) * 1.4 + (rand() - 0.5) * 0.25,
            oy: -Math.sin(t * Math.PI) * 0.34 + (rand() - 0.5) * 0.12,
            rx: 0.34 + Math.sin(t * Math.PI) * 0.22 + rand() * 0.08,
            ry: 0.24 + Math.sin(t * Math.PI) * 0.18 + rand() * 0.06,
          });
        }
        this.clouds.push({
          x: rand() * 1.2 - 0.1,
          y: 0.08 + rand() * 0.24,
          scale: 68 + rand() * 78,
          speed: 0.003 + rand() * 0.005,
          puffs,
        });
      }

      // Distant trees clustered naturally along the pasture edges
      this.trees = [];
      const treeZones = [
        0.05, 0.09, 0.14, 0.18,
        0.42, 0.46,
        0.79, 0.84, 0.89, 0.94,
      ];
      for (let i = 0; i < treeZones.length; i++) {
        const clusters = [];
        const cCount = 3 + Math.floor(rand() * 3);
        for (let c = 0; c < cCount; c++) {
          clusters.push({
            ox: (rand() - 0.5) * 0.9,
            oy: -0.65 - rand() * 0.55,
            r: 0.38 + rand() * 0.24,
          });
        }
        this.trees.push({
          x: treeZones[i] + (rand() - 0.5) * 0.025,
          scale: 34 + rand() * 26,
          pine: rand() > 0.62,
          phase: rand() * Math.PI * 2,
          clusters,
        });
      }

      // Subtle meadow wildflowers
      this.flowers = [];
      const flowerColors = ['#fff9e8', '#ffe27a', '#f7b8cc', '#d4c9ff'];
      for (let i = 0; i < 65; i++) {
        this.flowers.push({
          x: rand(),
          y: 0.6 + rand() * 0.36,
          size: 1.6 + rand() * 2.1,
          color: flowerColors[Math.floor(rand() * flowerColors.length)],
          phase: rand() * Math.PI * 2,
        });
      }

      // Swaying foreground grass tufts along the bottom edge
      this.fgGrass = [];
      for (let i = 0; i < 110; i++) {
        this.fgGrass.push({
          x: (i + (rand() - 0.5) * 0.8) / 110,
          h: 18 + rand() * 34,
          lean: (rand() - 0.5) * 14,
          width: 2.2 + rand() * 2.2,
          phase: rand() * Math.PI * 2,
          shade: rand(),
        });
      }

      // Glossy hanging apples inside our interactive corner orchard tree canopy
      this.treeApples = [
        { ox: -0.44, oy: -1.18, regrow: 0 },
        { ox: -0.14, oy: -1.42, regrow: 0 },
        { ox: 0.24, oy: -1.28, regrow: 0 },
        { ox: 0.48, oy: -1.04, regrow: 0 },
        { ox: -0.26, oy: -0.94, regrow: 0 },
        { ox: 0.08, oy: -1.02, regrow: 0 },
      ];
    }

    getAppleTreeInfo() {
      const w = this.width;
      const h = this.height;
      const scale = Math.min(w, h) / 900;
      const s = 68 * scale;
      const x = w * 0.13;
      const y = this.getHorizonY() + h * 0.025;
      return { x, y, s, canopyX: x, canopyY: y - s * 1.15, canopyR: s * 0.86 };
    }

    hitTestAppleTree(px, py, sceneryState) {
      if (!sceneryState.showFenceAndTrees) return false;
      const t = this.getAppleTreeInfo();
      return Math.hypot(px - t.canopyX, py - t.canopyY) <= t.canopyR;
    }

    shakeAppleTree() {
      this.appleTreeShake = 1.0;
      const t = this.getAppleTreeInfo();
      // Pick a visible hanging apple to shake loose
      const ready = this.treeApples.filter((a) => a.regrow <= 0);
      const chosen = ready.length > 0 ? ready[Math.floor(Math.random() * ready.length)] : this.treeApples[0];
      if (chosen) chosen.regrow = 12; // regrows gently in 12s
      return {
        startX: t.x + (chosen ? chosen.ox * t.s : 0),
        startY: t.y + (chosen ? chosen.oy * t.s : -t.s),
        landX: t.x + (Math.random() - 0.35) * t.s * 1.25,
        landY: this.height * (0.64 + Math.random() * 0.07),
      };
    }

    update(dt) {
      if (this.appleTreeShake > 0) {
        this.appleTreeShake = Math.max(0, this.appleTreeShake - dt * 2.2);
      }
      for (let i = 0; i < this.treeApples.length; i++) {
        if (this.treeApples[i].regrow > 0) {
          this.treeApples[i].regrow = Math.max(0, this.treeApples[i].regrow - dt);
        }
      }
    }

    getHorizonY() {
      return this.height * 0.57;
    }

    getPastureBounds() {
      return {
        top: this.height * 0.63,
        bottom: this.height * 0.855,
        left: 0,
        right: this.width,
      };
    }

    _farHillY(nx) {
      const h = this.height;
      return (
        h * 0.51 -
        Math.sin(nx * Math.PI * 2.1 + 0.5) * h * 0.055 -
        Math.sin(nx * Math.PI * 4.5 + 1.9) * h * 0.022
      );
    }

    _midHillY(nx) {
      const h = this.height;
      return (
        h * 0.555 -
        Math.sin(nx * Math.PI * 1.85 + 2.3) * h * 0.038 -
        Math.cos(nx * Math.PI * 3.7 + 0.4) * h * 0.015
      );
    }

    drawBackground(ctx, theme, sceneryState, time) {
      const w = this.width;
      const h = this.height;
      const horizonY = this.getHorizonY();

      // 1. Sky gradient
      const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY * 1.05);
      skyGrad.addColorStop(0, theme.skyTop);
      skyGrad.addColorStop(0.55, theme.skyMid);
      skyGrad.addColorStop(1, theme.skyBottom);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, horizonY * 1.06);

      // 2. Stars (night / twilight / pastel)
      if (theme.stars > 0) {
        ctx.save();
        for (let i = 0; i < this.stars.length; i++) {
          const s = this.stars[i];
          const twinkle = 0.45 + 0.55 * Math.sin(time * s.speed + s.phase);
          ctx.globalAlpha = theme.stars * twinkle * 0.9;
          ctx.fillStyle = '#fffdf4';
          ctx.beginPath();
          ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 3. Sun or Crescent Moon + soft atmospheric halo (hidden in Cozy Rain)
      const cx = theme.celestialPos.x * w;
      const cy = theme.celestialPos.y * h;
      const baseR = Math.min(w, h) * 0.036;

      if (theme.celestial !== 'none') {
        ctx.save();
        const halo = ctx.createRadialGradient(cx, cy, baseR * 0.4, cx, cy, baseR * 5.2);
        halo.addColorStop(0, theme.sunGlow);
        halo.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(cx, cy, baseR * 5.2, 0, Math.PI * 2);
        ctx.fill();

        if (theme.celestial === 'moon') {
          const mr = baseR * 0.88;
          ctx.fillStyle = theme.sunColor;
          ctx.beginPath();
          ctx.arc(cx, cy, mr, 0.35 * Math.PI, 1.85 * Math.PI, false);
          ctx.quadraticCurveTo(cx - mr * 0.15, cy - mr * 0.05, cx + Math.cos(0.35 * Math.PI) * mr, cy + Math.sin(0.35 * Math.PI) * mr);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.fillStyle = theme.sunColor;
          ctx.beginPath();
          ctx.arc(cx, cy, baseR, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 4. Drifting painterly clouds
      this._drawClouds(ctx, theme, time);

      // 5. Far rolling hills
      ctx.beginPath();
      ctx.moveTo(0, horizonY + 40);
      const steps = 48;
      for (let i = 0; i <= steps; i++) {
        const nx = i / steps;
        ctx.lineTo(nx * w, this._farHillY(nx));
      }
      ctx.lineTo(w, horizonY + 40);
      ctx.closePath();
      const farGrad = ctx.createLinearGradient(0, h * 0.42, 0, horizonY + 10);
      farGrad.addColorStop(0, theme.hillFar);
      farGrad.addColorStop(1, shiftHex(theme.hillFar, -6, 0, 0));
      ctx.fillStyle = farGrad;
      ctx.fill();

      // 6. Mid rolling hills
      ctx.beginPath();
      ctx.moveTo(0, horizonY + 50);
      for (let i = 0; i <= steps; i++) {
        const nx = i / steps;
        ctx.lineTo(nx * w, this._midHillY(nx));
      }
      ctx.lineTo(w, horizonY + 50);
      ctx.closePath();
      const midGrad = ctx.createLinearGradient(0, h * 0.48, 0, horizonY + 25);
      midGrad.addColorStop(0, theme.hillMid);
      midGrad.addColorStop(1, shiftHex(theme.hillMid, -8, 2, 0));
      ctx.fillStyle = midGrad;
      ctx.fill();

      // 7. Distant trees along the pasture rim
      if (sceneryState.showFenceAndTrees) {
        this._drawTrees(ctx, theme, time);
      }

      // 8. Meadow ground plane
      const meadowGrad = ctx.createLinearGradient(0, horizonY - 8, 0, h);
      meadowGrad.addColorStop(0, theme.grassFar);
      meadowGrad.addColorStop(0.45, lerpHexSafe(theme.grassFar, theme.grassNear, 0.55));
      meadowGrad.addColorStop(1, theme.grassNear);
      ctx.fillStyle = meadowGrad;
      ctx.beginPath();
      ctx.moveTo(0, horizonY);
      ctx.quadraticCurveTo(w * 0.5, horizonY - h * 0.022, w, horizonY);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();

      // Soft warm sunlit contour swells across the meadow (feathered radial gradients)
      ctx.save();
      const glowAlpha = theme.snowCap ? 0.28 : 0.22;
      const drawSoftPatch = (cx, cy, rx, ry) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(1, ry / rx);
        const g = ctx.createRadialGradient(0, 0, rx * 0.1, 0, 0, rx);
        g.addColorStop(0, hexAlpha(theme.grassHighlight, glowAlpha));
        g.addColorStop(0.65, hexAlpha(theme.grassHighlight, glowAlpha * 0.35));
        g.addColorStop(1, hexAlpha(theme.grassHighlight, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };
      drawSoftPatch(w * 0.32, h * 0.72, w * 0.34, h * 0.11);
      drawSoftPatch(w * 0.74, h * 0.81, w * 0.32, h * 0.11);
      ctx.restore();

      // 9. Cozy rustic wooden pasture fence + Interactive Orchard Apple Tree!
      if (sceneryState.showFenceAndTrees) {
        this._drawFence(ctx, theme, horizonY);
        this._drawInteractiveAppleTree(ctx, theme, time);
      }

      // 10. Subtle meadow wildflowers (or subtle snow glints in Winter)
      this._drawMeadowDetails(ctx, theme, time);
    }

    _drawClouds(ctx, theme, time) {
      const w = this.width;
      const h = this.height;
      ctx.save();
      for (let i = 0; i < this.clouds.length; i++) {
        const c = this.clouds[i];
        const cx = (((c.x + time * c.speed) % 1.32) + 1.32) % 1.32 - 0.16;
        const px = cx * w;
        const py = c.y * h;
        const s = c.scale * (w / 1440);

        // Single unified cloud silhouette with smooth vertical sunlit-to-shadow gradient
        ctx.save();
        ctx.beginPath();
        for (let j = 0; j < c.puffs.length; j++) {
          const p = c.puffs[j];
          ctx.moveTo(px + p.ox * s + p.rx * s, py + p.oy * s);
          ctx.ellipse(
            px + p.ox * s,
            py + p.oy * s,
            p.rx * s,
            p.ry * s,
            0,
            0,
            Math.PI * 2
          );
        }
        // Soft flat cumulus base
        ctx.moveTo(px + s * 0.8, py + s * 0.14);
        ctx.ellipse(px, py + s * 0.14, s * 0.8, s * 0.22, 0, 0, Math.PI * 2);

        const cGrad = ctx.createLinearGradient(px, py - s * 0.55, px, py + s * 0.36);
        cGrad.addColorStop(0, theme.cloudColor);
        cGrad.addColorStop(0.72, theme.cloudColor);
        cGrad.addColorStop(1, theme.cloudShadow);
        ctx.fillStyle = cGrad;
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    _drawTrees(ctx, theme, time) {
      const w = this.width;
      const h = this.height;
      const scaleFactor = Math.min(w, h) / 900;

      for (let i = 0; i < this.trees.length; i++) {
        const t = this.trees[i];
        const tx = t.x * w;
        const ty = this._midHillY(t.x) + 10;
        const s = t.scale * scaleFactor;
        const sway = Math.sin(time * 1.1 + t.phase) * 2.2;

        // Trunk
        ctx.fillStyle = theme.fenceShadow;
        ctx.beginPath();
        ctx.moveTo(tx - s * 0.1, ty + 4);
        ctx.lineTo(tx - s * 0.05 + sway * 0.3, ty - s * 0.65);
        ctx.lineTo(tx + s * 0.06 + sway * 0.3, ty - s * 0.65);
        ctx.lineTo(tx + s * 0.11, ty + 4);
        ctx.closePath();
        ctx.fill();

        if (t.pine && !theme.blossomTrees) {
          // Layered cozy pine / spruce
          const tiers = 3;
          for (let k = 0; k < tiers; k++) {
            const frac = k / tiers;
            const bw = s * (0.68 - frac * 0.18);
            const by = ty - s * (0.38 + frac * 0.42);
            const tipY = by - s * (0.62 - frac * 0.08);
            ctx.fillStyle = theme.treeFoliage;
            ctx.beginPath();
            ctx.moveTo(tx + sway * (0.4 + frac * 0.6), tipY);
            ctx.lineTo(tx - bw, by);
            ctx.lineTo(tx + bw, by);
            ctx.closePath();
            ctx.fill();

            if (theme.snowCap) {
              ctx.fillStyle = theme.treeHighlight;
              ctx.beginPath();
              ctx.moveTo(tx + sway * (0.4 + frac * 0.6), tipY);
              ctx.lineTo(tx - bw * 0.56, lerp(tipY, by, 0.52));
              ctx.lineTo(tx + bw * 0.52, lerp(tipY, by, 0.48));
              ctx.closePath();
              ctx.fill();
            }
          }
        } else {
          // Soft rounded painterly canopy
          for (let c = 0; c < t.clusters.length; c++) {
            const cl = t.clusters[c];
            const cx = tx + cl.ox * s + sway;
            const cy = ty + cl.oy * s;
            const r = cl.r * s;
            ctx.fillStyle = theme.treeFoliage;
            ctx.beginPath();
            ctx.arc(cx, cy, r, 0, Math.PI * 2);
            ctx.fill();

            // Sunlit top crescent
            ctx.fillStyle = theme.treeHighlight;
            ctx.globalAlpha = theme.snowCap ? 0.72 : 0.45;
            ctx.beginPath();
            ctx.arc(cx - r * 0.16, cy - r * 0.2, r * 0.65, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
          }
        }
      }
    }

    _drawFence(ctx, theme, horizonY) {
      const w = this.width;
      const h = this.height;
      const postSpacing = Math.max(84, w / 15);
      const postH = Math.max(24, h * 0.036);
      const railThickness = Math.max(3.2, postH * 0.14);

      const fenceYAt = (x) => {
        const nx = x / w;
        return horizonY - Math.sin(nx * Math.PI) * h * 0.011 + 6;
      };

      ctx.save();

      // Horizontal rails (two rustic split rails)
      const railOffsets = [0.3, 0.66];
      for (let r = 0; r < railOffsets.length; r++) {
        const off = postH * railOffsets[r];
        ctx.strokeStyle = theme.fenceShadow;
        ctx.lineWidth = railThickness + 1.5;
        ctx.beginPath();
        for (let x = -20; x <= w + 20; x += 40) {
          const y = fenceYAt(x) - off + 1;
          if (x === -20) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        ctx.strokeStyle = theme.fenceWood;
        ctx.lineWidth = railThickness;
        ctx.beginPath();
        for (let x = -20; x <= w + 20; x += 40) {
          const y = fenceYAt(x) - off;
          if (x === -20) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Cozy winter snow cap on top rail
        if (theme.snowCap && r === 1) {
          ctx.strokeStyle = 'rgba(244, 249, 255, 0.85)';
          ctx.lineWidth = railThickness * 0.62;
          ctx.beginPath();
          for (let x = -20; x <= w + 20; x += 40) {
            const y = fenceYAt(x) - off - railThickness * 0.45;
            if (x === -20) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      }

      // Vertical fence posts
      const postW = Math.max(5.5, postH * 0.21);
      for (let x = postSpacing * 0.35; x < w + postSpacing; x += postSpacing) {
        const baseY = fenceYAt(x);

        // Soft post ground shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
        ctx.beginPath();
        ctx.ellipse(x + 4, baseY + 1, postW * 1.1, 2.6, 0, 0, Math.PI * 2);
        ctx.fill();

        // Post shadow side
        ctx.fillStyle = theme.fenceShadow;
        ctx.fillRect(x - postW * 0.5, baseY - postH, postW, postH + 2);

        // Post sunlit side
        ctx.fillStyle = theme.fenceWood;
        ctx.fillRect(x - postW * 0.5, baseY - postH, postW * 0.62, postH + 2);

        if (theme.snowCap) {
          ctx.fillStyle = '#f2f7fc';
          ctx.beginPath();
          ctx.ellipse(x, baseY - postH, postW * 0.65, 2.8, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
    }

    _drawInteractiveAppleTree(ctx, theme, time) {
      const t = this.getAppleTreeInfo();
      const s = t.s;
      const shake = this.appleTreeShake > 0
        ? Math.sin(this.appleTreeShake * Math.PI * 7) * 5.5 * this.appleTreeShake
        : 0;
      const sway = Math.sin(time * 1.2 + 0.8) * 1.8 + shake;

      ctx.save();

      // Ground shadow under apple tree
      ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
      ctx.beginPath();
      ctx.ellipse(t.x + 6, t.y + 4, s * 0.88, s * 0.18, 0, 0, Math.PI * 2);
      ctx.fill();

      // Sturdy warm apple-tree trunk & main forks
      ctx.fillStyle = theme.fenceShadow;
      ctx.beginPath();
      ctx.moveTo(t.x - s * 0.14, t.y + 4);
      ctx.quadraticCurveTo(t.x - s * 0.09, t.y - s * 0.45, t.x - s * 0.22 + sway * 0.25, t.y - s * 0.86);
      ctx.lineTo(t.x - s * 0.12 + sway * 0.25, t.y - s * 0.88);
      ctx.lineTo(t.x + sway * 0.2, t.y - s * 0.62);
      ctx.lineTo(t.x + s * 0.16 + sway * 0.25, t.y - s * 0.88);
      ctx.lineTo(t.x + s * 0.24 + sway * 0.25, t.y - s * 0.84);
      ctx.quadraticCurveTo(t.x + s * 0.09, t.y - s * 0.44, t.x + s * 0.15, t.y + 4);
      ctx.closePath();
      ctx.fill();

      // Sunlit trunk edge
      ctx.fillStyle = theme.fenceWood;
      ctx.beginPath();
      ctx.moveTo(t.x - s * 0.08, t.y + 2);
      ctx.quadraticCurveTo(t.x - s * 0.05, t.y - s * 0.4, t.x - s * 0.02 + sway * 0.15, t.y - s * 0.72);
      ctx.lineTo(t.x + s * 0.05 + sway * 0.15, t.y - s * 0.72);
      ctx.quadraticCurveTo(t.x + s * 0.03, t.y - s * 0.4, t.x + s * 0.06, t.y + 2);
      ctx.closePath();
      ctx.fill();

      // Lush rounded canopy lobes
      const lobes = [
        { ox: -0.44, oy: -1.04, r: 0.44 },
        { ox: 0.44, oy: -1.02, r: 0.42 },
        { ox: -0.22, oy: -1.36, r: 0.46 },
        { ox: 0.22, oy: -1.34, r: 0.45 },
        { ox: 0.0, oy: -1.16, r: 0.52 },
      ];
      for (let i = 0; i < lobes.length; i++) {
        const lb = lobes[i];
        const lx = t.x + lb.ox * s + sway;
        const ly = t.y + lb.oy * s;
        const lr = lb.r * s;
        ctx.fillStyle = theme.treeFoliage;
        ctx.beginPath();
        ctx.arc(lx, ly, lr, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = theme.treeHighlight;
        ctx.globalAlpha = theme.snowCap ? 0.58 : 0.42;
        ctx.beginPath();
        ctx.arc(lx - lr * 0.16, ly - lr * 0.22, lr * 0.64, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      // Glossy red apples hanging in canopy (click tree to shake one down!)
      for (let i = 0; i < this.treeApples.length; i++) {
        const ap = this.treeApples[i];
        if (ap.regrow > 0) continue;
        const ax = t.x + ap.ox * s + sway * 1.1;
        const ay = t.y + ap.oy * s;
        const ar = Math.max(4.0, s * 0.075);
        ctx.fillStyle = '#d93636';
        ctx.beginPath();
        ctx.arc(ax, ay, ar, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 236, 232, 0.72)';
        ctx.beginPath();
        ctx.arc(ax - ar * 0.3, ay - ar * 0.3, ar * 0.32, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    _drawMeadowDetails(ctx, theme, time) {
      const w = this.width;
      const h = this.height;
      if (theme.snowCap) {
        // Gentle icy snow sparkles on the pasture
        ctx.save();
        for (let i = 0; i < this.flowers.length; i++) {
          const f = this.flowers[i];
          const twinkle = 0.2 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(time * 2.2 + f.phase), 3);
          ctx.globalAlpha = twinkle;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(f.x * w, f.y * h, f.size * 0.75, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        return;
      }

      const alphaBase = theme.id === 'night' ? 0.35 : 0.75;
      ctx.save();
      for (let i = 0; i < this.flowers.length; i++) {
        const f = this.flowers[i];
        const fx = f.x * w;
        const fy = f.y * h;
        const sway = Math.sin(time * 1.8 + f.phase) * 1.5;
        ctx.globalAlpha = alphaBase;
        ctx.fillStyle = f.color;
        ctx.beginPath();
        ctx.arc(fx + sway, fy, f.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    drawForegroundGrass(ctx, theme, time) {
      const w = this.width;
      const h = this.height;
      const baseColor = shiftHex(theme.grassNear, -8, 4, 0);
      const lightColor = theme.grassHighlight;

      ctx.save();
      for (let i = 0; i < this.fgGrass.length; i++) {
        const g = this.fgGrass[i];
        const gx = g.x * w;
        const sway = Math.sin(time * 1.7 + g.phase) * 7 + g.lean;
        const gh = g.h * (h / 950);

        ctx.fillStyle = g.shade > 0.62 ? lightColor : baseColor;
        ctx.globalAlpha = theme.snowCap ? 0.45 : 0.85;
        ctx.beginPath();
        ctx.moveTo(gx - g.width, h + 2);
        ctx.quadraticCurveTo(gx + sway * 0.35, h - gh * 0.55, gx + sway, h - gh);
        ctx.quadraticCurveTo(gx + sway * 0.35 + g.width * 0.7, h - gh * 0.55, gx + g.width, h + 2);
        ctx.closePath();
        ctx.fill();
      }

      // Soft subtle atmospheric light wash tying foreground and horses together
      if (theme.ambientLight) {
        ctx.globalAlpha = 1;
        ctx.fillStyle = theme.ambientLight;
        ctx.fillRect(0, 0, w, h);
      }
      ctx.restore();
    }
  }

  function lerpHexSafe(a, b, t) {
    return P.Utils.mixHex(a, b, t);
  }

  P.Scenery = Scenery;
})();
