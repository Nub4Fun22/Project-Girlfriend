(function () {
  const P = (window.Pasture = window.Pasture || {});
  const { clamp, lerp, smoothstep } = P.Utils;

  class WildlifeAndSkyFX {
    constructor(scenery) {
      this.scenery = scenery;
      this.width = 1920;
      this.height = 1080;

      // 1. Butterfly that flutters & lands right on a standing horse's nose!
      this.butterfly = {
        active: false,
        state: 'wander', // 'wander' | 'approach' | 'perched' | 'leave'
        x: -40,
        y: 300,
        vx: 40,
        vy: 0,
        wingPhase: 0,
        colorA: '#ffb347',
        colorB: '#ff7b54',
        targetHorseId: null,
        timer: 6,
        respawnTimer: 5,
      };

      // 2. Cozy Songbird that occasionally hops onto a wooden fence post
      this.songbird = {
        active: false,
        state: 'flyIn', // 'flyIn' | 'perched' | 'flyOut'
        x: -30,
        y: 200,
        targetX: 500,
        targetY: 500,
        facing: 1,
        wingPhase: 0,
        hopPhase: 0,
        timer: 0,
        respawnTimer: 8,
        bellyColor: '#d96b43', // warm robin breast
      };

      // 3. Distant gliding bird flock across the hills
      this.flock = {
        active: false,
        x: -100,
        y: 220,
        dir: 1,
        speed: 44,
        birds: [],
        respawnTimer: 11,
      };

      // 4. After-Rain Pastel Rainbow
      this.rainbow = {
        timer: 0,
        duration: 18,
      };

      // 5. Special "I Love You" glowing sky message (Ana & Seby / Bubu & Dudu kiss!)
      this.loveMessage = {
        timer: 0,
        duration: 8.5,
        text: 'I Love You',
        sparkles: [],
      };
    }

    resize(w, h) {
      this.width = w;
      this.height = h;
    }

    triggerRainbow() {
      this.rainbow.timer = this.rainbow.duration;
    }

    triggerLoveSkyMessage(customText) {
      this.loveMessage.text = customText || 'I Love You';
      this.loveMessage.timer = this.loveMessage.duration;
      this.loveMessage.sparkles = [];
      for (let i = 0; i < 24; i++) {
        this.loveMessage.sparkles.push({
          ox: (Math.random() - 0.5) * 440,
          oy: (Math.random() - 0.5) * 95,
          size: 4 + Math.random() * 5,
          phase: Math.random() * Math.PI * 2,
          isHeart: i % 3 === 0,
        });
      }
    }

    update(dt, time, theme, herd, sceneryState) {
      // Decay rainbow & love sky message
      if (this.rainbow.timer > 0) {
        this.rainbow.timer = Math.max(0, this.rainbow.timer - dt);
      }
      if (this.loveMessage.timer > 0) {
        this.loveMessage.timer = Math.max(0, this.loveMessage.timer - dt);
      }

      this._updateButterfly(dt, time, theme, herd);
      this._updateSongbird(dt, time, theme, sceneryState);
      this._updateFlock(dt, time, theme);
    }

    _updateButterfly(dt, time, theme, herd) {
      const bf = this.butterfly;
      const butterflyFriendly = !theme.snowCap && !theme.isRain && theme.id !== 'night';

      // Clear butterfly nose flag on all horses first
      for (let i = 0; i < herd.horses.length; i++) {
        herd.horses[i].hasButterflyOnNose = false;
      }

      if (!butterflyFriendly) {
        if (bf.active) bf.state = 'leave';
        else return;
      }

      if (!bf.active) {
        bf.respawnTimer -= dt;
        if (bf.respawnTimer <= 0 && butterflyFriendly) {
          bf.active = true;
          bf.state = 'wander';
          const fromLeft = Math.random() > 0.5;
          bf.x = fromLeft ? -20 : this.width + 20;
          bf.y = this.height * (0.42 + Math.random() * 0.25);
          bf.vx = fromLeft ? 58 : -58;
          bf.vy = 0;
          bf.timer = 4 + Math.random() * 4;
          bf.targetHorseId = null;
          const palettes = [
            ['#ffad42', '#e8682c'], // warm monarch
            ['#92c8ff', '#5c93e6'], // sky morpho
            ['#f5a9cb', '#d978a8'], // pastel rose
            ['#ffe875', '#f0b840'], // meadow swallowtail
          ];
          const pick = palettes[Math.floor(Math.random() * palettes.length)];
          bf.colorA = pick[0];
          bf.colorB = pick[1];
        }
        return;
      }

      bf.wingPhase += dt * (bf.state === 'perched' ? 4.2 : 16.5);

      if (bf.state === 'wander') {
        bf.x += bf.vx * dt;
        bf.y += Math.sin(time * 3.8) * 34 * dt;
        bf.timer -= dt;

        // Look for a calm standing horse to land on its nose!
        if (bf.timer <= 0) {
          const candidates = herd.horses.filter(
            (h) => h.gaitValue < 0.12 && h.grazeAmount < 0.3 && !h.eatStage && !h.social
          );
          if (candidates.length > 0) {
            const chosen = candidates[Math.floor(Math.random() * candidates.length)];
            bf.targetHorseId = chosen.config.id;
            bf.state = 'approach';
            bf.timer = 7;
          } else {
            bf.timer = 2.5;
          }
        }
        if (bf.x < -80 || bf.x > this.width + 80) {
          bf.active = false;
          bf.respawnTimer = 8 + Math.random() * 8;
        }
      } else if (bf.state === 'approach') {
        const hr = herd.getHorseById(bf.targetHorseId);
        if (!hr || hr.gaitValue > 0.22 || hr.grazeAmount > 0.4 || hr.eatStage) {
          bf.state = 'leave';
          return;
        }
        const muz = herd.getHorseMuzzleWorld(hr);
        const tx = muz.x + hr.facing * 2;
        const ty = muz.y - 7 * hr.scale;
        const dx = tx - bf.x;
        const dy = ty - bf.y;
        const dist = Math.hypot(dx, dy);

        if (dist < 10) {
          bf.state = 'perched';
          bf.timer = 3.8 + Math.random() * 1.8;
          bf.x = tx;
          bf.y = ty;
        } else {
          const spd = Math.min(135, 55 + dist * 0.7);
          bf.x += (dx / dist) * spd * dt;
          bf.y += (dy / dist) * spd * dt + Math.sin(time * 7.5) * 14 * dt;
          bf.vx = dx >= 0 ? 1 : -1;
        }
        bf.timer -= dt;
        if (bf.timer <= 0 && bf.state === 'approach') {
          bf.state = 'leave';
        }
      } else if (bf.state === 'perched') {
        const hr = herd.getHorseById(bf.targetHorseId);
        if (!hr || hr.gaitValue > 0.16 || hr.eatStage) {
          bf.state = 'leave';
          return;
        }
        hr.hasButterflyOnNose = true;
        const muz = herd.getHorseMuzzleWorld(hr);
        bf.x = muz.x + hr.facing * 2;
        bf.y = muz.y - 7 * hr.scale;
        bf.timer -= dt;
        if (bf.timer <= 0) {
          bf.state = 'leave';
          bf.vx = (Math.random() > 0.5 ? 1 : -1) * 75;
        }
      } else {
        // 'leave'
        bf.x += (bf.vx || 70) * dt;
        bf.y -= 36 * dt - Math.sin(time * 5.2) * 20 * dt;
        if (bf.x < -50 || bf.x > this.width + 50 || bf.y < -40) {
          bf.active = false;
          bf.respawnTimer = 11 + Math.random() * 12;
        }
      }
    }

    _updateSongbird(dt, time, theme, sceneryState) {
      const sb = this.songbird;
      if (!sceneryState.showFenceAndTrees || theme.id === 'night' || theme.isRain) {
        if (sb.active) sb.state = 'flyOut';
        else return;
      }

      if (!sb.active) {
        sb.respawnTimer -= dt;
        if (sb.respawnTimer <= 0 && sceneryState.showFenceAndTrees && theme.id !== 'night' && !theme.isRain) {
          sb.active = true;
          sb.state = 'flyIn';
          const postSpacing = Math.max(84, this.width / 15);
          const postIdx = 3 + Math.floor(Math.random() * 9);
          const postX = clamp(postSpacing * (0.35 + postIdx), 260, this.width - 140);
          const nx = postX / this.width;
          const postH = Math.max(24, this.height * 0.036);
          const fenceY = this.scenery.getHorizonY() - Math.sin(nx * Math.PI) * this.height * 0.011 + 6;
          sb.targetX = postX;
          sb.targetY = fenceY - postH - 4;

          const fromLeft = Math.random() > 0.5;
          sb.x = fromLeft ? -25 : this.width + 25;
          sb.y = this.height * (0.28 + Math.random() * 0.16);
          sb.facing = fromLeft ? 1 : -1;
          sb.bellyColor = Math.random() > 0.45 ? '#d96b43' : '#65a4d6';
        }
        return;
      }

      if (sb.state === 'flyIn') {
        sb.wingPhase += dt * 18;
        const dx = sb.targetX - sb.x;
        const dy = sb.targetY - sb.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 8) {
          sb.x = sb.targetX;
          sb.y = sb.targetY;
          sb.state = 'perched';
          sb.timer = 5.5 + Math.random() * 5.0;
        } else {
          const spd = Math.min(220, 95 + dist * 0.8);
          sb.x += (dx / dist) * spd * dt;
          sb.y += (dy / dist) * spd * dt + Math.sin(time * 8) * 14 * dt;
          sb.facing = dx >= 0 ? 1 : -1;
        }
      } else if (sb.state === 'perched') {
        sb.hopPhase += dt;
        sb.timer -= dt;
        if (Math.random() < dt * 0.5) sb.facing *= -1;
        if (sb.timer <= 0) {
          sb.state = 'flyOut';
        }
      } else {
        sb.wingPhase += dt * 18;
        sb.x += sb.facing * 180 * dt;
        sb.y -= 72 * dt + Math.sin(time * 9) * 16 * dt;
        if (sb.x < -40 || sb.x > this.width + 40 || sb.y < -40) {
          sb.active = false;
          sb.respawnTimer = 14 + Math.random() * 14;
        }
      }
    }

    _updateFlock(dt, time, theme) {
      const fl = this.flock;
      if (!fl.active) {
        fl.respawnTimer -= dt;
        if (fl.respawnTimer <= 0 && theme.id !== 'night' && !theme.isRain) {
          fl.active = true;
          fl.dir = Math.random() > 0.5 ? 1 : -1;
          fl.x = fl.dir > 0 ? -90 : this.width + 90;
          fl.y = this.height * (0.16 + Math.random() * 0.18);
          fl.speed = 38 + Math.random() * 20;
          const count = 4 + Math.floor(Math.random() * 4);
          fl.birds = [];
          for (let i = 0; i < count; i++) {
            fl.birds.push({
              ox: -i * 18 * fl.dir + (Math.random() - 0.5) * 10,
              oy: (i % 2 === 0 ? -1 : 1) * i * 7 + (Math.random() - 0.5) * 8,
              phase: Math.random() * Math.PI * 2,
              scale: 0.72 + Math.random() * 0.4,
            });
          }
        }
        return;
      }

      fl.x += fl.dir * fl.speed * dt;
      fl.y += Math.sin(time * 0.7) * 6 * dt;
      if ((fl.dir > 0 && fl.x > this.width + 160) || (fl.dir < 0 && fl.x < -160)) {
        fl.active = false;
        fl.respawnTimer = 22 + Math.random() * 18;
      }
    }

    /**
     * Drawn behind the fence/hills or across the sky (Rainbow, Distant Flock, Sky "I Love You" message).
     */
    drawSkyLayer(ctx, theme, time) {
      const w = this.width;
      const h = this.height;

      // 1. After-Rain Pastel Rainbow arching peacefully above the meadow
      if (this.rainbow.timer > 0) {
        const rem = this.rainbow.timer;
        const dur = this.rainbow.duration;
        const fadeIn = smoothstep(0, 2.2, dur - rem);
        const fadeOut = smoothstep(0, 3.5, rem);
        const alpha = fadeIn * fadeOut * 0.34;
        if (alpha > 0.01) {
          const cx = w * 0.54;
          const cy = this.scenery.getHorizonY() + h * 0.09;
          const baseR = Math.min(w * 0.42, h * 0.52);
          const bands = [
            '#ff8a8a',
            '#ffbd7a',
            '#fff08a',
            '#9ee69e',
            '#8ccbff',
            '#b8a3ff',
          ];
          ctx.save();
          ctx.lineCap = 'butt';
          for (let i = 0; i < bands.length; i++) {
            ctx.strokeStyle = P.Utils.hexAlpha(bands[i], alpha);
            ctx.lineWidth = Math.max(7, baseR * 0.032);
            ctx.beginPath();
            ctx.arc(cx, cy, baseR - i * ctx.lineWidth * 0.88, Math.PI * 1.06, Math.PI * 1.94);
            ctx.stroke();
          }
          ctx.restore();
        }
      }

      // 2. Distant calm bird flock gliding across sky
      if (this.flock.active) {
        ctx.save();
        ctx.strokeStyle = theme.id === 'golden' ? 'rgba(65, 42, 48, 0.58)' : 'rgba(42, 56, 68, 0.46)';
        ctx.lineWidth = 1.6;
        ctx.lineCap = 'round';
        for (let i = 0; i < this.flock.birds.length; i++) {
          const b = this.flock.birds[i];
          const bx = this.flock.x + b.ox;
          const by = this.flock.y + b.oy;
          const flap = Math.sin(time * 6.5 + b.phase) * 4.2 * b.scale;
          const span = 7.5 * b.scale;
          ctx.beginPath();
          ctx.moveTo(bx - span, by - flap);
          ctx.quadraticCurveTo(bx - span * 0.35, by - 2.5 - flap * 0.4, bx, by);
          ctx.quadraticCurveTo(bx + span * 0.35, by - 2.5 - flap * 0.4, bx + span, by - flap);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 3. Special "I Love You" Sky Message (Ana & Seby / Bubu & Dudu Kiss!)
      if (this.loveMessage.timer > 0) {
        const rem = this.loveMessage.timer;
        const dur = this.loveMessage.duration;
        const fadeIn = smoothstep(0, 1.3, dur - rem);
        const fadeOut = smoothstep(0, 2.0, rem);
        const alpha = fadeIn * fadeOut;

        const cx = w * 0.5;
        const cy = h * 0.24 - (dur - rem) * 2.2;
        const fontSize = Math.round(clamp(w * 0.044, 38, 72));

        ctx.save();
        ctx.globalAlpha = alpha;

        // Soft warm romantic glow halo behind the sky lettering
        const halo = ctx.createRadialGradient(cx, cy, 10, cx, cy, fontSize * 4.4);
        halo.addColorStop(0, 'rgba(255, 198, 218, 0.42)');
        halo.addColorStop(0.5, 'rgba(255, 224, 196, 0.16)');
        halo.addColorStop(1, 'rgba(255, 224, 196, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.ellipse(cx, cy, fontSize * 4.6, fontSize * 1.8, 0, 0, Math.PI * 2);
        ctx.fill();

        // Twinkling little hearts & stars framing the message
        for (let i = 0; i < this.loveMessage.sparkles.length; i++) {
          const sp = this.loveMessage.sparkles[i];
          const tw = 0.45 + 0.55 * Math.sin(time * 4.2 + sp.phase);
          const sx = cx + sp.ox * (w / 1440);
          const sy = cy + sp.oy * (h / 860) + Math.sin(time * 1.8 + sp.phase) * 5;
          ctx.save();
          ctx.translate(sx, sy);
          ctx.globalAlpha = alpha * tw * 0.92;
          if (sp.isHeart) {
            const s = sp.size * 0.9;
            ctx.fillStyle = '#ff94b2';
            ctx.beginPath();
            ctx.moveTo(0, s * 0.35);
            ctx.bezierCurveTo(-s * 0.95, -s * 0.2, -s * 0.55, -s * 0.95, 0, -s * 0.35);
            ctx.bezierCurveTo(s * 0.55, -s * 0.95, s * 0.95, -s * 0.2, 0, s * 0.35);
            ctx.fill();
          } else {
            const s = sp.size * 0.72;
            ctx.fillStyle = '#fff5c8';
            ctx.beginPath();
            ctx.moveTo(0, -s);
            ctx.quadraticCurveTo(0, 0, s, 0);
            ctx.quadraticCurveTo(0, 0, 0, s);
            ctx.quadraticCurveTo(0, 0, -s, 0);
            ctx.quadraticCurveTo(0, 0, 0, -s);
            ctx.fill();
          }
          ctx.restore();
        }

        // Elegant warm serif/script sky typography with soft cloud glow
        ctx.font = `italic 600 ${fontSize}px Georgia, "Palatino Linotype", serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = 'rgba(255, 130, 170, 0.72)';
        ctx.shadowBlur = 22;
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(92, 42, 62, 0.38)';
        ctx.strokeText(this.loveMessage.text, cx, cy);

        const textGrad = ctx.createLinearGradient(cx, cy - fontSize * 0.5, cx, cy + fontSize * 0.5);
        textGrad.addColorStop(0, '#fffdf9');
        textGrad.addColorStop(0.55, '#ffe8f0');
        textGrad.addColorStop(1, '#ffd4b8');
        ctx.fillStyle = textGrad;
        ctx.fillText(this.loveMessage.text, cx, cy);

        ctx.restore();
      }
    }

    /**
     * Drawn over the meadow & horses (Songbird on fence + Butterfly landing on horse's nose!).
     */
    drawForegroundLayer(ctx, time) {
      // 1. Cozy Fence Songbird
      if (this.songbird.active) {
        const sb = this.songbird;
        const hop = sb.state === 'perched' ? Math.abs(Math.sin(sb.hopPhase * 3.2)) * 2.5 : 0;
        ctx.save();
        ctx.translate(sb.x, sb.y - hop);
        ctx.scale(sb.facing, 1);

        // Little bird body
        ctx.fillStyle = '#4e4643';
        ctx.beginPath();
        ctx.ellipse(0, 0, 6.2, 4.5, -0.15, 0, Math.PI * 2);
        ctx.fill();

        // Warm robin/bluebird breast
        ctx.fillStyle = sb.bellyColor;
        ctx.beginPath();
        ctx.ellipse(2.2, 1.0, 4.0, 3.2, 0.1, 0, Math.PI * 2);
        ctx.fill();

        // Head & tiny beak
        ctx.fillStyle = '#4e4643';
        ctx.beginPath();
        ctx.arc(4.8, -3.2, 3.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#e8b34a';
        ctx.beginPath();
        ctx.moveTo(7.8, -3.4);
        ctx.lineTo(10.8, -2.5);
        ctx.lineTo(7.8, -1.8);
        ctx.closePath();
        ctx.fill();
        // Eye
        ctx.fillStyle = '#111';
        ctx.beginPath();
        ctx.arc(5.8, -3.7, 0.85, 0, Math.PI * 2);
        ctx.fill();

        // Tail
        ctx.strokeStyle = '#3c3431';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(-5, 0);
        ctx.lineTo(-10.5, -2.5 + Math.sin(time * 5) * 1.2);
        ctx.stroke();

        // Fluttering wing when flying
        if (sb.state !== 'perched') {
          const wy = Math.sin(sb.wingPhase) * 9;
          ctx.fillStyle = '#5c524e';
          ctx.beginPath();
          ctx.moveTo(-2, -1);
          ctx.quadraticCurveTo(0, -4 - wy, 3, -1 - wy);
          ctx.lineTo(2, 1);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // 2. Delicate Meadow Butterfly (with 3D fluttering wings!)
      if (this.butterfly.active) {
        const bf = this.butterfly;
        const flap = 0.28 + 0.72 * Math.abs(Math.sin(bf.wingPhase));
        const facing = bf.vx >= 0 ? 1 : -1;

        ctx.save();
        ctx.translate(bf.x, bf.y);
        ctx.scale(facing, 1);
        ctx.rotate(bf.state === 'perched' ? -0.15 : 0.12);

        // Far wing
        ctx.fillStyle = bf.colorB;
        ctx.beginPath();
        ctx.ellipse(-2.5, -4.5 * flap, 5.5, 4.4 * flap, -0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(-3.2, -1.2 * flap, 3.6, 2.8 * flap, -0.2, 0, Math.PI * 2);
        ctx.fill();

        // Near sunlit wing
        ctx.fillStyle = bf.colorA;
        ctx.beginPath();
        ctx.ellipse(-1.2, -5.2 * flap, 6.2, 4.8 * flap, -0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(-2.2, -1.0 * flap, 4.0, 3.1 * flap, -0.15, 0, Math.PI * 2);
        ctx.fill();

        // Tiny wing spot
        ctx.fillStyle = 'rgba(255, 252, 240, 0.78)';
        ctx.beginPath();
        ctx.arc(-1.8, -5.0 * flap, 1.3 * flap, 0, Math.PI * 2);
        ctx.fill();

        // Tiny butterfly body & antennae
        ctx.strokeStyle = '#2d221c';
        ctx.lineWidth = 1.3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-4, 0.5);
        ctx.lineTo(3.5, -0.6);
        ctx.stroke();

        ctx.restore();
      }
    }
  }

  P.WildlifeAndSkyFX = WildlifeAndSkyFX;
})();
