(function () {
  const P = (window.Pasture = window.Pasture || {});
  const { clamp, lerp, seededRandom, hexAlpha, shiftHex, mixHex } = P.Utils;

  /**
   * Detects secret Easter egg name forms (case-insensitive!).
   */
  function getNameSecret(name) {
    const key = String(name || '').trim().toLowerCase();
    if (key === 'seby' || key === 'dudu') return 'hedgehog';
    if (key === 'ana' || key === 'bubu') return 'pig';
    if (key === 'unicorn') return 'unicorn';
    if (key === 'pegasus') return 'pegasus';
    if (key === 'rainbow') return 'rainbow';
    return null;
  }

  function makeRainbowGradient(ctx, x1, y1, x2, y2, time) {
    const grad = ctx.createLinearGradient(x1, y1, x2, y2);
    const shift = ((time * 0.14) % 1 + 1) % 1;
    const stops = ['#ff9aa2', '#ffdac1', '#fff3b0', '#b5ead7', '#a0c4ff', '#d0bfff', '#ff9aa2'];
    for (let i = 0; i < stops.length; i++) {
      const pos = clamp((i / (stops.length - 1) + shift * 0.18) % 1, 0, 1);
      grad.addColorStop(pos, stops[i]);
    }
    return grad;
  }

  function drawTaperedSegment(ctx, x1, y1, r1, x2, y2, r2, fillStyle) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 0.001) return;
    const nx = -dy / len;
    const ny = dx / len;

    ctx.fillStyle = fillStyle;
    ctx.beginPath();
    ctx.moveTo(x1 + nx * r1, y1 + ny * r1);
    ctx.lineTo(x2 + nx * r2, y2 + ny * r2);
    ctx.lineTo(x2 - nx * r2, y2 - ny * r2);
    ctx.lineTo(x1 - nx * r1, y1 - ny * r1);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.arc(x1, y1, r1, 0, Math.PI * 2);
    ctx.arc(x2, y2, r2, 0, Math.PI * 2);
    ctx.fill();
  }

  function makeTorsoGradient(ctx, pose, palette, isFar) {
    const g = ctx.createLinearGradient(0, pose.withers.y - 8, 0, pose.girth.y + 30);
    if (isFar) {
      g.addColorStop(0, shiftHex(palette.farLeg, 6, -2, 0));
      g.addColorStop(0.55, palette.farLeg);
      g.addColorStop(1, shiftHex(palette.farLeg, -8, 3, 0));
    } else {
      g.addColorStop(0, palette.highlight);
      g.addColorStop(0.38, palette.coat);
      g.addColorStop(0.84, palette.shadow);
      g.addColorStop(1, mixHex(palette.shadow, palette.deepShadow, 0.32));
    }
    return g;
  }

  function drawHorseLeg(ctx, leg, pose, palette, config, isFar) {
    const coatBase = isFar ? palette.farLeg : palette.coat;
    const coatHi = isFar ? shiftHex(palette.farLeg, 7, -2, 0) : palette.highlight;
    const coatSh = isFar ? shiftHex(palette.farLeg, -9, 3, 0) : palette.shadow;
    const markColor = isFar ? shiftHex(palette.marking, -13, 2, 0) : palette.marking;
    const upperGrad = makeTorsoGradient(ctx, pose, palette, isFar);

    ctx.save();

    if (leg.isHind) {
      const { hip, stifle, joint: hock, fetlock, hoof } = leg;
      ctx.fillStyle = upperGrad;
      ctx.beginPath();
      ctx.moveTo(hip.x - 19, hip.y - 12);
      ctx.quadraticCurveTo(hip.x - 22, (hip.y + hock.y) * 0.52, hock.x - 5.2, hock.y - 1);
      ctx.quadraticCurveTo(hock.x - 1.5, hock.y + 4.5, hock.x + 4.2, hock.y + 1);
      ctx.quadraticCurveTo(stifle.x + 9, stifle.y + 6, stifle.x + 12, stifle.y - 7);
      ctx.quadraticCurveTo(hip.x + 18, hip.y - 12, hip.x - 19, hip.y - 12);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = hexAlpha(coatSh, 0.35);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(hip.x - 16, hip.y + 6);
      ctx.quadraticCurveTo(hip.x - 15, (hip.y + hock.y) * 0.6, hock.x - 4, hock.y);
      ctx.stroke();

      drawTaperedSegment(ctx, hock.x, hock.y, 4.4, fetlock.x, fetlock.y, 3.1, coatBase);
      ctx.strokeStyle = hexAlpha(coatHi, 0.32);
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(hock.x + 2.0, hock.y + 2);
      ctx.lineTo(fetlock.x + 1.4, fetlock.y - 1);
      ctx.stroke();

      drawTaperedSegment(ctx, fetlock.x, fetlock.y, 3.3, hoof.x - 1.4, hoof.y - 3.6, 3.1, coatBase);
    drawLegMarking(ctx, hock, fetlock, hoof, config.legMarking, markColor);
      if (config.accessories && config.accessories.legWraps) {
        drawLegWrap(ctx, hock, fetlock, config, isFar, true);
      }
    } else {
      const { shoulder, elbow, joint: knee, fetlock, hoof } = leg;
      ctx.fillStyle = upperGrad;
      ctx.beginPath();
      ctx.moveTo(shoulder.x - 12, shoulder.y - 2);
      ctx.quadraticCurveTo(elbow.x - 10, elbow.y + 5, knee.x - 4.4, knee.y);
      ctx.lineTo(knee.x + 4.4, knee.y);
      ctx.quadraticCurveTo(elbow.x + 11, elbow.y - 2, shoulder.x + 12, shoulder.y + 2);
      ctx.closePath();
      ctx.fill();

      drawTaperedSegment(ctx, knee.x, knee.y, 4.1, fetlock.x, fetlock.y, 2.9, coatBase);
      ctx.strokeStyle = hexAlpha(coatHi, 0.3);
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(knee.x + 1.8, knee.y + 2);
      ctx.lineTo(fetlock.x + 1.2, fetlock.y - 1);
      ctx.stroke();

      drawTaperedSegment(ctx, fetlock.x, fetlock.y, 3.1, hoof.x - 1.4, hoof.y - 3.6, 3.0, coatBase);
      drawLegMarking(ctx, knee, fetlock, hoof, config.legMarking, markColor);
      if (config.accessories && config.accessories.legWraps) {
        drawLegWrap(ctx, knee, fetlock, config, isFar, false);
      }
    }

    drawHoof(ctx, leg.fetlock, leg.hoof, leg.pasternFlex, palette, isFar);
    ctx.restore();
  }

  function drawLegMarking(ctx, upperJoint, fetlock, hoof, legMarking, markColor) {
    if (!legMarking || legMarking === 'none') return;
    if (legMarking === 'coronets') {
      drawTaperedSegment(
        ctx,
        lerp(fetlock.x, hoof.x - 1.4, 0.42),
        lerp(fetlock.y, hoof.y - 3.6, 0.42),
        3.2,
        hoof.x - 1.4,
        hoof.y - 3.6,
        3.15,
        markColor
      );
    } else if (legMarking === 'socks') {
      const midX = lerp(fetlock.x, upperJoint.x, 0.38);
      const midY = lerp(fetlock.y, upperJoint.y, 0.38);
      drawTaperedSegment(ctx, midX, midY, 3.45, fetlock.x, fetlock.y, 3.15, markColor);
      drawTaperedSegment(ctx, fetlock.x, fetlock.y, 3.25, hoof.x - 1.4, hoof.y - 3.6, 3.15, markColor);
    } else if (legMarking === 'stockings') {
      const topX = lerp(fetlock.x, upperJoint.x, 0.84);
      const topY = lerp(fetlock.y, upperJoint.y, 0.84);
      drawTaperedSegment(ctx, topX, topY, 4.05, fetlock.x, fetlock.y, 3.15, markColor);
      drawTaperedSegment(ctx, fetlock.x, fetlock.y, 3.25, hoof.x - 1.4, hoof.y - 3.6, 3.15, markColor);
    }
  }

  function drawHoof(ctx, fetlock, hoof, pasternFlex, palette, isFar) {
    const hoofColor = isFar ? palette.hoofShadow : palette.hoof;
    const hoofHi = isFar ? palette.hoof : palette.hoofHighlight;
    const angle = clamp(pasternFlex * 0.48, -0.35, 0.52);

    ctx.save();
    ctx.translate(hoof.x, hoof.y);
    ctx.rotate(angle);

    ctx.fillStyle = hoofColor;
    ctx.beginPath();
    ctx.moveTo(-4.8, -5.2);
    ctx.lineTo(2.4, -5.4);
    ctx.lineTo(5.6, 0.3);
    ctx.lineTo(-4.4, 0.3);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = hexAlpha(hoofHi, 0.55);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(1.8, -4.5);
    ctx.lineTo(4.3, -0.4);
    ctx.stroke();

    ctx.restore();
  }

  function traceTorsoPath(ctx, pose) {
    const { withers, chest, backMid, croup, dock, flank, girth } = pose;
    ctx.beginPath();
    ctx.moveTo(withers.x, withers.y);
    ctx.bezierCurveTo(
      lerp(withers.x, backMid.x, 0.58), withers.y + 6.5,
      lerp(backMid.x, croup.x, 0.48), backMid.y - 1.5,
      croup.x, croup.y
    );
    ctx.bezierCurveTo(
      croup.x - 16, croup.y + 0.5,
      dock.x - 2, dock.y - 11,
      dock.x, dock.y
    );
    ctx.bezierCurveTo(
      dock.x - 3, dock.y + 18,
      flank.x - 19, flank.y + 2,
      flank.x, flank.y
    );
    ctx.bezierCurveTo(
      lerp(flank.x, girth.x, 0.45), flank.y + 5.5,
      lerp(flank.x, girth.x, 0.8), girth.y + 2.5,
      girth.x, girth.y
    );
    ctx.bezierCurveTo(
      girth.x + 17, girth.y - 1,
      chest.x + 6, chest.y + 14,
      chest.x, chest.y
    );
    ctx.bezierCurveTo(
      chest.x - 1, chest.y - 15,
      withers.x + 13, withers.y + 4,
      withers.x, withers.y
    );
    ctx.closePath();
  }

  function drawCoatPattern(ctx, pose, palette, config) {
    if (!config.pattern || config.pattern === 'solid') return;

    const rand = seededRandom(config.seed + 77);
    ctx.save();
    traceTorsoPath(ctx, pose);
    ctx.clip();

    const cx = (pose.withers.x + pose.croup.x) * 0.5;
    const cy = (pose.backMid.y + pose.girth.y) * 0.5;
    ctx.translate(cx, cy);
    ctx.rotate(pose.bodyPitch);

    if (config.pattern === 'dapples') {
      for (let i = 0; i < 28; i++) {
        const px = -46 + rand() * 86;
        const py = -16 + rand() * 34;
        const rx = 4.2 + rand() * 4.4;
        const ry = rx * (0.72 + rand() * 0.35);
        const rot = (rand() - 0.5) * 0.6;

        ctx.fillStyle = hexAlpha(palette.dappleRim, 0.25);
        ctx.beginPath();
        ctx.ellipse(px, py, rx * 1.18, ry * 1.18, rot, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = hexAlpha(palette.dappleLight, 0.52);
        ctx.beginPath();
        ctx.ellipse(px, py, rx * 0.78, ry * 0.78, rot, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (config.pattern === 'pinto') {
      ctx.fillStyle = hexAlpha(palette.marking, 0.94);
      const patches = [
        { x: -16 + (rand() - 0.5) * 10, y: -6, rx: 23, ry: 20, rot: -0.2 },
        { x: 17 + (rand() - 0.5) * 8, y: 8, rx: 19, ry: 16, rot: 0.35 },
        { x: -39 + (rand() - 0.5) * 6, y: 12, rx: 14, ry: 12, rot: 0.1 },
      ];
      for (let i = 0; i < patches.length; i++) {
        const pt = patches[i];
        ctx.beginPath();
        ctx.ellipse(pt.x, pt.y, pt.rx, pt.ry, pt.rot, 0, Math.PI * 2);
        ctx.fill();
        for (let k = 0; k < 4; k++) {
          const ang = k * 1.55 + rand();
          ctx.beginPath();
          ctx.ellipse(
            pt.x + Math.cos(ang) * pt.rx * 0.65,
            pt.y + Math.sin(ang) * pt.ry * 0.6,
            pt.rx * 0.45,
            pt.ry * 0.45,
            rand(),
            0,
            Math.PI * 2
          );
          ctx.fill();
        }
      }
    } else if (config.pattern === 'appaloosa') {
      ctx.fillStyle = hexAlpha(palette.marking, 0.93);
      ctx.beginPath();
      ctx.ellipse(-30, -8, 29, 23, -0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(-44, 4, 18, 16, 0.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = hexAlpha(palette.coat, 0.92);
      for (let i = 0; i < 16; i++) {
        const sx = -50 + rand() * 40;
        const sy = -22 + rand() * 34;
        const sr = 2.0 + rand() * 3.1;
        ctx.beginPath();
        ctx.ellipse(sx, sy, sr, sr * (0.75 + rand() * 0.4), rand(), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  function metalHex(metalName) {
    if (metalName === 'silver') return { hi: '#e2e9f2', mid: '#c4cedb', dark: '#838e9e' };
    if (metalName === 'rosegold') return { hi: '#ffd4c7', mid: '#e8a496', dark: '#a8695e' };
    return { hi: '#ffe494', mid: '#e6bf64', dark: '#a87d2c' };
  }

  function getGearStyle(config) {
    return P.Presets.makeDefaultGearStyle(config && config.gearStyle);
  }

  /**
   * Protective equestrian Leg Wraps (Polo Wraps OR Contoured Splint Boots, on All 4 / Front / Hind legs!).
   */
  function drawLegWrap(ctx, upperJoint, fetlock, config, isFar, isHind) {
    const lw = getGearStyle(config).legWraps;
    if (lw.legs === 'front' && isHind) return;
    if (lw.legs === 'hind' && !isHind) return;

    const wrapBase = isFar ? shiftHex(lw.color, -14, 2, 0) : lw.color;
    const wrapHi = shiftHex(wrapBase, 14, -4, 0);
    const wrapTrim = isFar ? shiftHex(lw.trimColor, -14, 0, 0) : lw.trimColor;

    const topX = lerp(upperJoint.x, fetlock.x, 0.2);
    const topY = lerp(upperJoint.y, fetlock.y, 0.2);
    const botX = lerp(upperJoint.x, fetlock.x, 0.85);
    const botY = lerp(upperJoint.y, fetlock.y, 0.85);

    ctx.save();
    if (lw.style === 'boots') {
      drawTaperedSegment(ctx, topX, topY, 4.9, botX, botY, 4.3, wrapBase);
      ctx.strokeStyle = hexAlpha(wrapHi, 0.55);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(topX + 1.8, topY + 2);
      ctx.lineTo(botX + 1.5, botY - 2);
      ctx.stroke();

      ctx.strokeStyle = wrapTrim;
      ctx.lineWidth = 2.1;
      [0.25, 0.65].forEach((t) => {
        const sx = lerp(topX, botX, t);
        const sy = lerp(topY, botY, t);
        ctx.beginPath();
        ctx.moveTo(sx - 4.4, sy);
        ctx.lineTo(sx + 4.4, sy);
        ctx.stroke();
      });
    } else {
      drawTaperedSegment(ctx, topX, topY, 4.6, botX, botY, 3.9, wrapBase);
      ctx.strokeStyle = hexAlpha(wrapHi, 0.52);
      ctx.lineWidth = 1.05;
      for (let i = 1; i <= 3; i++) {
        const t = i / 4;
        const sx = lerp(topX, botX, t);
        const sy = lerp(topY, botY, t);
        ctx.beginPath();
        ctx.moveTo(sx - 3.8, sy - 0.8);
        ctx.lineTo(sx + 3.8, sy + 1.0);
        ctx.stroke();
      }
      ctx.strokeStyle = hexAlpha(wrapTrim, 0.9);
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(topX - 4.1, topY + 0.8);
      ctx.lineTo(topX + 4.1, topY + 0.8);
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * Cozy Customizable Horse Blanket (independent Main, Accent, Trim colors + 5 Patterns!).
   */
  function drawCozyBlanket(ctx, pose, config) {
    const bk = getGearStyle(config).blanket;
    const base = bk.color;
    const accent = bk.accentColor;
    const trim = bk.trimColor;
    const pat = bk.pattern;
    const met = metalHex(bk.metal);

    ctx.save();
    traceTorsoPath(ctx, pose);
    ctx.clip();

    const cx = (pose.withers.x + pose.croup.x) * 0.5;
    const cy = (pose.backMid.y + pose.girth.y) * 0.5;
    ctx.translate(cx, cy);
    ctx.rotate(pose.bodyPitch);

    const bGrad = ctx.createLinearGradient(0, -32, 0, 20);
    bGrad.addColorStop(0, shiftHex(base, 10, -2, 0));
    bGrad.addColorStop(0.65, base);
    bGrad.addColorStop(1, shiftHex(base, -12, 4, 0));
    ctx.fillStyle = bGrad;
    ctx.beginPath();
    ctx.moveTo(-42, -30);
    ctx.quadraticCurveTo(-5, -24, 28, -32);
    ctx.lineTo(34, 12);
    ctx.quadraticCurveTo(-5, 19, -46, 10);
    ctx.closePath();
    ctx.fill();

    if (pat === 'plaid') {
      ctx.strokeStyle = hexAlpha(trim, 0.45);
      ctx.lineWidth = 2.2;
      for (let x = -34; x <= 26; x += 14) {
        ctx.beginPath();
        ctx.moveTo(x, -30);
        ctx.lineTo(x + 2, 16);
        ctx.stroke();
      }
      ctx.strokeStyle = hexAlpha(accent, 0.58);
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(-46, -6);
      ctx.quadraticCurveTo(-4, -1, 34, -7);
      ctx.moveTo(-46, 4);
      ctx.quadraticCurveTo(-4, 9, 34, 3);
      ctx.stroke();
    } else if (pat === 'stripes') {
      ctx.strokeStyle = hexAlpha(accent, 0.72);
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(-46, -12);
      ctx.quadraticCurveTo(-4, -7, 34, -13);
      ctx.moveTo(-46, 1);
      ctx.quadraticCurveTo(-4, 6, 34, 0);
      ctx.stroke();
    } else if (pat === 'hearts') {
      ctx.fillStyle = hexAlpha(accent, 0.88);
      const pts = [[-28, -10], [-10, -6], [8, -10], [22, -4], [-18, 5], [0, 6], [16, 4]];
      for (let i = 0; i < pts.length; i++) {
        const [hx, hy] = pts[i];
        const s = 4.2;
        ctx.beginPath();
        ctx.moveTo(hx, hy + s * 0.35);
        ctx.bezierCurveTo(hx - s, hy - s * 0.2, hx - s * 0.55, hy - s * 0.95, hx, hy - s * 0.35);
        ctx.bezierCurveTo(hx + s * 0.55, hy - s * 0.95, hx + s, hy - s * 0.2, hx, hy + s * 0.35);
        ctx.fill();
      }
    } else if (pat === 'stars') {
      ctx.fillStyle = hexAlpha(accent, 0.9);
      const pts = [[-30, -10], [-14, -4], [4, -11], [20, -5], [-20, 6], [-2, 7], [15, 5]];
      for (let i = 0; i < pts.length; i++) {
        const [sx, sy] = pts[i];
        const s = 4.2;
        ctx.beginPath();
        ctx.moveTo(sx, sy - s);
        ctx.quadraticCurveTo(sx, sy, sx + s, sy);
        ctx.quadraticCurveTo(sx, sy, sx, sy + s);
        ctx.quadraticCurveTo(sx, sy, sx - s, sy);
        ctx.quadraticCurveTo(sx, sy, sx, sy - s);
        ctx.fill();
      }
    }

    ctx.strokeStyle = trim;
    ctx.lineWidth = 4.0;
    ctx.beginPath();
    ctx.moveTo(-46, 10);
    ctx.quadraticCurveTo(-5, 19, 34, 12);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.strokeStyle = trim;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(pose.withers.x + 8, pose.withers.y + 14);
    ctx.quadraticCurveTo(pose.chest.x + 2, pose.chest.y + 2, pose.chest.x - 4, pose.chest.y + 7);
    ctx.stroke();
    ctx.fillStyle = met.mid;
    ctx.fillRect(pose.chest.x - 2, pose.chest.y + 1, 4.5, 4.5);
    ctx.restore();
  }

  /**
   * Sculpted Customizable Leather Saddle (English OR Western with saddle horn, independent Pad/Trim/Metal!).
   */
  function drawSaddle(ctx, pose, config, time) {
    const sd = getGearStyle(config).saddle;
    const leather = sd.leatherColor;
    const leatherHi = shiftHex(leather, 16, -3, 2);
    const leatherSh = shiftHex(leather, -16, 4, -3);
    const padCol = sd.padColor;
    const padTrim = sd.padTrimColor;
    const met = metalHex(sd.metal);
    const isWestern = sd.style === 'western';

    const cx = lerp(pose.withers.x, pose.backMid.x, 0.56);
    const cy = lerp(pose.withers.y, pose.backMid.y, 0.62) + 4;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(pose.bodyPitch);

    // 1. Quilted Saddle Pad underneath
    ctx.fillStyle = padCol;
    ctx.strokeStyle = padTrim;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(-25, -4);
    ctx.quadraticCurveTo(0, -1, 23, -8);
    ctx.lineTo(25, isWestern ? 22 : 19);
    ctx.quadraticCurveTo(0, isWestern ? 26 : 23, -27, isWestern ? 21 : 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 2. Leather Girth / Cinch Strap
    ctx.strokeStyle = leatherSh;
    ctx.lineWidth = 5.2;
    ctx.beginPath();
    ctx.moveTo(6, 15);
    ctx.quadraticCurveTo(9, 28, 7, 43);
    ctx.stroke();
    ctx.strokeStyle = leather;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(6, 15);
    ctx.quadraticCurveTo(9, 28, 7, 43);
    ctx.stroke();

    // 3. Sculpted Leather Saddle Seat & Flap / Western Skirt
    const sadGrad = ctx.createLinearGradient(0, -16, 0, 26);
    sadGrad.addColorStop(0, leatherHi);
    sadGrad.addColorStop(0.55, leather);
    sadGrad.addColorStop(1, leatherSh);

    ctx.fillStyle = sadGrad;
    ctx.strokeStyle = hexAlpha(leatherSh, 0.78);
    ctx.lineWidth = 1.25;
    if (isWestern) {
      ctx.beginPath();
      ctx.moveTo(-23, -5);
      ctx.quadraticCurveTo(-2, 0, 19, -8);
      ctx.lineTo(22, 18);
      ctx.quadraticCurveTo(2, 24, -22, 18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = met.mid;
      ctx.strokeStyle = met.dark;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.arc(-13, 8, 3.0, 0, Math.PI * 2);
      ctx.arc(13, 6, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = leatherHi;
      ctx.beginPath();
      ctx.moveTo(-22, -7);
      ctx.quadraticCurveTo(-15, -18, -7, -7);
      ctx.quadraticCurveTo(3, -1, 13, -11);
      ctx.lineTo(15, -19);
      ctx.lineTo(19, -20);
      ctx.lineTo(20, -16);
      ctx.lineTo(17, -14);
      ctx.lineTo(20, -6);
      ctx.quadraticCurveTo(4, 3, -19, -2);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(-17, -4);
      ctx.quadraticCurveTo(-2, 1, 16, -7);
      ctx.quadraticCurveTo(22, 6, 16, 21);
      ctx.quadraticCurveTo(2, 27, -14, 19);
      ctx.quadraticCurveTo(-21, 9, -17, -4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = leatherHi;
      ctx.beginPath();
      ctx.moveTo(-20, -7);
      ctx.quadraticCurveTo(-12, -13, -6, -6);
      ctx.quadraticCurveTo(3, -1, 13, -10);
      ctx.quadraticCurveTo(18, -13, 20, -6);
      ctx.quadraticCurveTo(4, 3, -18, -2);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = hexAlpha(leatherHi, 0.5);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(8, 1);
      ctx.quadraticCurveTo(14, 9, 10, 18);
      ctx.stroke();
    }

    // 4. Stirrup Leather / Fender & Metallic Stirrup Iron
    const stirrupSway = Math.sin(time * (2.5 + pose.gaitValue * 6.5)) * (0.08 + pose.gaitValue * 0.25) - pose.gaitValue * 0.18;
    ctx.save();
    ctx.translate(4, 4);
    ctx.rotate(stirrupSway);
    ctx.strokeStyle = leatherSh;
    ctx.lineWidth = isWestern ? 4.4 : 2.4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 23);
    ctx.stroke();

    ctx.strokeStyle = met.mid;
    ctx.lineWidth = isWestern ? 2.6 : 2.2;
    ctx.beginPath();
    ctx.moveTo(-4.8, 30);
    ctx.lineTo(4.8, 30);
    ctx.quadraticCurveTo(5.6, 23, 0, 22);
    ctx.quadraticCurveTo(-5.6, 23, -4.8, 30);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  /**
   * Realistic 3D-Projected Customizable Bridle (Classic Bridle + Reins OR Cozy Pasture Halter!).
   */
  function drawBridle(ctx, pose, proj, config, time) {
    const br = getGearStyle(config).bridle;
    const leather = br.leatherColor;
    const leatherHi = shiftHex(leather, 14, -2, 0);
    const leatherSh = shiftHex(leather, -14, 3, 0);
    const reinsCol = br.reinsColor;
    const met = metalHex(br.metal);
    const isHalter = br.style === 'halter';

    const pCrownNear = proj(-1.2, -5.8, 5.4);
    const pCrownFar = proj(-1.2, -5.8, -5.4);
    const pBrowMid = proj(4.8, -6.5, 0);
    const pBrowNear = proj(4.5, -5.0, 6.4);
    const pBrowFar = proj(4.5, -5.0, -6.4);
    const pNoseTop = proj(25.2, -4.5, 0);
    const pNoseNear = proj(25.5, 0.5, 5.0);
    const pNoseFar = proj(25.5, 0.5, -5.0);
    const pNoseBot = proj(24.8, 6.6, 1.0);
    const pBitNear = proj(30.0, 4.4, 4.8);
    const pThroatLatch = proj(1.0, 9.2, 6.2);

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (!isHalter) {
      const reinTargetX = pose.withers.x + 6;
      const reinTargetY = pose.withers.y + 4;
      const sag = 18 - pose.gaitValue * 6 + Math.sin(time * (2.5 + pose.gaitValue * 5.5)) * 2.2;
      const reinCtrlX = lerp(pBitNear.x, reinTargetX, 0.48) + 2;
      const reinCtrlY = lerp(pBitNear.y, reinTargetY, 0.55) + sag;

      ctx.strokeStyle = shiftHex(reinsCol, -12, 3, 0);
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(pBitNear.x, pBitNear.y);
      ctx.quadraticCurveTo(reinCtrlX, reinCtrlY, reinTargetX, reinTargetY);
      ctx.stroke();

      ctx.strokeStyle = reinsCol;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(pBitNear.x, pBitNear.y);
      ctx.quadraticCurveTo(reinCtrlX, reinCtrlY - 0.5, reinTargetX, reinTargetY);
      ctx.stroke();
    }

    ctx.strokeStyle = leatherSh;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(pCrownFar.x, pCrownFar.y);
    ctx.lineTo(pNoseFar.x, pNoseFar.y);
    ctx.stroke();

    if (!isHalter) {
      ctx.strokeStyle = leather;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(pBrowFar.x, pBrowFar.y);
      ctx.quadraticCurveTo(pBrowMid.x, pBrowMid.y, pBrowNear.x, pBrowNear.y);
      ctx.stroke();

      ctx.fillStyle = br.jewelColor;
      ctx.strokeStyle = met.mid;
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.arc(pBrowMid.x, pBrowMid.y, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.strokeStyle = leather;
    ctx.lineWidth = isHalter ? 3.0 : 2.6;
    ctx.beginPath();
    ctx.moveTo(pNoseFar.x, pNoseFar.y);
    ctx.quadraticCurveTo(pNoseTop.x, pNoseTop.y, pNoseNear.x, pNoseNear.y);
    ctx.lineTo(pNoseBot.x, pNoseBot.y);
    ctx.stroke();

    if (isHalter) {
      ctx.strokeStyle = leather;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(pCrownNear.x, pCrownNear.y);
      ctx.lineTo(pNoseNear.x, pNoseNear.y);
      ctx.moveTo(pCrownNear.x, pCrownNear.y);
      ctx.lineTo(pThroatLatch.x, pThroatLatch.y);
      ctx.lineTo(pNoseBot.x, pNoseBot.y);
      ctx.stroke();

      ctx.strokeStyle = met.mid;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(pNoseNear.x, pNoseNear.y, 2.6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(pNoseBot.x, pNoseBot.y + 1.8, 2.8, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = br.jewelColor;
      ctx.beginPath();
      ctx.arc(pNoseTop.x, pNoseTop.y, 2.1, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = leather;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(pCrownNear.x, pCrownNear.y);
      ctx.lineTo(pBrowNear.x, pBrowNear.y);
      ctx.lineTo(pBitNear.x, pBitNear.y);
      ctx.moveTo(pCrownNear.x, pCrownNear.y);
      ctx.lineTo(pThroatLatch.x, pThroatLatch.y);
      ctx.stroke();

      ctx.strokeStyle = hexAlpha(leatherHi, 0.55);
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.moveTo(pBrowNear.x, pBrowNear.y);
      ctx.lineTo(pBitNear.x, pBitNear.y);
      ctx.stroke();

      ctx.strokeStyle = met.mid;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(pBitNear.x, pBitNear.y, 3.1, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = met.mid;
      ctx.fillRect(pBrowNear.x - 1.5, lerp(pBrowNear.y, pBitNear.y, 0.42) - 1.5, 3.0, 3.0);
    }

    ctx.restore();
  }

  /**
   * Graceful fluttering Pegasus wings (far wing behind torso, near wing over withers!).
   */
  function drawPegasusWing(ctx, pose, palette, time, isFar) {
    const g = pose.gaitValue;
    const flapSpeed = 2.2 + g * 7.5 + (pose.socialPlayAmount || 0) * 5.0;
    const flapAmp = 0.14 + g * 0.48;
    const flap = Math.sin(time * flapSpeed + (isFar ? 0.25 : 0)) * flapAmp;
    const lift = g * 0.35 + (isFar ? 0.14 : 0);

    const anchorX = pose.withers.x - 8 + (isFar ? 5 : 0);
    const anchorY = pose.withers.y + 11 + (isFar ? -5 : 0);

    ctx.save();
    ctx.translate(anchorX, anchorY);
    ctx.rotate(-0.34 - lift + flap);

    const wingFill = isFar ? '#dfe6f2' : '#fcfdff';
    const wingEdge = isFar ? '#b5c2d9' : '#d5e0f0';

    // Layered primary feather silhouette
    ctx.fillStyle = wingFill;
    ctx.strokeStyle = hexAlpha(wingEdge, 0.85);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-18, -32, -52, -40, -76, -16);
    // Scalloped primary feather tips
    ctx.quadraticCurveTo(-68, -6, -64, -7);
    ctx.quadraticCurveTo(-59, 4, -52, 0);
    ctx.quadraticCurveTo(-45, 10, -37, 5);
    ctx.quadraticCurveTo(-28, 12, -20, 7);
    ctx.quadraticCurveTo(-10, 12, 0, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Soft inner covert feather highlights
    ctx.strokeStyle = hexAlpha(isFar ? '#c4d0e4' : '#e6eef9', 0.9);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-6, -4);
    ctx.quadraticCurveTo(-32, -20, -58, -11);
    ctx.moveTo(-8, 1);
    ctx.quadraticCurveTo(-28, -10, -48, -3);
    ctx.stroke();

    ctx.restore();
  }

  function drawTail(ctx, pose, palette, time, seed, isRainbow, hasRibbons, ribbonCfg) {
    const dock = pose.dock;
    const g = pose.gaitValue;
    const lift = pose.tailLift;
    const swish = pose.tailSwish;

    const len = 58 + g * 14;
    const wave1 = Math.sin(time * (2.5 + g * 5.0) + seed) * (4.5 + g * 7.5);
    const wave2 = Math.cos(time * (3.0 + g * 5.8) + seed) * (6.5 + g * 10);

    const sx = dock.x + 2;
    const sy = dock.y + 1;

    const archX = sx - 13 - g * 15;
    const archY = sy - 5 - lift * 13 + wave1 * 0.25;

    const midX = sx - 19 - g * 34 + wave1 * 0.45 + swish * 14;
    const midY = sy + len * 0.5 * (1 - lift * 0.48) + wave1 * 0.4;

    const tipX = sx - 14 - g * 54 + wave2 * 0.65 + swish * 26;
    const tipY = sy + len * (1 - lift * 0.56) + wave2 * 0.3;

    ctx.save();
    let tailFill;
    if (isRainbow) {
      tailFill = makeRainbowGradient(ctx, sx, sy, tipX, tipY, time);
    } else {
      const tailGrad = ctx.createLinearGradient(sx, sy, tipX, tipY);
      tailGrad.addColorStop(0, palette.tailShadow);
      tailGrad.addColorStop(0.45, palette.tail);
      tailGrad.addColorStop(1, palette.tailShadow);
      tailFill = tailGrad;
    }

    ctx.fillStyle = tailFill;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 3.2);
    ctx.bezierCurveTo(archX - 4, archY - 6, midX - 8, midY - 6, tipX, tipY);
    ctx.bezierCurveTo(midX + 6, midY + 4, archX + 4, archY + 5, sx, sy + 4.0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = isRainbow ? tailFill : hexAlpha(palette.tail, 0.85);
    ctx.beginPath();
    ctx.moveTo(midX - 3, midY);
    ctx.quadraticCurveTo(lerp(midX, tipX, 0.6) - 4, lerp(midY, tipY, 0.6) + 3, tipX - 5 - g * 6, tipY + 6 * (1 - g * 0.5));
    ctx.quadraticCurveTo(lerp(midX, tipX, 0.55) + 4, lerp(midY, tipY, 0.55) + 4, midX + 3, midY + 2);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = isRainbow ? 'rgba(255,255,255,0.52)' : hexAlpha(palette.tailHighlight, 0.55);
    ctx.lineWidth = 2.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx - 2, sy - 1);
    ctx.bezierCurveTo(archX - 1, archY - 2, midX - 2, midY - 2, lerp(midX, tipX, 0.78), lerp(midY, tipY, 0.78));
    ctx.stroke();

    const showTailRibbon = hasRibbons && ribbonCfg && (ribbonCfg.placement === 'both' || ribbonCfg.placement === 'tail');
    if (showTailRibbon) {
      if (ribbonCfg.style === 'braids') {
        ctx.strokeStyle = ribbonCfg.color;
        ctx.lineWidth = 2.3;
        for (let k = 0; k < 3; k++) {
          const rx = lerp(sx - 4, archX, k * 0.42);
          const ry = lerp(sy + 1, archY + 6, k * 0.42);
          ctx.beginPath();
          ctx.moveTo(rx - 3.5, ry - 2);
          ctx.lineTo(rx + 3.5, ry + 2.5);
          ctx.stroke();
        }
        drawSatinBow(ctx, archX, archY + 6, 0.78, ribbonCfg.color, time, ribbonCfg.trimColor);
      } else {
        drawSatinBow(ctx, sx - 4, sy + 1, 0.92, ribbonCfg.color, time, ribbonCfg.trimColor);
      }
    }

    ctx.restore();
  }

  function drawSatinBow(ctx, x, y, scale, color, time, trimColor) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    const flutter = Math.sin(time * 4.2) * 2.5;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 1);
    ctx.quadraticCurveTo(-5, 7, -8 + flutter * 0.4, 13);
    ctx.moveTo(0, 1);
    ctx.quadraticCurveTo(4, 7, 5 + flutter * 0.5, 13);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(-4.5, -1, 4.5, 2.8, -0.35, 0, Math.PI * 2);
    ctx.ellipse(4.5, -1, 4.5, 2.8, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = trimColor || shiftHex(color, 18, 0, 0);
    ctx.beginPath();
    ctx.arc(0, -0.5, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function evalQuadBezier(p0, p1, p2, t) {
    const it = 1 - t;
    return {
      x: it * it * p0.x + 2 * it * t * p1.x + t * t * p2.x,
      y: it * it * p0.y + 2 * it * t * p1.y + t * t * p2.y,
    };
  }

  function evalQuadTangent(p0, p1, p2, t) {
    const dx = 2 * (1 - t) * (p1.x - p0.x) + 2 * t * (p2.x - p1.x);
    const dy = 2 * (1 - t) * (p1.y - p0.y) + 2 * t * (p2.y - p1.y);
    const len = Math.hypot(dx, dy) || 1;
    return { x: dx / len, y: dy / len };
  }

  function drawSilkyMane(ctx, withers, ctrl, poll, palette, time, seed, g, isBack, isRainbow) {
    const samples = 14;
    const rootPts = [];
    const tipPts = [];
    const neckDownFactor = clamp((poll.y - withers.y) / 65, 0, 1);

    for (let i = 0; i <= samples; i++) {
      const t = 0.04 + (i / samples) * 0.9;
      const p = evalQuadBezier(withers, ctrl, poll, t);
      const tang = evalQuadTangent(withers, ctrl, poll, t);
      let nx = tang.y;
      let ny = -tang.x;
      if (ny > 0.25) {
        nx = -nx;
        ny = -ny;
      }

      const fullness = Math.sin(((i / samples) * 0.88 + 0.08) * Math.PI);
      const len = (8.5 + fullness * 12.5) * (isBack ? 0.62 : 1.0);
      const wave = Math.sin(time * (2.8 + g * 5.2) - i * 0.55 + seed) * (1.6 + g * 4.0);

      let drapeX, drapeY;
      if (isBack) {
        drapeX = nx * len * 0.72 - g * 9;
        drapeY = ny * len * 0.68 - 1.5;
      } else {
        const alertX = lerp(-6.5, -18, g) - tang.x * len * 0.22 + nx * 2.5;
        const alertY = lerp(8.5, -2.5, g) + (1 - g) * fullness * 4.5;
        const grazeX = nx * (len * 0.35) - 2.5;
        const grazeY = ny * (len * 0.25) + len * 0.78;
        drapeX = lerp(alertX, grazeX, neckDownFactor);
        drapeY = lerp(alertY, grazeY, neckDownFactor);
      }

      const scallop = Math.sin(i * 2.1 + seed) * 2.1;

      rootPts.push({
        x: p.x + (isBack ? nx * 1.8 : -0.8),
        y: p.y + (isBack ? ny * 1.8 : 0.6),
      });
      tipPts.push({
        x: p.x + drapeX + scallop * 0.35 + wave * 0.35,
        y: p.y + drapeY + scallop * 0.5 + wave * 0.42,
      });
    }

    ctx.save();
    if (isRainbow) {
      ctx.fillStyle = makeRainbowGradient(ctx, withers.x, withers.y, poll.x, poll.y, time);
      if (isBack) ctx.globalAlpha = 0.75;
    } else {
      ctx.fillStyle = isBack ? palette.maneShadow : palette.mane;
    }
    ctx.beginPath();
    ctx.moveTo(rootPts[0].x, rootPts[0].y);
    for (let i = 1; i <= samples; i++) ctx.lineTo(rootPts[i].x, rootPts[i].y);
    for (let i = samples; i >= 0; i--) {
      const curr = tipPts[i];
      if (i === samples) ctx.lineTo(curr.x, curr.y);
      else {
        const prev = tipPts[i + 1];
        ctx.quadraticCurveTo(prev.x, prev.y, (prev.x + curr.x) * 0.5, (prev.y + curr.y) * 0.5);
      }
    }
    ctx.closePath();
    ctx.fill();

    if (!isBack) {
      ctx.strokeStyle = isRainbow ? 'rgba(255,255,255,0.52)' : hexAlpha(palette.maneHighlight, 0.45);
      ctx.lineWidth = 1.9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 1; i < samples; i++) {
        const mx = lerp(rootPts[i].x, tipPts[i].x, 0.42);
        const my = lerp(rootPts[i].y, tipPts[i].y, 0.42);
        if (i === 1) ctx.moveTo(mx, my);
        else ctx.lineTo(mx, my);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawNeckAndMane(ctx, pose, palette, time, seed, isRainbow, hasRibbons, ribbonCfg) {
    const { withers, chest, poll, neckCrestCtrl, neckThroatCtrl, throatBase } = pose;
    const g = pose.gaitValue;

    ctx.save();
    drawSilkyMane(ctx, withers, neckCrestCtrl, poll, palette, time, seed + 5, g, true, isRainbow);

    const cpH = Math.cos(pose.headPitch);
    const spH = Math.sin(pose.headPitch);
    const throatLatchX = poll.x + 4 * cpH - 10.5 * spH;
    const throatLatchY = poll.y + 4 * spH + 10.5 * cpH;

    const neckGrad = makeTorsoGradient(ctx, pose, palette, false);
    ctx.fillStyle = neckGrad;
    ctx.beginPath();
    ctx.moveTo(withers.x - 8, withers.y + 3);
    ctx.quadraticCurveTo(neckCrestCtrl.x, neckCrestCtrl.y, poll.x - 1, poll.y - 3);
    ctx.lineTo(poll.x + 6 * cpH - 2 * spH, poll.y + 6 * spH + 2 * cpH);
    ctx.lineTo(throatLatchX, throatLatchY);
    ctx.quadraticCurveTo(neckThroatCtrl.x, neckThroatCtrl.y, throatBase.x + 2, throatBase.y + 12);
    ctx.quadraticCurveTo(chest.x - 10, chest.y + 16, withers.x - 8, withers.y + 3);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = hexAlpha(palette.highlight, 0.34);
    ctx.lineWidth = 3.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(withers.x + 2, withers.y + 2);
    ctx.quadraticCurveTo(neckCrestCtrl.x + 3, neckCrestCtrl.y + 5, poll.x - 4, poll.y + 3);
    ctx.stroke();

    drawSilkyMane(ctx, withers, neckCrestCtrl, poll, palette, time, seed, g, false, isRainbow);

    const showManeRibbon = hasRibbons && ribbonCfg && (ribbonCfg.placement === 'both' || ribbonCfg.placement === 'mane');
    if (showManeRibbon) {
      if (ribbonCfg.style === 'braids') {
        const stops = [0.22, 0.42, 0.62, 0.8];
        for (let i = 0; i < stops.length; i++) {
          const pt = evalQuadBezier(withers, neckCrestCtrl, poll, stops[i]);
          ctx.fillStyle = ribbonCfg.color;
          ctx.beginPath();
          ctx.arc(pt.x - 3, pt.y + 1, 3.0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = ribbonCfg.trimColor;
          ctx.beginPath();
          ctx.arc(pt.x - 3, pt.y + 1, 1.3, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        const midCrest = evalQuadBezier(withers, neckCrestCtrl, poll, 0.62);
        drawSatinBow(ctx, midCrest.x - 5, midCrest.y + 3, 0.74, ribbonCfg.color, time + 1.2, ribbonCfg.trimColor);
      }
    }

    ctx.restore();
  }

  /**
   * Customizable "The Long Drive" giant bulging glossy eyeballs!
   * Supports Size (Normal/Huge/MEGA), Style (Classic / Bloodshot / Hearts / Googly), & Custom Pupil Color!
   */
  function drawLongDriveEyeball(ctx, x, y, baseRadius, lookDirX, lookDirY, bigCfg, time, eyeIndex) {
    const cfg = bigCfg || { size: 1.05, style: 'classic', pupilColor: '#111011' };
    const radius = baseRadius * (cfg.size || 1.05);
    const style = cfg.style || 'classic';
    const pupilHex = cfg.pupilColor || '#111011';

    ctx.save();
    ctx.translate(x, y);

    // Slight dark socket contact rim
    ctx.fillStyle = 'rgba(30, 14, 12, 0.38)';
    ctx.beginPath();
    ctx.arc(0, 0.8, radius + 1.3, 0, Math.PI * 2);
    ctx.fill();

    // Fleshy pinkish-white outer eyeball curvature (The Long Drive signature look!)
    const scleraGrad = ctx.createRadialGradient(
      -radius * 0.12,
      -radius * 0.14,
      radius * 0.25,
      0,
      0,
      radius
    );
    scleraGrad.addColorStop(0.0, '#fffaf6');
    scleraGrad.addColorStop(0.58, style === 'bloodshot' ? '#fce8e8' : '#f5e2de');
    scleraGrad.addColorStop(0.84, style === 'bloodshot' ? '#e39696' : '#d9a9a7');
    scleraGrad.addColorStop(1.0, style === 'bloodshot' ? '#b05656' : '#a67676');

    ctx.fillStyle = scleraGrad;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();

    // Comic bloodshot veins radiating inward from the outer edge!
    if (style === 'bloodshot') {
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, radius - 0.5, 0, Math.PI * 2);
      ctx.clip();
      ctx.strokeStyle = 'rgba(205, 42, 48, 0.72)';
      ctx.lineWidth = Math.max(0.8, radius * 0.085);
      for (let v = 0; v < 7; v++) {
        const ang = v * 0.92 + (eyeIndex || 0) * 0.5;
        const rOut = radius * 1.02;
        const rMid = radius * 0.72;
        const rIn = radius * 0.5;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * rOut, Math.sin(ang) * rOut);
        ctx.quadraticCurveTo(
          Math.cos(ang + 0.18) * rMid,
          Math.sin(ang + 0.18) * rMid,
          Math.cos(ang - 0.08) * rIn,
          Math.sin(ang - 0.08) * rIn
        );
        ctx.stroke();
      }
      ctx.restore();
    }

    // Pupil position (Googly style wobbles independently for maximum comedy!)
    const maxShift = radius * 0.28;
    let px = clamp(lookDirX || 0, -1, 1) * maxShift;
    let py = clamp(lookDirY || 0, -1, 1) * maxShift;
    if (style === 'googly') {
      const wobblePhase = (time || 0) * 7.5 + (eyeIndex || 0) * 2.4;
      px = Math.sin(wobblePhase) * maxShift * 1.15 + (eyeIndex === 0 ? -1.4 : 1.4);
      py = Math.cos(wobblePhase * 1.3) * maxShift * 1.15;
    }

    const pupilR = radius * 0.56;

    if (style === 'hearts') {
      // Giant lovestruck heart-shaped pupils!
      const heartCol = pupilHex === '#111011' ? '#ff4f86' : pupilHex;
      const hs = pupilR * 1.28;
      ctx.save();
      ctx.translate(px, py + hs * 0.08);
      ctx.fillStyle = heartCol;
      ctx.beginPath();
      ctx.moveTo(0, hs * 0.52);
      ctx.bezierCurveTo(-hs * 0.98, -hs * 0.1, -hs * 0.62, -hs * 0.92, 0, -hs * 0.32);
      ctx.bezierCurveTo(hs * 0.62, -hs * 0.92, hs * 0.98, -hs * 0.1, 0, hs * 0.52);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
      ctx.beginPath();
      ctx.arc(hs * 0.26, -hs * 0.36, radius * 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.restore();
      return;
    }

    // Standard / Custom-colored glossy iris & black pupil
    const isClassicDark = pupilHex.toLowerCase() === '#111011';
    if (isClassicDark) {
      const pupilGrad = ctx.createRadialGradient(px - pupilR * 0.15, py - pupilR * 0.25, pupilR * 0.1, px, py, pupilR);
      pupilGrad.addColorStop(0.0, '#2a3330');
      pupilGrad.addColorStop(0.45, '#111011');
      pupilGrad.addColorStop(0.88, '#080708');
      pupilGrad.addColorStop(1.0, '#2c1f1e');
      ctx.fillStyle = pupilGrad;
      ctx.beginPath();
      ctx.arc(px, py, pupilR, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Vivid custom iris ring + deep dark center pupil!
      const irisGrad = ctx.createRadialGradient(px, py, pupilR * 0.2, px, py, pupilR);
      irisGrad.addColorStop(0, shiftHex(pupilHex, 16, 4, 0));
      irisGrad.addColorStop(0.75, pupilHex);
      irisGrad.addColorStop(1, shiftHex(pupilHex, -22, 6, 0));
      ctx.fillStyle = irisGrad;
      ctx.beginPath();
      ctx.arc(px, py, pupilR, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#0a0808';
      ctx.beginPath();
      ctx.arc(px, py, pupilR * 0.58, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle desert-sky horizon reflection inside the giant glossy pupil
    ctx.fillStyle = 'rgba(186, 212, 224, 0.24)';
    ctx.beginPath();
    ctx.ellipse(px, py - pupilR * 0.22, pupilR * 0.68, pupilR * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();

    // Crisp bright pinpoint glossy catchlight
    ctx.fillStyle = 'rgba(255, 255, 252, 0.95)';
    ctx.beginPath();
    ctx.arc(px + pupilR * 0.28, py - pupilR * 0.34, radius * 0.16, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawFlowerCrown(ctx, cx, cy, scale, angle, crownCfg) {
    const cfg = crownCfg || { primaryColor: '#ffb7cc', secondaryColor: '#d6c2ff', leafColor: '#4e8a48', style: 'daisies' };
    const primary = cfg.primaryColor || '#ffb7cc';
    const secondary = cfg.secondaryColor || '#d6c2ff';
    const leaf = cfg.leafColor || '#4e8a48';
    const style = cfg.style || 'daisies';

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle || 0);
    ctx.scale(scale, scale);

    if (style === 'tiara') {
      ctx.strokeStyle = '#f2cc6c';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(-11, 2);
      ctx.quadraticCurveTo(0, -4, 11, 1);
      ctx.stroke();
      ctx.fillStyle = '#ffe599';
      ctx.strokeStyle = '#b88b2e';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(-9, 1);
      ctx.lineTo(-5, -5.5);
      ctx.lineTo(-2, -1);
      ctx.lineTo(0, -9.5);
      ctx.lineTo(2.5, -1);
      ctx.lineTo(6, -5.2);
      ctx.lineTo(9.5, 0.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.arc(0, -4.5, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = secondary;
      ctx.beginPath();
      ctx.arc(-5, -2.5, 1.5, 0, Math.PI * 2);
      ctx.arc(5.5, -2.5, 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    ctx.strokeStyle = leaf;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-11, 2);
    ctx.quadraticCurveTo(0, -4, 11, 1);
    ctx.stroke();

    if (style === 'roses') {
      const roses = [
        { x: -7.5, y: 0.4, c: secondary, r: 3.4 },
        { x: -1.8, y: -2.6, c: primary, r: 4.1 },
        { x: 4.2, y: -1.8, c: primary, r: 3.6 },
        { x: 9.0, y: 0.4, c: secondary, r: 3.1 },
      ];
      for (let i = 0; i < roses.length; i++) {
        const b = roses[i];
        ctx.fillStyle = shiftHex(b.c, -14, 8, 0);
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = b.c;
        ctx.beginPath();
        ctx.arc(b.x - 0.5, b.y - 0.5, b.r * 0.72, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = shiftHex(b.c, 18, -6, 0);
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r * 0.42, 0.2, Math.PI * 1.5);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    const blooms = [
      { x: -8, y: 0.5, c: '#fff8ec', center: '#f5c249', r: 3.1 },
      { x: -2.5, y: -2.5, c: primary, center: '#fff0a6', r: 3.5 },
      { x: 3.8, y: -2.0, c: secondary, center: '#ffe388', r: 3.2 },
      { x: 9.0, y: 0.2, c: '#fff8ec', center: '#f5c249', r: 2.9 },
    ];
    for (let i = 0; i < blooms.length; i++) {
      const b = blooms[i];
      ctx.fillStyle = b.c;
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(b.x + Math.cos(a) * b.r * 0.7, b.y + Math.sin(a) * b.r * 0.7, b.r * 0.52, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = b.center;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r * 0.42, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawUnicornHorn(ctx, proj, time) {
    const baseL = proj(2.0, -6.4, -2.2);
    const baseR = proj(7.2, -6.2, 2.2);
    const tip = proj(13.5, -31.5, 0);

    ctx.save();
    const grad = ctx.createLinearGradient(baseL.x, baseL.y, tip.x, tip.y);
    grad.addColorStop(0, '#ecd09b');
    grad.addColorStop(0.5, '#fff6dc');
    grad.addColorStop(1, '#ffe078');

    ctx.fillStyle = grad;
    ctx.strokeStyle = 'rgba(182, 138, 68, 0.62)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(baseL.x, baseL.y);
    ctx.lineTo(tip.x, tip.y);
    ctx.lineTo(baseR.x, baseR.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Delicate spiral pearl ridges
    ctx.strokeStyle = 'rgba(205, 166, 98, 0.65)';
    ctx.lineWidth = 1.1;
    for (let i = 1; i <= 4; i++) {
      const t = i / 5.2;
      const lx = lerp(baseL.x, tip.x, t);
      const ly = lerp(baseL.y, tip.y, t);
      const rx = lerp(baseR.x, tip.x, t + 0.08);
      const ry = lerp(baseR.y, tip.y, t + 0.08);
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(rx, ry);
      ctx.stroke();
    }

    // Tiny tip starlight twinkle
    const tw = 0.5 + 0.5 * Math.sin(time * 6.5);
    const s = 2.6 + tw * 2.2;
    ctx.fillStyle = 'rgba(255, 252, 224, 0.92)';
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y - s);
    ctx.quadraticCurveTo(tip.x, tip.y, tip.x + s, tip.y);
    ctx.quadraticCurveTo(tip.x, tip.y, tip.x, tip.y + s);
    ctx.quadraticCurveTo(tip.x, tip.y, tip.x - s, tip.y);
    ctx.quadraticCurveTo(tip.x, tip.y, tip.x, tip.y - s);
    ctx.fill();
    ctx.restore();
  }

  function drawExpressiveHead(ctx, horse, pose, palette, config, time, secret) {
    const {
      poll,
      headPitch,
      headYaw,
      blink,
      happySquint,
      chewOpen,
      earNear,
      earFar,
      nostrilFlare,
      gaitValue,
    } = pose;

    const cp = Math.cos(headPitch);
    const sp = Math.sin(headPitch);
    const cy = Math.cos(headYaw);
    const sy = Math.sin(headYaw);

    function proj(f, d, s) {
      const x0 = f * cp - d * sp;
      const y0 = f * sp + d * cp;
      const z0 = s;
      const rx = x0 * cy - z0 * sy;
      const ry = y0;
      const rz = x0 * sy + z0 * cy;
      return { x: poll.x + rx, y: poll.y + ry, z: rz };
    }

    ctx.save();

    // 1. Far Ear
    drawEquineEar(ctx, proj, -1, earFar, palette, true);

    // 2. Sculpted Head Silhouette
    const pPollTop = proj(-4, -6.0, 0);
    const pForeheadFar = proj(6.5, -7.2, -6.8);
    const pForeheadNear = proj(6.5, -7.2, 6.8);
    const pBridgeFar = proj(20.5, -5.2, -4.8);
    const pBridgeNear = proj(20.5, -5.2, 4.8);
    const pNoseFar = proj(35.0, -3.8, -4.6);
    const pNoseCenter = proj(37.5, -2.5, 0);
    const pNoseNear = proj(35.0, -3.8, 4.6);

    const pUpperLip = proj(38.0, 2.4, 0);
    const pMuzzleRound = proj(36.6, 5.6 + chewOpen * 0.3, 0);
    const pChin = proj(31.8, 8.6 + chewOpen * 0.7, 0);
    const pJawMid = proj(19.5, 10.2 + chewOpen * 0.35, 4.6);
    const pCheekNear = proj(7.0, 13.8, 7.6);
    const pCheekFar = proj(7.0, 11.6, -6.6);
    const pThroat = proj(-3.5, 8.8, 3.6);

    const browOuter = pForeheadFar.x > pForeheadNear.x ? pForeheadFar : pForeheadNear;
    const bridgeOuter = pBridgeFar.x > pBridgeNear.x ? pBridgeFar : pBridgeNear;
    const noseOuter = pNoseFar.x > pNoseCenter.x ? pNoseFar : pNoseCenter;

    const traceHeadSilhouette = () => {
      ctx.beginPath();
      ctx.moveTo(pPollTop.x, pPollTop.y);
      ctx.quadraticCurveTo(browOuter.x + 1.8, browOuter.y - 1.0, bridgeOuter.x + 0.8, bridgeOuter.y);
      ctx.quadraticCurveTo(noseOuter.x + 1.4, noseOuter.y + 1.0, pUpperLip.x + 1.0, pUpperLip.y);
      ctx.quadraticCurveTo(pMuzzleRound.x + 1.8, pMuzzleRound.y + 1.2, pChin.x, pChin.y);
      ctx.quadraticCurveTo(pJawMid.x, pJawMid.y + 1.2, pCheekNear.x, pCheekNear.y);
      ctx.quadraticCurveTo(pThroat.x - 4.5, pThroat.y + 4.5, pPollTop.x - 3.5, pPollTop.y + 5.5);
      ctx.closePath();
    };

    const headGrad = ctx.createLinearGradient(
      pForeheadNear.x - 6,
      pForeheadNear.y - 6,
      pCheekNear.x + 4,
      pChin.y + 4
    );
    headGrad.addColorStop(0, palette.highlight);
    headGrad.addColorStop(0.55, palette.coat);
    headGrad.addColorStop(1, palette.shadow);

    if (sy > 0.34) {
      ctx.fillStyle = palette.shadow;
      ctx.beginPath();
      ctx.moveTo(pForeheadFar.x, pForeheadFar.y);
      ctx.quadraticCurveTo(pCheekFar.x + 3.2, pCheekFar.y - 0.5, pNoseFar.x + 1.0, pNoseFar.y + 2.8);
      ctx.lineTo(pBridgeFar.x, pBridgeFar.y);
      ctx.closePath();
      ctx.fill();
    }

    traceHeadSilhouette();
    ctx.fillStyle = headGrad;
    ctx.fill();

    // 3. Clipped Facial Details
    ctx.save();
    traceHeadSilhouette();
    ctx.clip();

    ctx.fillStyle = hexAlpha(palette.highlight, 0.22);
    ctx.beginPath();
    ctx.moveTo(pForeheadFar.x, pForeheadFar.y);
    ctx.lineTo(pForeheadNear.x, pForeheadNear.y);
    ctx.lineTo(pNoseNear.x, pNoseNear.y);
    ctx.lineTo(pNoseFar.x, pNoseFar.y);
    ctx.closePath();
    ctx.fill();

    const pMuzzleCenter = proj(34.5, 1.8, 0);
    const muzzleGrad = ctx.createRadialGradient(
      pMuzzleCenter.x,
      pMuzzleCenter.y - 0.5,
      2,
      pMuzzleCenter.x,
      pMuzzleCenter.y + 1,
      12.5
    );
    muzzleGrad.addColorStop(0, hexAlpha(palette.muzzle, 0.85));
    muzzleGrad.addColorStop(0.62, hexAlpha(palette.muzzle, 0.42));
    muzzleGrad.addColorStop(1, hexAlpha(palette.muzzle, 0));
    ctx.fillStyle = muzzleGrad;
    ctx.beginPath();
    ctx.ellipse(pMuzzleCenter.x, pMuzzleCenter.y + 1, 11.5, 9.0, headPitch * 0.4, 0, Math.PI * 2);
    ctx.fill();

    drawFaceMarking(ctx, proj, config.faceMarking, palette.marking, sy);
    ctx.restore();

    // Sculpted jowl line
    ctx.strokeStyle = hexAlpha(palette.deepShadow, 0.25);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(pCheekNear.x - 4, pCheekNear.y - 5);
    ctx.quadraticCurveTo(pCheekNear.x + 1, pCheekNear.y + 1, pJawMid.x, pJawMid.y);
    ctx.stroke();

    // Rosy blushing cheek during kissing or intense happy petting!
    if (horse.isKissing || horse.petAmount > 0.4) {
      const pBlush = proj(18, 3.2, 6.2);
      ctx.fillStyle = horse.isKissing ? 'rgba(255, 115, 148, 0.46)' : 'rgba(255, 130, 156, 0.24)';
      ctx.beginPath();
      ctx.ellipse(pBlush.x, pBlush.y, 4.6, 2.8, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Gentle mouth line
    const pMouthCorner = proj(29.2, 5.0, 4.2);
    const pMouthFront = proj(36.8, 5.2 + chewOpen * 0.45, 0.5);
    ctx.strokeStyle = hexAlpha(palette.nostril, 0.56);
    ctx.lineWidth = chewOpen > 0.6 ? 1.7 : 1.15;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pMouthCorner.x, pMouthCorner.y);
    ctx.quadraticCurveTo(
      lerp(pMouthCorner.x, pMouthFront.x, 0.5),
      lerp(pMouthCorner.y, pMouthFront.y, 0.5) + (happySquint > 0.3 ? 1.3 : 0.35),
      pMouthFront.x,
      pMouthFront.y
    );
    ctx.stroke();

    // 4. Nostrils
    const flare = 1 + nostrilFlare * 0.3;
    const pNostrilNear = proj(33.2, -0.1, 4.4);
    const pNostrilFar = proj(33.2, -0.1, -4.4);

    ctx.fillStyle = palette.nostril;
    ctx.beginPath();
    ctx.ellipse(pNostrilNear.x, pNostrilNear.y, 1.95 * flare, 1.2 * flare, headPitch - 0.45, 0, Math.PI * 2);
    ctx.fill();

    if (sy > 0.36) {
      const farVis = clamp((sy - 0.36) / 0.32, 0, 1);
      ctx.fillStyle = hexAlpha(palette.nostril, 0.8 * farVis);
      ctx.beginPath();
      ctx.ellipse(pNostrilFar.x, pNostrilFar.y, (1.0 + 0.7 * farVis) * flare, 1.1 * flare, headPitch + 0.35, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4b. Leather Bridle & Reins (drawn cleanly around the 3D head before giant meme eyes!)
    if (config.accessories && config.accessories.bridle) {
      drawBridle(ctx, pose, proj, config, time);
    }

    // 5. Eyes (Normal realistic almond eyes OR customizable THE LONG DRIVE GIANT EYEBALLS!!)
    const pEyeNear = proj(11.8, -0.6, 7.2);
    const pEyeFar = proj(11.8, -0.6, -7.2);

    if (config.longDriveEyes) {
      const ldx = horse.cursorLocalDirX || 0;
      const ldy = horse.cursorLocalDirY || 0;
      drawLongDriveEyeball(ctx, pEyeFar.x + 3.5, pEyeFar.y - 1.0, 9.0, ldx, ldy, config.bigEyesConfig, time, 0);
      drawLongDriveEyeball(ctx, pEyeNear.x - 1.5, pEyeNear.y - 0.6, 10.4, ldx, ldy, config.bigEyesConfig, time, 1);
    } else {
      if (sy > 0.48) {
        const farEyeVis = clamp((sy - 0.48) / 0.28, 0, 1);
        drawEquineEye(ctx, pEyeFar.x, pEyeFar.y, 0.72 + farEyeVis * 0.16, farEyeVis * 0.92, palette, blink, happySquint, true, headPitch);
      }
      drawEquineEye(ctx, pEyeNear.x, pEyeNear.y, 1.0, 1.0, palette, blink, happySquint, false, headPitch);
    }

    // 6. Unicorn Horn (if named Unicorn!)
    if (secret === 'unicorn') {
      drawUnicornHorn(ctx, proj, time);
    }

    // 7. Near Ear
    drawEquineEar(ctx, proj, +1, earNear, palette, false);

    // 8. Forelock (iridescent rainbow if named Rainbow!)
    drawForelock(ctx, proj, palette, time, gaitValue, sy, secret === 'rainbow');

    // 9. Cozy Flower Crown accessory!
    if (config.accessories && config.accessories.flowerCrown) {
      const pCrown = proj(-0.5, -7.5, 0.8);
      const gear = getGearStyle(config);
      drawFlowerCrown(ctx, pCrown.x, pCrown.y, 0.95, headPitch - 1.15, gear.flowerCrown);
    }

    ctx.restore();
  }

  function drawFaceMarking(ctx, proj, faceMarking, markingColor, sy) {
    if (!faceMarking || faceMarking === 'none') return;
    ctx.save();
    ctx.fillStyle = hexAlpha(markingColor, 0.94);
    const wBoost = 0.75 + sy * 0.42;

    if (faceMarking === 'star') {
      const c = proj(8.0, -6.2, 0);
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, 2.9 * wBoost, 3.6, 0.12, 0, Math.PI * 2);
      ctx.fill();
    } else if (faceMarking === 'stripe') {
      const top = proj(7.2, -6.4, 0);
      const mid = proj(19.5, -5.0, 0);
      const bot = proj(30.0, -3.5, 0);
      ctx.strokeStyle = hexAlpha(markingColor, 0.94);
      ctx.lineWidth = 2.4 * wBoost;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(top.x, top.y);
      ctx.quadraticCurveTo(mid.x, mid.y, bot.x, bot.y);
      ctx.stroke();
    } else if (faceMarking === 'blaze') {
      const p1 = proj(5.5, -6.8, -2.5);
      const p2 = proj(5.5, -6.8, 2.5);
      const p3 = proj(19.0, -5.1, 2.3);
      const p4 = proj(32.5, -2.9, 2.8);
      const p5 = proj(34.8, -1.5, 0);
      const p6 = proj(32.5, -2.9, -2.8);
      const p7 = proj(19.0, -5.1, -2.3);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.quadraticCurveTo(p3.x, p3.y, p4.x, p4.y);
      ctx.quadraticCurveTo(p5.x, p5.y, p6.x, p6.y);
      ctx.quadraticCurveTo(p7.x, p7.y, p1.x, p1.y);
      ctx.closePath();
      ctx.fill();
    } else if (faceMarking === 'snip') {
      const s = proj(33.2, -1.8, 0);
      ctx.beginPath();
      ctx.ellipse(s.x, s.y, 3.0 * wBoost, 2.3, 0.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawEquineEye(ctx, x, y, scale, alpha, palette, blink, happySquint, isFar, headPitch) {
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = alpha;

    const rx = (isFar ? 2.1 : 2.75) * scale;
    const ry = (isFar ? 1.8 : 2.05) * scale;
    const tilt = clamp((headPitch - 1.0) * 0.25, -0.2, 0.25) * (isFar ? -1 : 1);
    ctx.rotate(tilt);

    ctx.fillStyle = hexAlpha(palette.deepShadow, 0.24);
    ctx.beginPath();
    ctx.ellipse(0, -0.2, rx + 1.2, ry + 0.9, 0, 0, Math.PI * 2);
    ctx.fill();

    if (happySquint > 0.55) {
      ctx.strokeStyle = '#1b1411';
      ctx.lineWidth = 1.6 * scale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0.9, rx * 0.95, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.restore();
      return;
    }

    const openness = clamp(1 - blink - happySquint * 0.52, 0.08, 1);
    if (openness < 0.18) {
      ctx.strokeStyle = '#201714';
      ctx.lineWidth = 1.45 * scale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-rx, 0.2);
      ctx.quadraticCurveTo(0, 1.1, rx, 0.1);
      ctx.stroke();
      ctx.restore();
      return;
    }

    ctx.fillStyle = '#19120f';
    ctx.beginPath();
    ctx.moveTo(-rx, 0.1);
    ctx.quadraticCurveTo(0, -ry * 1.25 * openness, rx, 0.1);
    ctx.quadraticCurveTo(0, ry * 1.15 * openness, -rx, 0.1);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = palette.eye;
    ctx.beginPath();
    ctx.ellipse(isFar ? -0.15 : 0.2, 0.1, rx * 0.72, ry * 0.74 * openness, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0c0807';
    ctx.beginPath();
    ctx.ellipse(isFar ? -0.15 : 0.22, 0.1, rx * 0.44, ry * 0.44 * openness, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 253, 245, 0.88)';
    ctx.beginPath();
    ctx.arc(rx * 0.25, -ry * 0.28 * openness, 0.78 * scale, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = hexAlpha(palette.outline, 0.78);
    ctx.lineWidth = 1.25 * scale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-rx * 1.05, 0.05);
    ctx.quadraticCurveTo(0, -ry * 1.32 * openness, rx * 1.05, 0.05);
    ctx.stroke();

    ctx.restore();
  }

  function drawEquineEar(ctx, proj, sideSign, earAngle, palette, isFar) {
    const base = proj(-2.2, -5.6, sideSign * 5.2);
    const baseFront = proj(2.0, -5.8, sideSign * 4.5);

    const tipF = -6.2 + earAngle * 9.5;
    const tipD = -18.5 + Math.abs(earAngle) * 2.0;
    const tipS = sideSign * (6.8 + Math.max(0, earAngle) * 1.5);
    const tip = proj(tipF, tipD, tipS);

    const midBack = proj(-5.8 + earAngle * 4, -12.2, sideSign * 6.2);
    const midFront = proj(0.8 + earAngle * 5, -12.5, sideSign * 4.9);

    ctx.save();
    ctx.fillStyle = isFar ? palette.farLeg : palette.coat;
    ctx.beginPath();
    ctx.moveTo(base.x, base.y);
    ctx.quadraticCurveTo(midBack.x, midBack.y, tip.x, tip.y);
    ctx.quadraticCurveTo(midFront.x, midFront.y, baseFront.x, baseFront.y);
    ctx.closePath();
    ctx.fill();

    const innerBase = proj(0.3, -6.8, sideSign * 4.7);
    const innerTip = proj(tipF + 1.2, tipD + 4.0, sideSign * 5.8);
    const innerMid = proj(-1.6 + earAngle * 4, -11.6, sideSign * 5.2);

    ctx.fillStyle = isFar ? hexAlpha(palette.innerEar, 0.72) : palette.innerEar;
    ctx.beginPath();
    ctx.moveTo(innerBase.x, innerBase.y);
    ctx.quadraticCurveTo(innerMid.x, innerMid.y, innerTip.x, innerTip.y);
    ctx.quadraticCurveTo(midFront.x - 0.5, midFront.y + 1, innerBase.x, innerBase.y);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawForelock(ctx, proj, palette, time, gaitValue, sy, isRainbow) {
    const root = proj(-1.2, -6.8, 0.4);
    const wave = Math.sin(time * (2.8 + gaitValue * 4.8)) * (1.3 + gaitValue * 3.2);
    const tip = proj(8.5 + wave * 0.4, -7.2 + wave * 0.2, 4.2);
    const sideL = proj(3.5, -7.8, 5.2);
    const sideR = proj(4.2, -7.6, -1.2);

    ctx.save();
    ctx.fillStyle = isRainbow
      ? makeRainbowGradient(ctx, root.x, root.y, tip.x, tip.y, time)
      : palette.mane;
    ctx.beginPath();
    ctx.moveTo(root.x, root.y);
    ctx.quadraticCurveTo(sideL.x, sideL.y, tip.x, tip.y);
    ctx.quadraticCurveTo(sideR.x, sideR.y, root.x, root.y);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = isRainbow ? 'rgba(255,255,255,0.65)' : hexAlpha(palette.maneHighlight, 0.65);
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(root.x, root.y);
    ctx.quadraticCurveTo(lerp(root.x, tip.x, 0.5), lerp(root.y, tip.y, 0.5) - 1, tip.x, tip.y);
    ctx.stroke();

    if (sy > 0.45) {
      const tipFar = proj(5.2 - wave * 0.25, -7.6, -3.5);
      ctx.strokeStyle = isRainbow ? '#b5ead7' : palette.maneShadow;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(root.x, root.y);
      ctx.quadraticCurveTo(lerp(root.x, tipFar.x, 0.5), root.y - 1.5, tipFar.x, tipFar.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  // ==================== CURSED EASTER EGG MODELS ====================

  /**
   * CURSED HEDGEHOG MODEL (triggered when named "Seby" or "Dudu"!)
   * Round spiky potato-body bristling with quills, frantically scuttling cursed legs,
   * pointy twitching snout, and hilariously intense unhinged eyes!
   */
  function drawCursedHedgehog(ctx, horse, pose, time) {
    const config = horse.config;
    const g = pose.gaitValue;
    const bob = pose.bodyBob * 0.7;
    const pitch = pose.bodyPitch * 0.75 + pose.graze * 0.22;
    const cy = -44 + bob;
    const snoutDrop = pose.graze * 24 + (pose.eatReach || 0) * 18;
    const chew = pose.chewOpen || 0;

    // 4 hilarious scuttling cursed legs driven by the real gait leg targets!
    const drawTinyLeg = (leg, isFar) => {
      const ax = leg.isHind ? -22 : 20;
      const ay = cy + 16;
      const fx = clamp(leg.hoof.x * 0.72, -46, 52);
      const fy = clamp(leg.hoof.y * 0.55, -24, 0);
      const legCol = isFar ? '#9e7d69' : '#c9a68e';
      drawTaperedSegment(ctx, ax, ay, 4.4, fx, fy - 3, 2.8, legCol);
      // Cursed little paw-toes
      ctx.fillStyle = isFar ? '#8a6b59' : '#b89079';
      ctx.beginPath();
      ctx.ellipse(fx + 3, fy - 1.5, 5.2, 2.8, 0, 0, Math.PI * 2);
      ctx.fill();
    };

    drawTinyLeg(pose.legs.farHind, true);
    drawTinyLeg(pose.legs.farFront, true);

    ctx.save();
    ctx.translate(0, cy);
    ctx.rotate(pitch);

    // 1. Spiky bristling quill crown across the ENTIRE TOP BACK & rump (Canvas -y is UP!)
    const quillDark = '#4a3527';
    const quillMid = '#6b4d38';
    const quillTip = '#e8dcc8';
    const quillCount = 22;
    for (let i = 0; i < quillCount; i++) {
      const t = i / (quillCount - 1);
      // Sweeps smoothly from left-rump (0.96*PI) up across the top back (1.5*PI) to forehead crest (1.76*PI)!
      const ang = lerp(Math.PI * 0.96, Math.PI * 1.76, t);
      const rBase = 34;
      const spikeLen = 19 + (i % 3) * 5 + Math.sin(time * (4 + g * 8) + i) * (1.2 + g * 2.4);
      const bx = -6 + Math.cos(ang) * rBase;
      const by = -2 + Math.sin(ang) * (rBase * 0.8);
      const tx = bx + Math.cos(ang - 0.14) * spikeLen;
      const ty = by + Math.sin(ang - 0.14) * spikeLen;
      const perpX = -Math.sin(ang) * 5.2;
      const perpY = Math.cos(ang) * 5.2;

      ctx.fillStyle = i % 2 === 0 ? quillDark : quillMid;
      ctx.beginPath();
      ctx.moveTo(bx + perpX, by + perpY);
      ctx.lineTo(tx, ty);
      ctx.lineTo(bx - perpX, by - perpY);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = quillTip;
      ctx.beginPath();
      ctx.moveTo(lerp(bx + perpX, tx, 0.72), lerp(by + perpY, ty, 0.72));
      ctx.lineTo(tx, ty);
      ctx.lineTo(lerp(bx - perpX, tx, 0.72), lerp(by - perpY, ty, 0.72));
      ctx.closePath();
      ctx.fill();
    }

    // 2. Round chubby hedgehog body & spiky mantle
    const bodyGrad = ctx.createRadialGradient(-8, -14, 6, -4, 0, 44);
    bodyGrad.addColorStop(0, '#78573f');
    bodyGrad.addColorStop(0.65, '#4d3627');
    bodyGrad.addColorStop(1, '#332218');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.ellipse(-6, 0, 40, 30, -0.05, 0, Math.PI * 2);
    ctx.fill();

    // Soft fuzzy cream belly & cheek cone extending into the cursed pointy snout!
    const faceGrad = ctx.createLinearGradient(0, -14, 60, 18);
    faceGrad.addColorStop(0, '#f0dec9');
    faceGrad.addColorStop(1, '#d6b99c');
    ctx.fillStyle = faceGrad;
    ctx.beginPath();
    ctx.moveTo(8, -22);
    ctx.quadraticCurveTo(34, -18, 59, -3 + snoutDrop * 0.42);
    ctx.quadraticCurveTo(64, 4 + snoutDrop * 0.45, 56, 10 + snoutDrop * 0.45 + chew * 0.6);
    ctx.quadraticCurveTo(28, 28, -12, 26);
    ctx.quadraticCurveTo(2, 6, 8, -22);
    ctx.closePath();
    ctx.fill();

    // Optional Cozy Blanket & Miniature Saddle on the cursed hedgehog!
    const gear = getGearStyle(config);
    if (config.accessories && config.accessories.blanket) {
      ctx.fillStyle = gear.blanket.color;
      ctx.beginPath();
      ctx.ellipse(-10, -2, 26, 18, -0.1, Math.PI * 1.05, Math.PI * 1.98);
      ctx.lineTo(14, 14);
      ctx.quadraticCurveTo(-10, 20, -34, 10);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = gear.blanket.trimColor;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-34, 10);
      ctx.quadraticCurveTo(-10, 20, 14, 14);
      ctx.stroke();
    }
    if (config.accessories && config.accessories.saddle) {
      ctx.fillStyle = gear.saddle.padColor;
      ctx.beginPath();
      ctx.ellipse(-6, -10, 19, 12, -0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = gear.saddle.leatherColor;
      ctx.beginPath();
      ctx.ellipse(-6, -12, 15, 10, -0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = metalHex(gear.saddle.metal).mid;
      ctx.lineWidth = 2;
      ctx.strokeRect(-9, 1, 6, 6);
    }
    if (config.accessories && config.accessories.bridle) {
      ctx.strokeStyle = gear.bridle.leatherColor;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(46, -10 + snoutDrop * 0.3);
      ctx.lineTo(44, 11 + snoutDrop * 0.38);
      ctx.moveTo(22, -16);
      ctx.lineTo(46, 6 + snoutDrop * 0.35);
      ctx.stroke();
    }

    // 3. Tiny round pink-lined ears
    const drawHedgieEar = (ex, ey, isFar) => {
      ctx.fillStyle = isFar ? '#a88773' : '#d6b49c';
      ctx.beginPath();
      ctx.arc(ex, ey, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8a6b0';
      ctx.beginPath();
      ctx.arc(ex + 1, ey + 0.5, 3.6, 0, Math.PI * 2);
      ctx.fill();
    };
    drawHedgieEar(27, -18, true);
    drawHedgieEar(14, -17, false);

    // 4. Shiny black twitching button nose at tip of long snout!
    const noseTwitch = Math.sin(time * 9.5) * 1.4;
    const noseX = 61;
    const noseY = 0 + snoutDrop * 0.44 + noseTwitch * 0.4;
    ctx.fillStyle = '#141010';
    ctx.beginPath();
    ctx.ellipse(noseX, noseY, 5.2, 4.2, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.68)';
    ctx.beginPath();
    ctx.arc(noseX - 1.2, noseY - 1.5, 1.4, 0, Math.PI * 2);
    ctx.fill();

    // Silly little cursed grin / chewing mouth
    ctx.strokeStyle = '#472e24';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(42, 10 + snoutDrop * 0.36);
    ctx.quadraticCurveTo(49, 13 + snoutDrop * 0.4 + chew * 0.7, 55, 8 + snoutDrop * 0.42);
    ctx.stroke();

    // Rosy kiss blush
    if (horse.isKissing || horse.petAmount > 0.35) {
      ctx.fillStyle = 'rgba(255, 108, 142, 0.52)';
      ctx.beginPath();
      ctx.ellipse(36, 7 + snoutDrop * 0.25, 6.2, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. Hilarious Cursed Intense Eyes (or FULL Long Drive Giant Eyeballs!)
    const ldx = horse.cursorLocalDirX || 0;
    const ldy = horse.cursorLocalDirY || 0;
    const eyeY = -5 + snoutDrop * 0.2;
    if (config.longDriveEyes) {
      drawLongDriveEyeball(ctx, 43, eyeY - 2, 9.4, ldx, ldy, config.bigEyesConfig, time, 0);
      drawLongDriveEyeball(ctx, 29, eyeY - 1, 10.6, ldx, ldy, config.bigEyesConfig, time, 1);
    } else if (pose.happySquint > 0.55 || horse.isKissing) {
      ctx.strokeStyle = '#1b1411';
      ctx.lineWidth = 2.0;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(31, eyeY + 1, 4.5, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(43, eyeY + 0.5, 3.8, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    } else {
      // Unhinged cursed wide glossy hedgehog stare!
      const drawCursedEye = (ex, ey, r) => {
        ctx.fillStyle = '#fffdf8';
        ctx.beginPath();
        ctx.arc(ex, ey, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#38241c';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = '#0e0a09';
        ctx.beginPath();
        ctx.arc(ex + ldx * r * 0.35, ey + ldy * r * 0.35, r * 0.54, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ex + 1.2, ey - 1.5, r * 0.24, 0, Math.PI * 2);
        ctx.fill();
      };
      drawCursedEye(42.5, eyeY - 0.5, 4.6);
      drawCursedEye(30.5, eyeY, 5.4);
    }

    if (config.accessories && config.accessories.flowerCrown) {
      drawFlowerCrown(ctx, 21, -21, 0.95, 0.15, gear.flowerCrown);
    }
    if (config.accessories && config.accessories.ribbons) {
      drawSatinBow(ctx, -38, 2, 0.85, gear.ribbons.color, time, gear.ribbons.trimColor);
    }

    ctx.restore();

    drawTinyLeg(pose.legs.nearHind, false);
    drawTinyLeg(pose.legs.nearFront, false);
  }

  /**
   * CURSED PIG MODEL (triggered when named "Ana" or "Bubu"!)
   * Ultra-chonky rosy pink round pig, bouncy curly corkscrew tail, giant flat oval pig snout,
   * floppy bouncing ears, tiny trotter legs kicking wildly, and glorious cursed stare!
   */
  function drawCursedPig(ctx, horse, pose, time) {
    const config = horse.config;
    const g = pose.gaitValue;
    const bob = pose.bodyBob * 0.78;
    const pitch = pose.bodyPitch * 0.75 + pose.graze * 0.2;
    const cy = -48 + bob;
    const headDip = pose.graze * 24 + (pose.eatReach || 0) * 16;
    const chew = pose.chewOpen || 0;

    // Rosy piggy pink blended softly with custom coat tint if desired
    const pigPink = '#f5a9b8';
    const pigHi = '#ffd1dc';
    const pigSh = '#d97c91';
    const pigFar = '#cf7287';

    // Stubby little piggy legs + split dark trotters
    const drawPigLeg = (leg, isFar) => {
      const ax = leg.isHind ? -26 : 24;
      const ay = cy + 18;
      const fx = clamp(leg.hoof.x * 0.78, -50, 52);
      const fy = clamp(leg.hoof.y * 0.65, -26, 0);
      drawTaperedSegment(ctx, ax, ay, 6.2, fx, fy - 4, 4.2, isFar ? pigFar : pigPink);
      // Dark split pig trotter
      ctx.fillStyle = isFar ? '#422c30' : '#573a40';
      ctx.beginPath();
      ctx.moveTo(fx - 4.4, fy - 5);
      ctx.lineTo(fx + 3.4, fy - 5);
      ctx.lineTo(fx + 5.2, fy + 0.5);
      ctx.lineTo(fx - 4.2, fy + 0.5);
      ctx.closePath();
      ctx.fill();
    };

    drawPigLeg(pose.legs.farHind, true);
    drawPigLeg(pose.legs.farFront, true);

    ctx.save();
    ctx.translate(0, cy);
    ctx.rotate(pitch);

    // 1. Bouncy Curly Corkscrew Pig Tail!
    const tailWag = Math.sin(time * (4.5 + g * 8) + config.seed) * (3 + g * 4);
    ctx.save();
    ctx.strokeStyle = pigSh;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-42, -5);
    ctx.bezierCurveTo(-56, -12 + tailWag, -60, 4 + tailWag, -49, 2 + tailWag * 0.6);
    ctx.bezierCurveTo(-44, 0, -49, -11 + tailWag, -61, -6 + tailWag);
    ctx.stroke();
    const gear = getGearStyle(config);
    if (config.accessories && config.accessories.ribbons) {
      drawSatinBow(ctx, -45, -5, 0.8, gear.ribbons.color, time, gear.ribbons.trimColor);
    }
    ctx.restore();

    // 2. Ultra-Chonky Round Barrel Torso
    const bodyGrad = ctx.createRadialGradient(-4, -18, 8, -2, 0, 50);
    bodyGrad.addColorStop(0, pigHi);
    bodyGrad.addColorStop(0.55, pigPink);
    bodyGrad.addColorStop(1, pigSh);
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.ellipse(-2, 0, 44, 32, -0.02, 0, Math.PI * 2);
    ctx.fill();

    // Optional Cozy Blanket & Miniature Saddle on the cursed pig!
    if (config.accessories && config.accessories.blanket) {
      ctx.fillStyle = gear.blanket.color;
      ctx.beginPath();
      ctx.moveTo(-30, -26);
      ctx.quadraticCurveTo(0, -32, 26, -24);
      ctx.lineTo(28, 12);
      ctx.quadraticCurveTo(-2, 20, -32, 12);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = gear.blanket.trimColor;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-32, 12);
      ctx.quadraticCurveTo(-2, 20, 28, 12);
      ctx.stroke();
    }
    if (config.accessories && config.accessories.saddle) {
      ctx.fillStyle = gear.saddle.padColor;
      ctx.beginPath();
      ctx.ellipse(-2, -14, 21, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = gear.saddle.leatherColor;
      ctx.beginPath();
      ctx.ellipse(-2, -16, 17, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = metalHex(gear.saddle.metal).mid;
      ctx.lineWidth = 2;
      ctx.strokeRect(-5, 0, 6.5, 6.5);
    }

    // 3. Big Round Chubby Pig Head
    const hx = 37;
    const hy = -6 + headDip * 0.42;
    const earBounce = Math.sin(time * (3.5 + g * 8)) * (2 + g * 4);

    // Far floppy pig ear
    ctx.fillStyle = pigFar;
    ctx.beginPath();
    ctx.moveTo(hx + 2, hy - 18);
    ctx.quadraticCurveTo(hx + 16, hy - 28 - earBounce, hx + 18, hy - 12 - earBounce * 0.5);
    ctx.closePath();
    ctx.fill();

    // Round chubby head sphere
    const headGrad = ctx.createRadialGradient(hx - 4, hy - 8, 4, hx, hy, 26);
    headGrad.addColorStop(0, pigHi);
    headGrad.addColorStop(0.65, pigPink);
    headGrad.addColorStop(1, pigSh);
    ctx.fillStyle = headGrad;
    ctx.beginPath();
    ctx.ellipse(hx, hy, 23, 21, 0.05, 0, Math.PI * 2);
    ctx.fill();

    // Near floppy triangular pig ear
    ctx.fillStyle = pigPink;
    ctx.strokeStyle = hexAlpha(pigSh, 0.55);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(hx - 12, hy - 14);
    ctx.quadraticCurveTo(hx - 2, hy - 31 - earBounce, hx + 4, hy - 14 - earBounce * 0.4);
    ctx.quadraticCurveTo(hx - 4, hy - 10, hx - 12, hy - 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 4. ICONIC GIANT FLAT OVAL PINK PIG SNOUT!
    const sx = hx + 22;
    const sy = hy + 3;
    ctx.fillStyle = '#f28ea4';
    ctx.strokeStyle = '#c9687d';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(sx, sy, 10.5, 12.2, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Two big dark oval piggy nostrils!
    const nf = 1 + (pose.nostrilFlare || 0) * 0.25;
    ctx.fillStyle = '#5c2635';
    ctx.beginPath();
    ctx.ellipse(sx - 3.0, sy, 2.2 * nf, 4.2 * nf, -0.08, 0, Math.PI * 2);
    ctx.ellipse(sx + 3.6, sy - 0.3, 2.1 * nf, 4.0 * nf, 0.08, 0, Math.PI * 2);
    ctx.fill();

    // Silly derpy piggy smile / chewing chin
    ctx.strokeStyle = '#7d3a4b';
    ctx.lineWidth = 1.7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hx + 6, hy + 13);
    ctx.quadraticCurveTo(hx + 14, hy + 17 + chew * 0.8, hx + 20, hy + 13 + chew * 0.5);
    ctx.stroke();

    // Rosy blushing cheek when kissing Seby/Dudu or petted!
    if (horse.isKissing || horse.petAmount > 0.35) {
      ctx.fillStyle = 'rgba(255, 86, 128, 0.45)';
      ctx.beginPath();
      ctx.ellipse(hx + 4, hy + 7, 6.5, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    if (config.accessories && config.accessories.bridle) {
      ctx.strokeStyle = gear.bridle.leatherColor;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(hx + 14, hy - 14);
      ctx.lineTo(hx + 16, hy + 14);
      ctx.moveTo(hx - 10, hy - 10);
      ctx.lineTo(hx + 16, hy + 6);
      ctx.stroke();
    }

    // 5. Hilarious Cursed Pig Eyes (or FULL Long Drive Giant Bulging Eyeballs!)
    const ldx = horse.cursorLocalDirX || 0;
    const ldy = horse.cursorLocalDirY || 0;
    if (config.longDriveEyes) {
      drawLongDriveEyeball(ctx, hx + 11, hy - 6, 9.4, ldx, ldy, config.bigEyesConfig, time, 0);
      drawLongDriveEyeball(ctx, hx - 3, hy - 5, 10.8, ldx, ldy, config.bigEyesConfig, time, 1);
    } else if (pose.happySquint > 0.55 || horse.isKissing) {
      ctx.strokeStyle = '#29151a';
      ctx.lineWidth = 2.0;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(hx - 1, hy - 4, 4.6, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(hx + 11, hy - 4.5, 3.8, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    } else {
      const drawDerpEye = (ex, ey, r, offX) => {
        ctx.fillStyle = '#fffdf8';
        ctx.beginPath();
        ctx.arc(ex, ey, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#703a46';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = '#120b0d';
        ctx.beginPath();
        ctx.arc(ex + offX + ldx * r * 0.32, ey + ldy * r * 0.32, r * 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ex + 1.2, ey - 1.5, r * 0.24, 0, Math.PI * 2);
        ctx.fill();
      };
      // Slight subtle derpy charm!
      drawDerpEye(hx + 11.5, hy - 5.5, 4.7, 0.8);
      drawDerpEye(hx - 1.5, hy - 5.0, 5.5, -0.5);
    }

    if (config.accessories && config.accessories.flowerCrown) {
      drawFlowerCrown(ctx, hx - 1, hy - 20, 1.05, 0.08, gear.flowerCrown);
    }

    ctx.restore();

    drawPigLeg(pose.legs.nearHind, false);
    drawPigLeg(pose.legs.nearFront, false);
  }

  // ==================== Main Renderer Entry ====================

  function drawHorse(ctx, horse, pose, theme, time, selectionRole, isHovered) {
    const config = horse.config;
    const palette = horse.palette;
    const secret = getNameSecret(config.name);

    ctx.save();
    ctx.translate(horse.x, horse.y);
    ctx.scale(horse.scale * horse.facing, horse.scale);

    // 1. Soft ground contact shadow + Selection halo
    const airFactor = clamp(-pose.bodyBob / 16, 0, 0.35);
    ctx.save();
    ctx.fillStyle = theme.id === 'night' ? 'rgba(4, 8, 16, 0.36)' : 'rgba(18, 28, 14, 0.24)';
    ctx.beginPath();
    ctx.ellipse(-3, 2, 60 * (1 - airFactor * 0.28), 10.5 * (1 - airFactor * 0.25), 0, 0, Math.PI * 2);
    ctx.fill();

    // Shimmering Golden Carrot aura glow around the horse!
    if (horse.goldenAuraTimer > 0) {
      const pulse = 0.5 + 0.5 * Math.sin(time * 6);
      const aura = ctx.createRadialGradient(0, -76, 12, 0, -76, 95);
      aura.addColorStop(0, `rgba(255, 228, 118, ${(0.22 + pulse * 0.14).toFixed(3)})`);
      aura.addColorStop(1, 'rgba(255, 228, 118, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, -76, 95, 0, Math.PI * 2);
      ctx.fill();
    }

    if (selectionRole || isHovered) {
      let ringColor = 'rgba(255, 244, 218, 0.38)';
      let ringWidth = 1.5;
      if (selectionRole === 'primary') {
        ringColor = 'rgba(246, 198, 132, 0.82)';
        ringWidth = 2.5;
      } else if (selectionRole === 'secondary') {
        ringColor = 'rgba(242, 157, 179, 0.84)';
        ringWidth = 2.5;
      }
      ctx.strokeStyle = ringColor;
      ctx.lineWidth = ringWidth;
      ctx.beginPath();
      ctx.ellipse(-3, 2, 66, 13, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // ---- Secret Cursed Animal Overrides! (Seby/Dudu -> Hedgehog, Ana/Bubu -> Pig) ----
    if (secret === 'hedgehog') {
      drawCursedHedgehog(ctx, horse, pose, time);
      ctx.restore();
      return;
    }
    if (secret === 'pig') {
      drawCursedPig(ctx, horse, pose, time);
      ctx.restore();
      return;
    }

    // ---- Realistic Procedural Horse (with optional Unicorn / Pegasus / Rainbow / Tack / Accessories / Big Eyes) ----
    const isRainbow = secret === 'rainbow';
    const hasRibbons = !!(config.accessories && config.accessories.ribbons);
    const gear = getGearStyle(config);

    // Far Pegasus wing behind torso
    if (secret === 'pegasus') {
      drawPegasusWing(ctx, pose, palette, time, true);
    }

    drawHorseLeg(ctx, pose.legs.farHind, pose, palette, config, true);
    drawHorseLeg(ctx, pose.legs.farFront, pose, palette, config, true);

    drawTail(ctx, pose, palette, time, config.seed, isRainbow, hasRibbons, gear.ribbons);

    const bodyGrad = makeTorsoGradient(ctx, pose, palette, false);
    traceTorsoPath(ctx, pose);
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    drawCoatPattern(ctx, pose, palette, config);

    // Muscle & topline sheen
    ctx.save();
    traceTorsoPath(ctx, pose);
    ctx.clip();
    const sheenGrad = ctx.createRadialGradient(pose.croup.x + 8, pose.croup.y + 4, 4, pose.croup.x + 6, pose.croup.y + 8, 38);
    sheenGrad.addColorStop(0, hexAlpha(palette.highlight, 0.34));
    sheenGrad.addColorStop(1, hexAlpha(palette.highlight, 0));
    ctx.fillStyle = sheenGrad;
    ctx.fillRect(-78, -138, 152, 114);

    const bellyGrad = ctx.createLinearGradient(0, pose.flank.y - 12, 0, pose.girth.y + 12);
    bellyGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    bellyGrad.addColorStop(1, hexAlpha(palette.deepShadow, 0.34));
    ctx.fillStyle = bellyGrad;
    ctx.fillRect(-78, -80, 152, 48);
    ctx.restore();

    // Cozy Customizable Blanket draped over torso!
    if (config.accessories && config.accessories.blanket) {
      drawCozyBlanket(ctx, pose, config);
    }

    drawHorseLeg(ctx, pose.legs.nearHind, pose, palette, config, false);
    drawHorseLeg(ctx, pose.legs.nearFront, pose, palette, config, false);

    // Sculpted Customizable Leather Saddle + Pad + Girth + Stirrup!
    if (config.accessories && config.accessories.saddle) {
      drawSaddle(ctx, pose, config, time);
    }

    // Near Pegasus wing cleanly emerging behind near shoulder!
    if (secret === 'pegasus') {
      drawPegasusWing(ctx, pose, palette, time, false);
    }

    drawNeckAndMane(ctx, pose, palette, time, config.seed, isRainbow, hasRibbons, gear.ribbons);
    drawExpressiveHead(ctx, horse, pose, palette, config, time, secret);

    ctx.restore();
  }

  P.HorseRenderer = {
    drawHorse,
    getNameSecret,
  };
})();
