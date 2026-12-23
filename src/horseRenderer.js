(function () {
  const P = (window.Pasture = window.Pasture || {});
  const { clamp, lerp, seededRandom, hexAlpha, shiftHex } = P.Utils;

  /**
   * Draws a completely solid, seamless tapered capsule between two joints (no winding cutouts!).
   */
  function drawTaperedSegment(ctx, x1, y1, r1, x2, y2, r2, fillStyle) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 0.001) return;
    const nx = -dy / len;
    const ny = dx / len;

    ctx.fillStyle = fillStyle;
    // Solid quad body
    ctx.beginPath();
    ctx.moveTo(x1 + nx * r1, y1 + ny * r1);
    ctx.lineTo(x2 + nx * r2, y2 + ny * r2);
    ctx.lineTo(x2 - nx * r2, y2 - ny * r2);
    ctx.lineTo(x1 - nx * r1, y1 - ny * r1);
    ctx.closePath();
    ctx.fill();

    // Clean round joint caps (zero self-intersection holes!)
    ctx.beginPath();
    ctx.arc(x1, y1, r1, 0, Math.PI * 2);
    ctx.arc(x2, y2, r2, 0, Math.PI * 2);
    ctx.fill();
  }

  /**
   * Builds the shared vertical body lighting gradient so upper legs and torso blend seamlessly.
   */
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
      g.addColorStop(1, P.Utils.mixHex(palette.shadow, palette.deepShadow, 0.32));
    }
    return g;
  }

  /**
   * Draws a realistically sculpted equine leg (front or hind),
   * with anatomically tapered musculature, knee/hock definition, leg markings, and sloped hoof.
   */
  function drawHorseLeg(ctx, leg, pose, palette, config, isFar) {
    const coatBase = isFar ? palette.farLeg : palette.coat;
    const coatHi = isFar ? shiftHex(palette.farLeg, 7, -2, 0) : palette.highlight;
    const coatSh = isFar ? shiftHex(palette.farLeg, -9, 3, 0) : palette.shadow;
    const markColor = isFar ? shiftHex(palette.marking, -13, 2, 0) : palette.marking;
    const upperGrad = makeTorsoGradient(ctx, pose, palette, isFar);

    ctx.save();

    if (leg.isHind) {
      // 1. Upper Thigh & Muscular Gaskin (Hip -> Stifle -> Hock)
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

      // Subtle muscular contour shadow along gaskin edge
      ctx.strokeStyle = hexAlpha(coatSh, 0.35);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(hip.x - 16, hip.y + 6);
      ctx.quadraticCurveTo(hip.x - 15, (hip.y + hock.y) * 0.6, hock.x - 4, hock.y);
      ctx.stroke();

      // 2. Hind Cannon (Hock -> Fetlock)
      drawTaperedSegment(ctx, hock.x, hock.y, 4.4, fetlock.x, fetlock.y, 3.1, coatBase);
      // Slight bone highlight on front of cannon
      ctx.strokeStyle = hexAlpha(coatHi, 0.32);
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(hock.x + 2.0, hock.y + 2);
      ctx.lineTo(fetlock.x + 1.4, fetlock.y - 1);
      ctx.stroke();

      // 3. Pastern (Fetlock -> Hoof)
      drawTaperedSegment(ctx, fetlock.x, fetlock.y, 3.3, hoof.x - 1.4, hoof.y - 3.6, 3.1, coatBase);

      // 4. Leg markings (Coronets / Socks / Stockings)
      drawLegMarking(ctx, hock, fetlock, hoof, config.legMarking, markColor);
    } else {
      // 1. Forearm (Shoulder/Elbow -> Knee)
      const { shoulder, elbow, joint: knee, fetlock, hoof } = leg;
      ctx.fillStyle = upperGrad;
      ctx.beginPath();
      ctx.moveTo(shoulder.x - 12, shoulder.y - 2);
      ctx.quadraticCurveTo(elbow.x - 10, elbow.y + 5, knee.x - 4.4, knee.y);
      ctx.lineTo(knee.x + 4.4, knee.y);
      ctx.quadraticCurveTo(elbow.x + 11, elbow.y - 2, shoulder.x + 12, shoulder.y + 2);
      ctx.closePath();
      ctx.fill();

      // 2. Front Cannon (Knee -> Fetlock)
      drawTaperedSegment(ctx, knee.x, knee.y, 4.1, fetlock.x, fetlock.y, 2.9, coatBase);
      ctx.strokeStyle = hexAlpha(coatHi, 0.3);
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(knee.x + 1.8, knee.y + 2);
      ctx.lineTo(fetlock.x + 1.2, fetlock.y - 1);
      ctx.stroke();

      // 3. Pastern (Fetlock -> Hoof)
      drawTaperedSegment(ctx, fetlock.x, fetlock.y, 3.1, hoof.x - 1.4, hoof.y - 3.6, 3.0, coatBase);

      // 4. Leg markings
      drawLegMarking(ctx, knee, fetlock, hoof, config.legMarking, markColor);
    }

    // 5. Sculpted Equine Hoof (sloped toe in front, crisp heel in back)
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

    // Subtle sheen on front hoof wall
    ctx.strokeStyle = hexAlpha(hoofHi, 0.55);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(1.8, -4.5);
    ctx.lineTo(4.3, -0.4);
    ctx.stroke();

    ctx.restore();
  }

  /**
   * Builds the sculpted organic torso path (used for base fill, coat patterns clip, and shading).
   */
  function traceTorsoPath(ctx, pose) {
    const { withers, chest, backMid, croup, dock, flank, girth } = pose;
    ctx.beginPath();
    ctx.moveTo(withers.x, withers.y);
    // Withers -> gentle athletic back -> rounded croup
    ctx.bezierCurveTo(
      lerp(withers.x, backMid.x, 0.58), withers.y + 6.5,
      lerp(backMid.x, croup.x, 0.48), backMid.y - 1.5,
      croup.x, croup.y
    );
    // Croup -> fuller muscular hindquarters -> dock
    ctx.bezierCurveTo(
      croup.x - 16, croup.y + 0.5,
      dock.x - 2, dock.y - 11,
      dock.x, dock.y
    );
    // Hindquarter curve down toward hip/flank
    ctx.bezierCurveTo(
      dock.x - 3, dock.y + 18,
      flank.x - 19, flank.y + 2,
      flank.x, flank.y
    );
    // Underside belly from flank to deep chest/girth
    ctx.bezierCurveTo(
      lerp(flank.x, girth.x, 0.45), flank.y + 5.5,
      lerp(flank.x, girth.x, 0.8), girth.y + 2.5,
      girth.x, girth.y
    );
    // Deep muscular pectoral chest curve up to chest front
    ctx.bezierCurveTo(
      girth.x + 17, girth.y - 1,
      chest.x + 6, chest.y + 14,
      chest.x, chest.y
    );
    // Chest front smoothly up into withers
    ctx.bezierCurveTo(
      chest.x - 1, chest.y - 15,
      withers.x + 13, withers.y + 4,
      withers.x, withers.y
    );
    ctx.closePath();
  }

  /**
   * Draws realistic coat patterns (Dapples, Pinto patches, Appaloosa blanket)
   * clipped cleanly inside the torso path.
   */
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

  /**
   * Draws a lush, silky tapered silhouette tail (continuous organic shape + silky sheen strands!).
   */
  function drawTail(ctx, pose, palette, time, seed) {
    const dock = pose.dock;
    const g = pose.gaitValue;
    const lift = pose.tailLift;
    const swish = pose.tailSwish;

    const len = 58 + g * 14;
    const wave1 = Math.sin(time * (2.5 + g * 5.0) + seed) * (4.5 + g * 7.5);
    const wave2 = Math.cos(time * (3.0 + g * 5.8) + seed) * (6.5 + g * 10);

    const sx = dock.x + 2;
    const sy = dock.y + 1;

    // Spine centerline of the tail from dock -> arch -> mid -> pointed silky tip
    const archX = sx - 13 - g * 15;
    const archY = sy - 5 - lift * 13 + wave1 * 0.25;

    const midX = sx - 19 - g * 34 + wave1 * 0.45 + swish * 14;
    const midY = sy + len * 0.5 * (1 - lift * 0.48) + wave1 * 0.4;

    const tipX = sx - 14 - g * 54 + wave2 * 0.65 + swish * 26;
    const tipY = sy + len * (1 - lift * 0.56) + wave2 * 0.3;

    // Main flowing silky tail silhouette (tapers to a graceful equine tip)
    ctx.save();
    const tailGrad = ctx.createLinearGradient(sx, sy, tipX, tipY);
    tailGrad.addColorStop(0, palette.tailShadow);
    tailGrad.addColorStop(0.45, palette.tail);
    tailGrad.addColorStop(1, palette.tailShadow);

    ctx.fillStyle = tailGrad;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 3.2);
    // Upper/outer edge of tail
    ctx.bezierCurveTo(
      archX - 4, archY - 6,
      midX - 8, midY - 6,
      tipX, tipY
    );
    // Lower/inner edge returning cleanly to dock
    ctx.bezierCurveTo(
      midX + 6, midY + 4,
      archX + 4, archY + 5,
      sx, sy + 4.0
    );
    ctx.closePath();
    ctx.fill();

    // Secondary soft wispy tip plume
    ctx.fillStyle = hexAlpha(palette.tail, 0.85);
    ctx.beginPath();
    ctx.moveTo(midX - 3, midY);
    ctx.quadraticCurveTo(lerp(midX, tipX, 0.6) - 4, lerp(midY, tipY, 0.6) + 3, tipX - 5 - g * 6, tipY + 6 * (1 - g * 0.5));
    ctx.quadraticCurveTo(lerp(midX, tipX, 0.55) + 4, lerp(midY, tipY, 0.55) + 4, midX + 3, midY + 2);
    ctx.closePath();
    ctx.fill();

    // Silky interior highlight flow lines
    ctx.strokeStyle = hexAlpha(palette.tailHighlight, 0.55);
    ctx.lineWidth = 2.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx - 2, sy - 1);
    ctx.bezierCurveTo(archX - 1, archY - 2, midX - 2, midY - 2, lerp(midX, tipX, 0.78), lerp(midY, tipY, 0.78));
    ctx.stroke();

    ctx.strokeStyle = hexAlpha(palette.tailShadow, 0.45);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(sx - 1, sy + 2);
    ctx.bezierCurveTo(archX + 2, archY + 2, midX + 2, midY + 1, lerp(midX, tipX, 0.72), lerp(midY, tipY, 0.72));
    ctx.stroke();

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

  /**
   * Draws a continuous, silky, gravity-aware equine mane flowing organically along the neck crest.
   * Drapes softly downward when grazing and streams backward gracefully when trotting or galloping!
   */
  function drawSilkyMane(ctx, withers, ctrl, poll, palette, time, seed, g, isBack) {
    const samples = 14;
    const rootPts = [];
    const tipPts = [];

    // Detect downward grazing neck posture so mane drapes gracefully without forming a rigid strip
    const neckDownFactor = clamp((poll.y - withers.y) / 65, 0, 1);

    for (let i = 0; i <= samples; i++) {
      const t = 0.04 + (i / samples) * 0.9;
      const p = evalQuadBezier(withers, ctrl, poll, t);
      const tang = evalQuadTangent(withers, ctrl, poll, t);
      // Outward crest normal (points away from the neck's upper spine)
      let nx = tang.y;
      let ny = -tang.x;
      if (ny > 0.25) {
        nx = -nx;
        ny = -ny;
      }

      // Lush tapered mane fullness along neck (fuller in middle, tapering cleanly at poll & withers)
      const fullness = Math.sin(((i / samples) * 0.88 + 0.08) * Math.PI);
      const len = (8.5 + fullness * 12.5) * (isBack ? 0.62 : 1.0);

      const wave = Math.sin(time * (2.8 + g * 5.2) - i * 0.55 + seed) * (1.6 + g * 4.0);

      let drapeX, drapeY;
      if (isBack) {
        drapeX = nx * len * 0.72 - g * 9;
        drapeY = ny * len * 0.68 - 1.5;
      } else {
        // Alert/moving drape: hugs upper neck side when idle, streams backward when trotting/galloping
        const alertX = lerp(-6.5, -18, g) - tang.x * len * 0.22 + nx * 2.5;
        const alertY = lerp(8.5, -2.5, g) + (1 - g) * fullness * 4.5;

        // Grazing drape: follows neck crest naturally with gentle gravity fall downward-sideways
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
    ctx.fillStyle = isBack ? palette.maneShadow : palette.mane;
    ctx.beginPath();
    ctx.moveTo(rootPts[0].x, rootPts[0].y);
    for (let i = 1; i <= samples; i++) {
      ctx.lineTo(rootPts[i].x, rootPts[i].y);
    }
    // Smooth organic edge along flowing mane tips back to withers
    for (let i = samples; i >= 0; i--) {
      const curr = tipPts[i];
      if (i === samples) {
        ctx.lineTo(curr.x, curr.y);
      } else {
        const prev = tipPts[i + 1];
        ctx.quadraticCurveTo(prev.x, prev.y, (prev.x + curr.x) * 0.5, (prev.y + curr.y) * 0.5);
      }
    }
    ctx.closePath();
    ctx.fill();

    // Silky flowing interior highlight & shadow ribbons (not comb stripes!)
    if (!isBack) {
      ctx.strokeStyle = hexAlpha(palette.maneHighlight, 0.45);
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

      ctx.strokeStyle = hexAlpha(palette.maneShadow, 0.38);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 1; i < samples; i++) {
        const mx = lerp(rootPts[i].x, tipPts[i].x, 0.78);
        const my = lerp(rootPts[i].y, tipPts[i].y, 0.78);
        if (i === 1) ctx.moveTo(mx, my);
        else ctx.lineTo(mx, my);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * Draws muscular arched neck and flowing silky mane along the crest.
   */
  function drawNeckAndMane(ctx, pose, palette, time, seed) {
    const { withers, chest, poll, neckCrestCtrl, neckThroatCtrl, throatBase } = pose;
    const g = pose.gaitValue;

    ctx.save();
    // 1. Subtle far-side mane crest behind neck
    drawSilkyMane(ctx, withers, neckCrestCtrl, poll, palette, time, seed + 5, g, true);

    // 2. Sculpted muscular equine neck using matching vertical tone gradient
    // Attach lower neck edge right into the rotated equine throatlatch behind the jaw (zero gap when grazing/eating!)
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

    // Gentle sunlit ridge along upper neck
    ctx.strokeStyle = hexAlpha(palette.highlight, 0.34);
    ctx.lineWidth = 3.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(withers.x + 2, withers.y + 2);
    ctx.quadraticCurveTo(neckCrestCtrl.x + 3, neckCrestCtrl.y + 5, poll.x - 4, poll.y + 3);
    ctx.stroke();

    // 3. Flowing lush near-side silky mane
    drawSilkyMane(ctx, withers, neckCrestCtrl, poll, palette, time, seed, g, false);

    ctx.restore();
  }

  /**
   * Expressive, realistically proportioned 3D-projected Equine Head!
   * Full noble jowl/cheekbone, sculpted bridge & soft velvety muzzle, refined soulful almond eyes
   * set anatomically on the sides of the forehead (zero bug-eye effect!), crisp face markings,
   * independent perked ears, and smooth 3/4 gaze turn toward viewer/cursor/treats.
   */
  function drawExpressiveHead(ctx, pose, palette, config, time) {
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

      return {
        x: poll.x + rx,
        y: poll.y + ry,
        z: rz,
      };
    }

    ctx.save();

    // ---- 1. Far Ear (drawn behind skull, always cleanly visible in 3/4 view) ----
    drawEquineEar(ctx, proj, -1, earFar, palette, true);

    // ---- 2. Sculpted Realistic Equine Skull, Cheek/Jowl & Soft Muzzle ----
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
    // Iconic rounded noble equine jowl/cheekbone!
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
      // Soft rounded velvety muzzle & chin (smooth arc, zero beak/pointy corner!)
      ctx.quadraticCurveTo(pMuzzleRound.x + 1.8, pMuzzleRound.y + 1.2, pChin.x, pChin.y);
      // Clean equine jawline sweeping into the full sculpted jowl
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

    // Draw subtle far-side cheek BEHIND the main head silhouette so it never creates a beak at the nose!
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

    // ---- 3. Clipped Facial Details (Velvety Muzzle, Face Markings, Nasal Plane Shading) ----
    ctx.save();
    traceHeadSilhouette();
    ctx.clip();

    // Soft planar shading separating the side of face from sunlit nasal bridge
    ctx.fillStyle = hexAlpha(palette.highlight, 0.22);
    ctx.beginPath();
    ctx.moveTo(pForeheadFar.x, pForeheadFar.y);
    ctx.lineTo(pForeheadNear.x, pForeheadNear.y);
    ctx.lineTo(pNoseNear.x, pNoseNear.y);
    ctx.lineTo(pNoseFar.x, pNoseFar.y);
    ctx.closePath();
    ctx.fill();

    // Velvety equine muzzle gradient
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

    // Crisp face markings (Star / Stripe / Blaze / Snip) right down the center bridge!
    drawFaceMarking(ctx, proj, config.faceMarking, palette.marking, sy);

    ctx.restore(); // end head clip

    // Soft sculpted jowl & cheekbone definition
    ctx.strokeStyle = hexAlpha(palette.deepShadow, 0.25);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(pCheekNear.x - 4, pCheekNear.y - 5);
    ctx.quadraticCurveTo(pCheekNear.x + 1, pCheekNear.y + 1, pJawMid.x, pJawMid.y);
    ctx.stroke();

    // Gentle expressive equine mouth/lip line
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

    // ---- 4. Soft Expressive Nostrils ----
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
      ctx.ellipse(
        pNostrilFar.x,
        pNostrilFar.y,
        (1.0 + 0.7 * farVis) * flare,
        1.1 * flare,
        headPitch + 0.35,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }

    // ---- 5. Soulful Realistic Equine Eyes (anatomically set on wide forehead sides!) ----
    const pEyeNear = proj(11.8, -0.6, 7.2);
    const pEyeFar = proj(11.8, -0.6, -7.2);

    // Subtle far eye appears naturally on the far edge of the brow only when turning warmly 3/4
    if (sy > 0.48) {
      const farEyeVis = clamp((sy - 0.48) / 0.28, 0, 1);
      drawEquineEye(
        ctx,
        pEyeFar.x,
        pEyeFar.y,
        0.72 + farEyeVis * 0.16,
        farEyeVis * 0.92,
        palette,
        blink,
        happySquint,
        true,
        headPitch
      );
    }

    // Near eye: warm, gentle almond equine eye with hooded brow & crisp sunlit catchlight
    drawEquineEye(ctx, pEyeNear.x, pEyeNear.y, 1.0, 1.0, palette, blink, happySquint, false, headPitch);

    // ---- 6. Near Ear ----
    drawEquineEar(ctx, proj, +1, earNear, palette, false);

    // ---- 7. Silky Forelock (frames forehead gracefully without obscuring eyes or star/blaze) ----
    drawForelock(ctx, proj, palette, time, gaitValue, sy);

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

    // Refined realistic almond equine eye (never bug-eyed!)
    const rx = (isFar ? 2.1 : 2.75) * scale;
    const ry = (isFar ? 1.8 : 2.05) * scale;
    const tilt = clamp((headPitch - 1.0) * 0.25, -0.2, 0.25) * (isFar ? -1 : 1);
    ctx.rotate(tilt);

    // Subtle soft orbital shadow
    ctx.fillStyle = hexAlpha(palette.deepShadow, 0.24);
    ctx.beginPath();
    ctx.ellipse(0, -0.2, rx + 1.2, ry + 0.9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Warm affectionate content smile-eye when eating a treat or being petted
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

    // Almond eye contour (dark warm equine eye, no startled white ring)
    ctx.fillStyle = '#19120f';
    ctx.beginPath();
    ctx.moveTo(-rx, 0.1);
    ctx.quadraticCurveTo(0, -ry * 1.25 * openness, rx, 0.1);
    ctx.quadraticCurveTo(0, ry * 1.15 * openness, -rx, 0.1);
    ctx.closePath();
    ctx.fill();

    // Rich colored iris
    ctx.fillStyle = palette.eye;
    ctx.beginPath();
    ctx.ellipse(isFar ? -0.15 : 0.2, 0.1, rx * 0.72, ry * 0.74 * openness, 0, 0, Math.PI * 2);
    ctx.fill();

    // Deep pupil
    ctx.fillStyle = '#0c0807';
    ctx.beginPath();
    ctx.ellipse(isFar ? -0.15 : 0.22, 0.1, rx * 0.44, ry * 0.44 * openness, 0, 0, Math.PI * 2);
    ctx.fill();

    // Gentle sunlit catchlight sparkle (single crisp glint keeps it realistic & soulful!)
    ctx.fillStyle = 'rgba(255, 253, 245, 0.88)';
    ctx.beginPath();
    ctx.arc(rx * 0.25, -ry * 0.28 * openness, 0.78 * scale, 0, Math.PI * 2);
    ctx.fill();

    // Soft hooded upper eyelid & gentle lash line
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

    // Warm soft inner ear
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

  function drawForelock(ctx, proj, palette, time, gaitValue, sy) {
    // Silky tapered forelock tuft parted gently between the ears
    const root = proj(-1.2, -6.8, 0.4);
    const wave = Math.sin(time * (2.8 + gaitValue * 4.8)) * (1.3 + gaitValue * 3.2);
    const tip = proj(8.5 + wave * 0.4, -7.2 + wave * 0.2, 4.2);
    const sideL = proj(3.5, -7.8, 5.2);
    const sideR = proj(4.2, -7.6, -1.2);

    ctx.save();
    ctx.fillStyle = palette.mane;
    ctx.beginPath();
    ctx.moveTo(root.x, root.y);
    ctx.quadraticCurveTo(sideL.x, sideL.y, tip.x, tip.y);
    ctx.quadraticCurveTo(sideR.x, sideR.y, root.x, root.y);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = hexAlpha(palette.maneHighlight, 0.65);
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(root.x, root.y);
    ctx.quadraticCurveTo(lerp(root.x, tip.x, 0.5), lerp(root.y, tip.y, 0.5) - 1, tip.x, tip.y);
    ctx.stroke();

    if (sy > 0.45) {
      const tipFar = proj(5.2 - wave * 0.25, -7.6, -3.5);
      ctx.strokeStyle = palette.maneShadow;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(root.x, root.y);
      ctx.quadraticCurveTo(lerp(root.x, tipFar.x, 0.5), root.y - 1.5, tipFar.x, tipFar.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * Main procedural realistic horse renderer.
   */
  function drawHorse(ctx, horse, pose, theme, time, selectionRole, isHovered) {
    const config = horse.config;
    const palette = horse.palette;

    ctx.save();
    ctx.translate(horse.x, horse.y);
    ctx.scale(horse.scale * horse.facing, horse.scale);

    // 1. Soft ground contact shadow (shrinks subtly during airborne gallop suspension)
    const airFactor = clamp(-pose.bodyBob / 16, 0, 0.35);
    ctx.save();
    ctx.fillStyle = theme.id === 'night' ? 'rgba(4, 8, 16, 0.36)' : 'rgba(18, 28, 14, 0.24)';
    ctx.beginPath();
    ctx.ellipse(
      -3,
      2,
      60 * (1 - airFactor * 0.28),
      10.5 * (1 - airFactor * 0.25),
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();

    // Warm golden halo for primary selected horse, soft rose-gold halo for paired 2nd horse!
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

    // 2. Far-side legs (darker shaded for clean depth separation)
    drawHorseLeg(ctx, pose.legs.farHind, pose, palette, config, true);
    drawHorseLeg(ctx, pose.legs.farFront, pose, palette, config, true);

    // 3. Flowing Silky Tail
    drawTail(ctx, pose, palette, time, config.seed);

    // 4. Sculpted Torso / Body with warm directional lighting
    const bodyGrad = makeTorsoGradient(ctx, pose, palette, false);
    traceTorsoPath(ctx, pose);
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    // Coat patterns (Dapples / Pinto / Appaloosa) clipped inside torso
    drawCoatPattern(ctx, pose, palette, config);

    // Subtle muscle & topline sheen over torso
    ctx.save();
    traceTorsoPath(ctx, pose);
    ctx.clip();

    const sheenGrad = ctx.createRadialGradient(
      pose.croup.x + 8,
      pose.croup.y + 4,
      4,
      pose.croup.x + 6,
      pose.croup.y + 8,
      38
    );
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

    // 5. Near-side legs (using the exact same body lighting gradient -> seamless hips & shoulders!)
    drawHorseLeg(ctx, pose.legs.nearHind, pose, palette, config, false);
    drawHorseLeg(ctx, pose.legs.nearFront, pose, palette, config, false);

    // 6. Neck & Flowing Silky Mane
    drawNeckAndMane(ctx, pose, palette, time, config.seed);

    // 7. Expressive 3/4 Visible Equine Head
    drawExpressiveHead(ctx, pose, palette, config, time);

    ctx.restore();
  }

  P.HorseRenderer = {
    drawHorse,
  };
})();
