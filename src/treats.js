(function () {
  const P = (window.Pasture = window.Pasture || {});
  const { clamp } = P.Utils;

  class TreatManager {
    constructor() {
      this.modeActive = false;
      this.selectedType = 'carrot'; // 'carrot' | 'apple' | 'sugar'
      this.droppedTreats = [];
      this.handCooldown = 0;
    }

    setMode(active) {
      this.modeActive = !!active;
    }

    setType(type) {
      if (type === 'carrot' || type === 'apple' || type === 'sugar') {
        this.selectedType = type;
      }
    }

    dropTreat(x, y) {
      // Cap active meadow treats to keep it cozy and tidy
      if (this.droppedTreats.length >= 6) {
        this.droppedTreats.shift();
      }
      this.droppedTreats.push({
        id: 'treat_' + Date.now().toString(36) + '_' + Math.floor(Math.random() * 1000),
        type: this.selectedType,
        x,
        y,
        vy: -95,
        bounceY: -18,
        age: 0,
        eatenProgress: 0, // 0..1 while horse is crunching it
        claimedBy: null,
        consumed: false,
      });
    }

    update(dt) {
      if (this.handCooldown > 0) {
        this.handCooldown = Math.max(0, this.handCooldown - dt);
      }

      for (let i = this.droppedTreats.length - 1; i >= 0; i--) {
        const t = this.droppedTreats[i];
        t.age += dt;
        // Cute soft landing bounce onto the meadow
        if (t.bounceY < 0 || t.vy < 0) {
          t.vy += 420 * dt;
          t.bounceY += t.vy * dt;
          if (t.bounceY >= 0) {
            t.bounceY = 0;
            if (Math.abs(t.vy) > 45) {
              t.vy = -t.vy * 0.34;
            } else {
              t.vy = 0;
            }
          }
        }
        if (t.consumed || t.age > 35) {
          this.droppedTreats.splice(i, 1);
        }
      }
    }

    drawDroppedTreats(ctx, time) {
      for (let i = 0; i < this.droppedTreats.length; i++) {
        const t = this.droppedTreats[i];
        const scale = clamp(1 - t.eatenProgress * 0.72, 0.25, 1);

        ctx.save();
        // Soft shadow on grass
        ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
        ctx.beginPath();
        ctx.ellipse(t.x, t.y + 2, 13 * scale, 4.5 * scale, 0, 0, Math.PI * 2);
        ctx.fill();

        this.drawTreatGraphic(ctx, t.type, t.x, t.y + t.bounceY - 4, scale, time + i, false);
        ctx.restore();
      }
    }

    drawCursorTreat(ctx, pointerX, pointerY, time) {
      if (!this.modeActive || pointerX < 0 || pointerY < 0) return;
      const bob = Math.sin(time * 4.5) * 2.5;
      const readyScale = this.handCooldown > 0 ? 0.75 : 1.15;

      ctx.save();
      // Soft inviting warm glow behind held treat
      const glow = ctx.createRadialGradient(pointerX, pointerY + bob, 2, pointerX, pointerY + bob, 24);
      glow.addColorStop(0, 'rgba(255, 240, 190, 0.45)');
      glow.addColorStop(1, 'rgba(255, 240, 190, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(pointerX, pointerY + bob, 24, 0, Math.PI * 2);
      ctx.fill();

      this.drawTreatGraphic(ctx, this.selectedType, pointerX, pointerY + bob, readyScale, time, true);
      ctx.restore();
    }

    drawTreatGraphic(ctx, type, x, y, scale, time, tilted) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      if (tilted) {
        ctx.rotate(-0.35 + Math.sin(time * 3.2) * 0.08);
      }

      if (type === 'carrot') {
        // Leafy green fronds
        ctx.strokeStyle = '#3f8c43';
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(8, -2);
        ctx.quadraticCurveTo(14, -9, 18, -7);
        ctx.moveTo(8, -1);
        ctx.quadraticCurveTo(16, -4, 19, 0);
        ctx.moveTo(8, 0);
        ctx.quadraticCurveTo(14, 4, 17, 6);
        ctx.stroke();

        // Crisp tapered orange carrot body
        const grad = ctx.createLinearGradient(-14, -5, 10, 6);
        grad.addColorStop(0, '#ff9c3b');
        grad.addColorStop(0.6, '#eb6f24');
        grad.addColorStop(1, '#c95218');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(-14, 1.5);
        ctx.quadraticCurveTo(0, -6.5, 9, -4.5);
        ctx.quadraticCurveTo(11.5, 0, 9, 4.5);
        ctx.quadraticCurveTo(0, 5.5, -14, 1.5);
        ctx.closePath();
        ctx.fill();

        // Subtle carrot ridges
        ctx.strokeStyle = 'rgba(130, 42, 8, 0.35)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(-4, -2.5);
        ctx.lineTo(-4, 2.2);
        ctx.moveTo(2, -3.5);
        ctx.lineTo(2, 3.0);
        ctx.stroke();

        // Highlight
        ctx.strokeStyle = 'rgba(255, 232, 188, 0.55)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(-8, -1.2);
        ctx.quadraticCurveTo(0, -3.6, 6, -2.8);
        ctx.stroke();
      } else if (type === 'apple') {
        // Orchard red apple
        const grad = ctx.createRadialGradient(-3, -4, 1.5, 0, 0, 11);
        grad.addColorStop(0, '#ff6d66');
        grad.addColorStop(0.55, '#d63232');
        grad.addColorStop(1, '#8c1a20');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, -7.5);
        ctx.bezierCurveTo(7.5, -11, 12, -2, 8.5, 5.5);
        ctx.bezierCurveTo(6, 9.5, 2, 9.5, 0, 7.6);
        ctx.bezierCurveTo(-2, 9.5, -6, 9.5, -8.5, 5.5);
        ctx.bezierCurveTo(-12, -2, -7.5, -11, 0, -7.5);
        ctx.closePath();
        ctx.fill();

        // Glossy specular highlight
        ctx.fillStyle = 'rgba(255, 240, 236, 0.55)';
        ctx.beginPath();
        ctx.ellipse(-4.2, -3.2, 2.2, 3.6, -0.3, 0, Math.PI * 2);
        ctx.fill();

        // Stem & leaf
        ctx.strokeStyle = '#5c3c24';
        ctx.lineWidth = 1.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, -7.2);
        ctx.quadraticCurveTo(1, -11.5, 3, -12.5);
        ctx.stroke();

        ctx.fillStyle = '#5aa84f';
        ctx.beginPath();
        ctx.ellipse(5.5, -10, 4.2, 2.2, -0.35, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Sparkling Sugar Cube
        ctx.rotate(0.18);
        // Top face
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(0, -9);
        ctx.lineTo(9, -4.5);
        ctx.lineTo(0, 0);
        ctx.lineTo(-9, -4.5);
        ctx.closePath();
        ctx.fill();
        // Left face
        ctx.fillStyle = '#ece8df';
        ctx.beginPath();
        ctx.moveTo(-9, -4.5);
        ctx.lineTo(0, 0);
        ctx.lineTo(0, 9);
        ctx.lineTo(-9, 4.5);
        ctx.closePath();
        ctx.fill();
        // Right face
        ctx.fillStyle = '#d9d3c7';
        ctx.beginPath();
        ctx.moveTo(9, -4.5);
        ctx.lineTo(0, 0);
        ctx.lineTo(0, 9);
        ctx.lineTo(9, 4.5);
        ctx.closePath();
        ctx.fill();

        // Twinkling sugar sparkle
        const sp = 0.5 + 0.5 * Math.sin(time * 6.0);
        ctx.fillStyle = `rgba(255, 244, 185, ${(0.5 + sp * 0.5).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(-3, -5, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  P.TreatManager = TreatManager;
})();
