(function () {
  const P = (window.Pasture = window.Pasture || {});
  const { clamp, lerp } = P.Utils;

  class ParticleSystem {
    constructor() {
      this.ambient = [];
      this.effects = [];
      this.ripples = [];
      this.currentType = null;
      this.width = 1920;
      this.height = 1080;
    }

    resize(w, h) {
      this.width = w;
      this.height = h;
      if (this.currentType) {
        this._populateAmbient(this.currentType);
      }
    }

    setAmbientType(type) {
      if (this.currentType === type && this.ambient.length > 0) return;
      this.currentType = type;
      this._populateAmbient(type);
    }

    _populateAmbient(type) {
      const countMap = {
        pollen: 36,
        goldMotes: 42,
        fireflies: 40,
        snow: 95,
        petals: 48,
        rain: 145,
      };
      const count = countMap[type] || 36;
      this.ambient = [];
      for (let i = 0; i < count; i++) {
        this.ambient.push(this._makeAmbientParticle(type, true));
      }
    }

    _makeAmbientParticle(type, randomY) {
      const w = this.width;
      const h = this.height;
      const x = Math.random() * w;
      let y = randomY ? Math.random() * h : -15;

      if (type === 'fireflies') {
        y = h * (0.48 + Math.random() * 0.48);
        return {
          type,
          x,
          y,
          vx: (Math.random() - 0.5) * 18,
          vy: (Math.random() - 0.5) * 12,
          r: 1.8 + Math.random() * 2.2,
          phase: Math.random() * Math.PI * 2,
          freq: 1.4 + Math.random() * 2.2,
          life: 0,
        };
      }

      if (type === 'snow') {
        return {
          type,
          x,
          y,
          vx: -10 - Math.random() * 18,
          vy: 26 + Math.random() * 44,
          r: 1.4 + Math.random() * 2.8,
          phase: Math.random() * Math.PI * 2,
          freq: 1.1 + Math.random() * 1.5,
          alpha: 0.45 + Math.random() * 0.48,
        };
      }

      if (type === 'rain') {
        return {
          type,
          x: Math.random() * (w + 180) - 60,
          y: randomY ? Math.random() * h : -30,
          vx: -95 - Math.random() * 45,
          vy: 470 + Math.random() * 210,
          len: 12 + Math.random() * 14,
          alpha: 0.24 + Math.random() * 0.34,
        };
      }

      if (type === 'petals') {
        return {
          type,
          x,
          y,
          vx: 16 + Math.random() * 24,
          vy: 16 + Math.random() * 22,
          r: 3.0 + Math.random() * 3.0,
          phase: Math.random() * Math.PI * 2,
          rot: Math.random() * Math.PI * 2,
          rotSpeed: (Math.random() - 0.5) * 2.4,
          freq: 1.2 + Math.random() * 1.4,
          color: Math.random() > 0.4 ? '#ffd6e4' : '#ffeaf1',
        };
      }

      // pollen / goldMotes
      y = randomY ? h * (0.28 + Math.random() * 0.7) : h * (0.35 + Math.random() * 0.6);
      return {
        type,
        x,
        y,
        vx: 7 + Math.random() * 14,
        vy: -3 + (Math.random() - 0.5) * 8,
        r: 1.4 + Math.random() * 2.1,
        phase: Math.random() * Math.PI * 2,
        freq: 0.9 + Math.random() * 1.4,
        alpha: 0.35 + Math.random() * 0.45,
      };
    }

    spawnHoofPuff(x, y, dir, intensity, isSnow) {
      const count = intensity > 0.75 ? 3 : 2;
      for (let i = 0; i < count; i++) {
        this.effects.push({
          kind: 'puff',
          x: x + (Math.random() - 0.5) * 8,
          y: y - 2 + (Math.random() - 0.5) * 4,
          vx: -dir * (18 + Math.random() * 42) * intensity + (Math.random() - 0.5) * 14,
          vy: -(14 + Math.random() * 32) * intensity,
          r: (3.2 + Math.random() * 4.5) * (0.7 + intensity * 0.5),
          age: 0,
          maxAge: 0.42 + Math.random() * 0.28,
          color: isSnow ? '#f3f8fc' : (Math.random() > 0.35 ? '#c8b48e' : '#7ea85b'),
          alpha: isSnow ? 0.65 : 0.48,
        });
      }
    }

    spawnHearts(x, y, count) {
      const n = count || 4;
      for (let i = 0; i < n; i++) {
        this.effects.push({
          kind: 'heart',
          x: x + (Math.random() - 0.5) * 28,
          y: y + (Math.random() - 0.5) * 14,
          vx: (Math.random() - 0.5) * 20,
          vy: -(24 + Math.random() * 26),
          size: 7 + Math.random() * 5,
          phase: Math.random() * Math.PI * 2,
          age: 0,
          maxAge: 1.3 + Math.random() * 0.55,
          color: i % 2 === 0 ? '#ff7c94' : '#ffadbb',
        });
      }
    }

    spawnSparkles(x, y, count, color) {
      const n = count || 5;
      for (let i = 0; i < n; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 14 + Math.random() * 34;
        this.effects.push({
          kind: 'sparkle',
          x: x + (Math.random() - 0.5) * 20,
          y: y + (Math.random() - 0.5) * 16,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 12,
          size: 3.5 + Math.random() * 3.5,
          age: 0,
          maxAge: 0.75 + Math.random() * 0.45,
          color: color || '#ffe79e',
        });
      }
    }

    spawnCrumbs(x, y, treatType) {
      const color =
        treatType === 'goldenCarrot'
          ? '#ffd859'
          : treatType === 'carrot'
            ? '#f08632'
            : treatType === 'apple'
              ? '#f5ebd1'
              : '#ffffff';
      for (let i = 0; i < 4; i++) {
        this.effects.push({
          kind: 'crumb',
          x: x + (Math.random() - 0.5) * 10,
          y: y + (Math.random() - 0.5) * 6,
          vx: (Math.random() - 0.5) * 44,
          vy: -16 - Math.random() * 26,
          r: 1.8 + Math.random() * 1.8,
          age: 0,
          maxAge: 0.45 + Math.random() * 0.25,
          color,
        });
      }
    }

    spawnRainSplash(x, y) {
      this.ripples.push({
        x,
        y,
        age: 0,
        maxAge: 0.42,
        small: true,
      });
    }

    spawnMeadowRipple(x, y) {
      this.ripples.push({
        x,
        y,
        age: 0,
        maxAge: 0.75,
        small: false,
      });
    }

    update(dt, time, enabledAmbient) {
      const w = this.width;
      const h = this.height;

      if (enabledAmbient) {
        for (let i = 0; i < this.ambient.length; i++) {
          const p = this.ambient[i];
          if (p.type === 'fireflies') {
            p.x += (p.vx + Math.sin(time * 0.7 + p.phase) * 10) * dt;
            p.y += (p.vy + Math.cos(time * 0.9 + p.phase) * 8) * dt;
            if (p.x < -20) p.x = w + 20;
            if (p.x > w + 20) p.x = -20;
            if (p.y < h * 0.44) p.vy = Math.abs(p.vy);
            if (p.y > h * 0.96) p.vy = -Math.abs(p.vy);
          } else if (p.type === 'snow') {
            p.x += (p.vx + Math.sin(time * p.freq + p.phase) * 18) * dt;
            p.y += p.vy * dt;
            if (p.y > h + 12) {
              p.y = -12;
              p.x = Math.random() * (w + 100);
            }
            if (p.x < -20) p.x = w + 20;
          } else if (p.type === 'rain') {
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            if (p.y > h + 20 || p.x < -80) {
              if (p.y > h * 0.62 && Math.random() < 0.22 && this.ripples.length < 22) {
                this.spawnRainSplash(
                  clamp(p.x, 20, w - 20),
                  h * (0.64 + Math.random() * 0.32)
                );
              }
              p.y = -20 - Math.random() * 50;
              p.x = Math.random() * (w + 220) - 40;
            }
          } else if (p.type === 'petals') {
            p.x += (p.vx + Math.sin(time * p.freq + p.phase) * 16) * dt;
            p.y += (p.vy + Math.cos(time * p.freq * 0.8 + p.phase) * 8) * dt;
            p.rot += p.rotSpeed * dt;
            if (p.y > h + 15 || p.x > w + 25) {
              p.y = -12;
              p.x = Math.random() * w * 1.1 - w * 0.15;
            }
          } else {
            // pollen / goldMotes
            p.x += (p.vx + Math.sin(time * p.freq + p.phase) * 7) * dt;
            p.y += (p.vy + Math.cos(time * p.freq + p.phase) * 6) * dt;
            if (p.x > w + 20) p.x = -20;
            if (p.y < h * 0.25) p.y = h * 0.95;
            if (p.y > h + 15) p.y = h * 0.35;
          }
        }
      }

      for (let i = this.effects.length - 1; i >= 0; i--) {
        const e = this.effects[i];
        e.age += dt;
        if (e.age >= e.maxAge) {
          this.effects.splice(i, 1);
          continue;
        }
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        if (e.kind === 'puff') {
          e.vx *= Math.pow(0.25, dt);
          e.vy += 20 * dt;
          e.r += 7 * dt;
        } else if (e.kind === 'crumb') {
          e.vy += 120 * dt;
        } else if (e.kind === 'heart') {
          e.x += Math.sin(time * 4.5 + e.phase) * 14 * dt;
        } else if (e.kind === 'sparkle') {
          e.vx *= Math.pow(0.4, dt);
          e.vy *= Math.pow(0.4, dt);
        }
      }

      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const r = this.ripples[i];
        r.age += dt;
        if (r.age >= r.maxAge) {
          this.ripples.splice(i, 1);
        }
      }
    }

    drawRipples(ctx) {
      for (let i = 0; i < this.ripples.length; i++) {
        const r = this.ripples[i];
        const t = r.age / r.maxAge;
        const alpha = (1 - t) * 0.55;
        const rx = r.small ? lerp(2, 13, t) : lerp(8, 38, t);
        const ry = rx * 0.36;
        ctx.save();
        ctx.strokeStyle = r.small
          ? `rgba(212, 232, 248, ${(alpha * 0.7).toFixed(3)})`
          : `rgba(255, 248, 224, ${alpha.toFixed(3)})`;
        ctx.lineWidth = (r.small ? 1.1 : 2) * (1 - t * 0.5);
        ctx.beginPath();
        ctx.ellipse(r.x, r.y, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    drawEffects(ctx) {
      for (let i = 0; i < this.effects.length; i++) {
        const e = this.effects[i];
        const t = clamp(e.age / e.maxAge, 0, 1);
        const fade = t < 0.2 ? t / 0.2 : 1 - (t - 0.2) / 0.8;

        if (e.kind === 'puff') {
          ctx.save();
          ctx.globalAlpha = fade * e.alpha;
          ctx.fillStyle = e.color;
          ctx.beginPath();
          ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (e.kind === 'crumb') {
          ctx.save();
          ctx.globalAlpha = 1 - t;
          ctx.fillStyle = e.color;
          ctx.beginPath();
          ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (e.kind === 'heart') {
          const s = e.size * (0.75 + 0.35 * Math.sin(Math.min(1, t * 2.5) * Math.PI * 0.5));
          ctx.save();
          ctx.translate(e.x, e.y);
          ctx.globalAlpha = fade * 0.92;
          ctx.fillStyle = e.color;
          ctx.beginPath();
          ctx.moveTo(0, s * 0.35);
          ctx.bezierCurveTo(-s * 0.95, -s * 0.2, -s * 0.55, -s * 0.95, 0, -s * 0.35);
          ctx.bezierCurveTo(s * 0.55, -s * 0.95, s * 0.95, -s * 0.2, 0, s * 0.35);
          ctx.fill();
          ctx.restore();
        } else if (e.kind === 'sparkle') {
          const s = e.size * (1 - t * 0.4);
          ctx.save();
          ctx.translate(e.x, e.y);
          ctx.globalAlpha = fade * 0.95;
          ctx.fillStyle = e.color;
          ctx.beginPath();
          ctx.moveTo(0, -s);
          ctx.quadraticCurveTo(0, 0, s, 0);
          ctx.quadraticCurveTo(0, 0, 0, s);
          ctx.quadraticCurveTo(0, 0, -s, 0);
          ctx.quadraticCurveTo(0, 0, 0, -s);
          ctx.fill();
          ctx.restore();
        }
      }
    }

    drawAmbient(ctx, time, enabled) {
      if (!enabled) return;
      for (let i = 0; i < this.ambient.length; i++) {
        const p = this.ambient[i];
        if (p.type === 'fireflies') {
          const glow = 0.28 + 0.72 * (0.5 + 0.5 * Math.sin(time * p.freq + p.phase));
          ctx.save();
          const grad = ctx.createRadialGradient(p.x, p.y, 0.5, p.x, p.y, p.r * 5.2);
          grad.addColorStop(0, `rgba(246, 255, 174, ${(0.95 * glow).toFixed(3)})`);
          grad.addColorStop(0.4, `rgba(210, 240, 118, ${(0.38 * glow).toFixed(3)})`);
          grad.addColorStop(1, 'rgba(210, 240, 118, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * 5.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (p.type === 'snow') {
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (p.type === 'rain') {
          ctx.save();
          ctx.strokeStyle = `rgba(214, 232, 248, ${p.alpha.toFixed(3)})`;
          ctx.lineWidth = 1.25;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x + p.vx * (p.len / p.vy), p.y + p.len);
          ctx.stroke();
          ctx.restore();
        } else if (p.type === 'petals') {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.globalAlpha = 0.85;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.r, p.r * 0.56, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else {
          const shimmer = 0.5 + 0.5 * Math.sin(time * p.freq + p.phase);
          ctx.save();
          ctx.globalAlpha = p.alpha * (0.55 + 0.45 * shimmer);
          ctx.fillStyle = p.type === 'goldMotes' ? '#ffebad' : '#fffdf4';
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    }
  }

  P.ParticleSystem = ParticleSystem;
})();
