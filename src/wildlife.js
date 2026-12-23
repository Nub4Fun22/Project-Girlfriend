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

      // 5. Ultra-Romantic "I Love You" Sky Celebration + Fireworks + Floating Lanterns!
      this.loveMessage = {
        timer: 0,
        duration: 11.5,
        text: 'I Love You',
        subtitle: '',
        sparkles: [],
        lanterns: [],
      };
      this.fireworkQueue = [];
      this.fireworkRockets = [];
      this.fireworkSparks = [];
      this.fireworkFlashes = [];
    }

    resize(w, h) {
      this.width = w;
      this.height = h;
    }

    triggerRainbow() {
      this.rainbow.timer = this.rainbow.duration;
    }

    triggerLoveSkyMessage(customText, nameA, nameB) {
      this.loveMessage.text = customText || 'I Love You';
      this.loveMessage.subtitle =
        nameA && nameB ? `♥   ${nameA}  &  ${nameB}   ♥` : '♥   Forever & Always   ♥';
      this.loveMessage.timer = this.loveMessage.duration;

      // Orbiting stardust & floating pastel hearts around the sky calligraphy
      this.loveMessage.sparkles = [];
      for (let i = 0; i < 34; i++) {
        const ang = (i / 34) * Math.PI * 2;
        this.loveMessage.sparkles.push({
          ox: Math.cos(ang) * (205 + (i % 3) * 38) + (Math.random() - 0.5) * 35,
          oy: Math.sin(ang) * (66 + (i % 2) * 26) + (Math.random() - 0.5) * 18,
          size: 4.5 + Math.random() * 5.2,
          phase: Math.random() * Math.PI * 2,
          isHeart: i % 2 === 0,
        });
      }

      // Warm glowing paper sky lanterns drifting gently upward from behind the hills
      this.loveMessage.lanterns = [];
      for (let i = 0; i < 8; i++) {
        this.loveMessage.lanterns.push({
          x: this.width * (0.1 + (i / 7) * 0.8 + (Math.random() - 0.5) * 0.06),
          y: this.height * (0.56 + Math.random() * 0.1),
          vy: -(22 + Math.random() * 16),
          swayPhase: Math.random() * Math.PI * 2,
          scale: 0.72 + Math.random() * 0.45,
        });
      }

      // Schedule a choreographed romantic fireworks finale (Heart & Chrysanthemum bursts!)
      const palettes = [
        ['#ff88b0', '#ffd2e4', '#fff5cc'], // Romantic Rose & Champagne
        ['#ffd670', '#ffaa64', '#fff8d6'], // Warm Sunset Gold
        ['#d0a8ff', '#ff9cc4', '#f2e8ff'], // Dreamy Lavender Rose
        ['#ff7a98', '#ff5e84', '#ffe0eb'], // Deep Heart Pink
        ['#ffe08a', '#9ee6ff', '#ffffff'], // Starlight Gold
      ];
      const launchPlan = [
        { delay: 0.15, tx: 0.2, ty: 0.21, kind: 'heart' },
        { delay: 0.55, tx: 0.8, ty: 0.2, kind: 'heart' },
        { delay: 1.25, tx: 0.34, ty: 0.15, kind: 'chrysanthemum' },
        { delay: 1.75, tx: 0.68, ty: 0.16, kind: 'chrysanthemum' },
        { delay: 2.55, tx: 0.5, ty: 0.13, kind: 'heart' },
        { delay: 3.35, tx: 0.16, ty: 0.27, kind: 'chrysanthemum' },
        { delay: 3.9, tx: 0.84, ty: 0.26, kind: 'heart' },
        { delay: 4.8, tx: 0.29, ty: 0.19, kind: 'heart' },
        { delay: 5.4, tx: 0.72, ty: 0.18, kind: 'chrysanthemum' },
        { delay: 6.2, tx: 0.5, ty: 0.15, kind: 'heart' },
      ];
      for (let i = 0; i < launchPlan.length; i++) {
        const lp = launchPlan[i];
        this.fireworkQueue.push({
          delay: lp.delay,
          targetX: lp.tx,
          targetY: lp.ty,
          kind: lp.kind,
          colors: palettes[i % palettes.length],
        });
      }
    }

    _launchRocket(item) {
      const targetX = item.targetX * this.width;
      const targetY = item.targetY * this.height;
      const startX = targetX + (Math.random() - 0.5) * 90;
      const startY = this.scenery.getHorizonY() + 10;
      const flightTime = 0.78 + Math.random() * 0.22;
      this.fireworkRockets.push({
        x: startX,
        y: startY,
        vx: (targetX - startX) / flightTime,
        vy: (targetY - startY) / flightTime - 0.5 * 140 * flightTime,
        age: 0,
        flightTime,
        kind: item.kind,
        colors: item.colors,
        trail: [],
      });
    }

    _detonateFirework(rocket) {
      const cx = rocket.x;
      const cy = rocket.y;
      const cols = rocket.colors;

      this.fireworkFlashes.push({
        x: cx,
        y: cy,
        color: cols[0],
        age: 0,
        maxAge: 0.55,
        radius: Math.min(this.width, this.height) * 0.16,
      });

      if (rocket.kind === 'heart') {
        // Grand Parametric Heart Firework Burst!
        const count = 38;
        const speedScale = Math.min(this.width, this.height) * 0.0128;
        for (let i = 0; i < count; i++) {
          const t = (i / count) * Math.PI * 2;
          const hx = 16 * Math.pow(Math.sin(t), 3);
          const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
          const jitter = 0.94 + Math.random() * 0.12;
          this.fireworkSparks.push({
            x: cx,
            y: cy,
            vx: hx * speedScale * jitter,
            vy: hy * speedScale * jitter,
            color: cols[i % cols.length],
            size: 3.1 + Math.random() * 1.6,
            age: 0,
            maxAge: 1.9 + Math.random() * 0.45,
            drag: 0.946,
            gravity: 36,
            twinklePhase: Math.random() * Math.PI * 2,
            trail: [],
          });
        }
        // Soft inner golden core ring
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * Math.PI * 2;
          const spd = 38 + Math.random() * 28;
          this.fireworkSparks.push({
            x: cx,
            y: cy,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            color: '#fff6d4',
            size: 2.3,
            age: 0,
            maxAge: 1.25 + Math.random() * 0.3,
            drag: 0.93,
            gravity: 34,
            twinklePhase: Math.random() * Math.PI * 2,
            trail: [],
          });
        }
      } else {
        // Grand Multi-Ring Chrysanthemum / Willow Firework!
        const count = 48;
        const maxSpeed = Math.min(this.width, this.height) * 0.24;
        for (let i = 0; i < count; i++) {
          const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.12;
          const ring = i % 3 === 0 ? 0.56 : 1.0;
          const spd = maxSpeed * ring * (0.78 + Math.random() * 0.34);
          this.fireworkSparks.push({
            x: cx,
            y: cy,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            color: cols[i % cols.length],
            size: ring > 0.7 ? 3.0 + Math.random() * 1.5 : 2.3,
            age: 0,
            maxAge: 1.85 + Math.random() * 0.55,
            drag: 0.955,
            gravity: 52,
            twinklePhase: Math.random() * Math.PI * 2,
            trail: [],
          });
        }
      }
    }

    _updateFireworks(dt) {
      // Staggered launch queue
      for (let i = this.fireworkQueue.length - 1; i >= 0; i--) {
        const q = this.fireworkQueue[i];
        q.delay -= dt;
        if (q.delay <= 0) {
          this._launchRocket(q);
          this.fireworkQueue.splice(i, 1);
        }
      }

      // Ascending rockets
      for (let i = this.fireworkRockets.length - 1; i >= 0; i--) {
        const r = this.fireworkRockets[i];
        r.age += dt;
        r.trail.push({ x: r.x, y: r.y });
        if (r.trail.length > 9) r.trail.shift();
        r.vy += 140 * dt;
        r.x += r.vx * dt;
        r.y += r.vy * dt;
        if (r.age >= r.flightTime) {
          this._detonateFirework(r);
          this.fireworkRockets.splice(i, 1);
        }
      }

      // Burst sparks with graceful air drag & gravity trails
      for (let i = this.fireworkSparks.length - 1; i >= 0; i--) {
        const s = this.fireworkSparks[i];
        s.age += dt;
        if (s.age >= s.maxAge) {
          this.fireworkSparks.splice(i, 1);
          continue;
        }
        s.trail.push({ x: s.x, y: s.y });
        if (s.trail.length > 6) s.trail.shift();
        const dampMul = Math.pow(s.drag, dt * 60);
        s.vx *= dampMul;
        s.vy = s.vy * dampMul + s.gravity * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
      }

      // Detonation sky flashes
      for (let i = this.fireworkFlashes.length - 1; i >= 0; i--) {
        const f = this.fireworkFlashes[i];
        f.age += dt;
        if (f.age >= f.maxAge) {
          this.fireworkFlashes.splice(i, 1);
        }
      }

      // Floating glowing sky lanterns during the celebration
      if (this.loveMessage.timer > 0) {
        for (let i = 0; i < this.loveMessage.lanterns.length; i++) {
          const l = this.loveMessage.lanterns[i];
          l.y += l.vy * dt;
          l.x += Math.sin(l.swayPhase + l.y * 0.02) * 10 * dt;
        }
      }
    }

    update(dt, time, theme, herd, sceneryState) {
      if (this.rainbow.timer > 0) {
        this.rainbow.timer = Math.max(0, this.rainbow.timer - dt);
      }
      if (this.loveMessage.timer > 0) {
        this.loveMessage.timer = Math.max(0, this.loveMessage.timer - dt);
      }

      this._updateFireworks(dt);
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

      // 3. Romantic Sky Fireworks, Floating Lanterns & "I Love You" Calligraphy!
      this._drawRomanticCelebration(ctx, time);
    }

    _drawRomanticCelebration(ctx, time) {
      const w = this.width;
      const h = this.height;
      const hasLove = this.loveMessage.timer > 0;
      const hasFireworks =
        this.fireworkRockets.length > 0 ||
        this.fireworkSparks.length > 0 ||
        this.fireworkFlashes.length > 0;

      if (!hasLove && !hasFireworks) return;

      const rem = this.loveMessage.timer;
      const dur = this.loveMessage.duration;
      const fadeIn = hasLove ? smoothstep(0, 0.85, dur - rem) : 0;
      const fadeOut = hasLove ? smoothstep(0, 2.2, rem) : 0;
      const alpha = fadeIn * fadeOut;

      ctx.save();

      // 3a. Soft dreamy rose-gold & dusk-violet romantic sky blush across upper sky
      if (alpha > 0.01) {
        const blushGrad = ctx.createLinearGradient(0, 0, 0, this.scenery.getHorizonY());
        blushGrad.addColorStop(0, `rgba(42, 20, 56, ${(0.38 * alpha).toFixed(3)})`);
        blushGrad.addColorStop(0.55, `rgba(148, 56, 98, ${(0.22 * alpha).toFixed(3)})`);
        blushGrad.addColorStop(1, 'rgba(255, 180, 195, 0)');
        ctx.fillStyle = blushGrad;
        ctx.fillRect(0, 0, w, this.scenery.getHorizonY());

        // Floating glowing paper sky lanterns drifting peacefully upward
        for (let i = 0; i < this.loveMessage.lanterns.length; i++) {
          const l = this.loveMessage.lanterns[i];
          if (l.y < -30) continue;
          const lAlpha = alpha * clamp((l.y + 20) / (h * 0.25), 0, 1);
          const s = l.scale;
          ctx.save();
          ctx.translate(l.x, l.y);
          ctx.globalAlpha = lAlpha * 0.9;

          const lGlow = ctx.createRadialGradient(0, 0, 2, 0, 0, 22 * s);
          lGlow.addColorStop(0, 'rgba(255, 222, 138, 0.72)');
          lGlow.addColorStop(1, 'rgba(255, 178, 96, 0)');
          ctx.fillStyle = lGlow;
          ctx.beginPath();
          ctx.arc(0, 0, 22 * s, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#ffcf7d';
          ctx.beginPath();
          ctx.roundRect ? ctx.roundRect(-5.5 * s, -7.5 * s, 11 * s, 14 * s, 3.5 * s) : ctx.rect(-5.5 * s, -7.5 * s, 11 * s, 14 * s);
          ctx.fill();
          ctx.fillStyle = '#fff9d6';
          ctx.beginPath();
          ctx.ellipse(0, 2.5 * s, 3.2 * s, 3.6 * s, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // 3b. Firework Detonation Sky Flashes
      for (let i = 0; i < this.fireworkFlashes.length; i++) {
        const f = this.fireworkFlashes[i];
        const t = f.age / f.maxAge;
        const a = (1 - t) * (1 - t) * 0.42;
        const grad = ctx.createRadialGradient(f.x, f.y, 4, f.x, f.y, f.radius * (0.7 + t * 0.5));
        grad.addColorStop(0, P.Utils.hexAlpha(f.color, a));
        grad.addColorStop(1, P.Utils.hexAlpha(f.color, 0));
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius * (0.7 + t * 0.5), 0, Math.PI * 2);
        ctx.fill();
      }

      // 3c. Ascending Firework Rockets with shimmering golden comet trails
      for (let i = 0; i < this.fireworkRockets.length; i++) {
        const r = this.fireworkRockets[i];
        for (let k = 1; k < r.trail.length; k++) {
          const frac = k / r.trail.length;
          ctx.strokeStyle = `rgba(255, 232, 168, ${(frac * 0.75).toFixed(3)})`;
          ctx.lineWidth = 1.2 + frac * 1.8;
          ctx.beginPath();
          ctx.moveTo(r.trail[k - 1].x, r.trail[k - 1].y);
          ctx.lineTo(r.trail[k].x, r.trail[k].y);
          ctx.stroke();
        }
        ctx.fillStyle = '#fffdf0';
        ctx.beginPath();
        ctx.arc(r.x, r.y, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3d. Blooming Heart & Chrysanthemum Firework Sparks!
      for (let i = 0; i < this.fireworkSparks.length; i++) {
        const s = this.fireworkSparks[i];
        const t = clamp(s.age / s.maxAge, 0, 1);
        const twinkle = t > 0.55 ? (0.4 + 0.6 * Math.abs(Math.sin(time * 18 + s.twinklePhase))) : 1;
        const sa = Math.pow(1 - t, 1.35) * twinkle;
        if (sa < 0.02) continue;

        if (s.trail.length >= 2) {
          ctx.strokeStyle = P.Utils.hexAlpha(s.color, sa * 0.65);
          ctx.lineWidth = s.size * 0.72 * (1 - t * 0.45);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(s.trail[0].x, s.trail[0].y);
          for (let k = 1; k < s.trail.length; k++) {
            ctx.lineTo(s.trail[k].x, s.trail[k].y);
          }
          ctx.lineTo(s.x, s.y);
          ctx.stroke();
        }

        ctx.fillStyle = P.Utils.hexAlpha('#ffffff', sa * 0.95);
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * (1 - t * 0.35), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = P.Utils.hexAlpha(s.color, sa * 0.85);
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * 1.45 * (1 - t * 0.35), 0, Math.PI * 2);
        ctx.fill();
      }

      // 3e. Luminous Romantic "I Love You" Calligraphy + Ornate Heart Flourishes + Couple Subtitle
      if (alpha > 0.01) {
        const cx = w * 0.5;
        const cy = h * 0.255;
        const pulse = 1 + 0.024 * Math.sin(time * 3.1);
        const fontSize = Math.round(clamp(w * 0.052, 42, 82));

        ctx.save();
        ctx.globalAlpha = alpha;

        // Feathered dreamy rose-gold aura behind calligraphy (zero hard ellipse edge!)
        ctx.save();
        ctx.translate(cx, cy + fontSize * 0.12);
        ctx.scale(1, 0.46);
        const haloR = fontSize * 5.4;
        const halo = ctx.createRadialGradient(0, 0, 12, 0, 0, haloR);
        halo.addColorStop(0, 'rgba(255, 168, 206, 0.44)');
        halo.addColorStop(0.45, 'rgba(255, 214, 186, 0.18)');
        halo.addColorStop(1, 'rgba(255, 214, 186, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(0, 0, haloR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Orbiting stardust stars & floating pastel hearts framing the message
        for (let i = 0; i < this.loveMessage.sparkles.length; i++) {
          const sp = this.loveMessage.sparkles[i];
          const tw = 0.45 + 0.55 * Math.sin(time * 4.0 + sp.phase);
          const sx = cx + sp.ox * (w / 1440);
          const sy = cy + sp.oy * (h / 860) + Math.sin(time * 1.8 + sp.phase) * 5;
          ctx.save();
          ctx.translate(sx, sy);
          ctx.globalAlpha = alpha * tw * 0.94;
          if (sp.isHeart) {
            const hs = sp.size * 0.92;
            ctx.fillStyle = i % 4 === 0 ? '#ff7ba3' : '#ffc2d6';
            ctx.beginPath();
            ctx.moveTo(0, hs * 0.35);
            ctx.bezierCurveTo(-hs * 0.95, -hs * 0.2, -hs * 0.55, -hs * 0.95, 0, -hs * 0.35);
            ctx.bezierCurveTo(hs * 0.55, -hs * 0.95, hs * 0.95, -hs * 0.2, 0, hs * 0.35);
            ctx.fill();
          } else {
            const ss = sp.size * 0.78;
            ctx.fillStyle = '#fff5c4';
            ctx.beginPath();
            ctx.moveTo(0, -ss);
            ctx.quadraticCurveTo(0, 0, ss, 0);
            ctx.quadraticCurveTo(0, 0, 0, ss);
            ctx.quadraticCurveTo(0, 0, -ss, 0);
            ctx.quadraticCurveTo(0, 0, 0, -ss);
            ctx.fill();
          }
          ctx.restore();
        }

        // Delicate ornate scrollwork flourishes above & below lettering
        const fw = fontSize * 2.35;
        ctx.strokeStyle = 'rgba(255, 224, 198, 0.78)';
        ctx.lineWidth = 1.6;
        ctx.lineCap = 'round';
        // Bottom romantic flourish line + glowing center heart
        const fy = cy + fontSize * 0.58;
        ctx.beginPath();
        ctx.moveTo(cx - fw, fy);
        ctx.quadraticCurveTo(cx - fw * 0.45, fy - 7, cx - 14, fy);
        ctx.moveTo(cx + 14, fy);
        ctx.quadraticCurveTo(cx + fw * 0.45, fy - 7, cx + fw, fy);
        ctx.stroke();

        // Center glowing heart jewel on flourish
        ctx.save();
        ctx.translate(cx, fy);
        const fh = 7.5 * pulse;
        ctx.fillStyle = '#ff80aa';
        ctx.shadowColor = 'rgba(255, 130, 175, 0.9)';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.moveTo(0, fh * 0.4);
        ctx.bezierCurveTo(-fh, -fh * 0.2, -fh * 0.6, -fh * 0.95, 0, -fh * 0.32);
        ctx.bezierCurveTo(fh * 0.6, -fh * 0.95, fh, -fh * 0.2, 0, fh * 0.4);
        ctx.fill();
        ctx.restore();

        // Main pulsing calligraphic "I Love You"
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(pulse, pulse);
        ctx.font = `italic 600 ${fontSize}px Georgia, "Palatino Linotype", "Times New Roman", serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = 'rgba(255, 110, 165, 0.85)';
        ctx.shadowBlur = 28;
        ctx.lineWidth = 4.5;
        ctx.strokeStyle = 'rgba(84, 28, 52, 0.48)';
        ctx.strokeText(this.loveMessage.text, 0, 0);

        const textGrad = ctx.createLinearGradient(0, -fontSize * 0.55, 0, fontSize * 0.55);
        textGrad.addColorStop(0, '#ffffff');
        textGrad.addColorStop(0.5, '#ffe3ee');
        textGrad.addColorStop(1, '#ffd4a8');
        ctx.fillStyle = textGrad;
        ctx.fillText(this.loveMessage.text, 0, 0);
        ctx.restore();

        // Romantic couple subtitle beneath the flourish (e.g. "♥ Seby & Ana ♥")
        if (this.loveMessage.subtitle) {
          const subSize = Math.round(clamp(fontSize * 0.34, 16, 26));
          ctx.font = `italic 500 ${subSize}px Georgia, "Palatino Linotype", serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.shadowColor = 'rgba(255, 130, 175, 0.72)';
          ctx.shadowBlur = 14;
          ctx.fillStyle = '#fff0f5';
          ctx.fillText(this.loveMessage.subtitle, cx, fy + subSize * 1.15);
        }

        ctx.restore();
      }

      ctx.restore();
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
