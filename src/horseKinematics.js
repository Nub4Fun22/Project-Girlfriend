(function () {
  const P = (window.Pasture = window.Pasture || {});
  const { clamp, lerp, smoothstep, wrap01 } = P.Utils;

  /**
   * 2-bone analytic IK in 2D.
   * bendSign = +1 bends toward +perp (+x when limb points down: front knee)
   * bendSign = -1 bends toward -perp (-x when limb points down: hind hock)
   */
  function solve2BoneIK(ax, ay, tx, ty, l1, l2, bendSign) {
    const dx = tx - ax;
    const dy = ty - ay;
    const rawDist = Math.hypot(dx, dy);
    const minDist = Math.abs(l1 - l2) + 2;
    const maxDist = l1 + l2 - 0.5;
    const dist = clamp(rawDist, minDist, maxDist);

    const cosA = clamp((l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist), -1, 1);
    const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));

    const ux = rawDist > 1e-4 ? dx / rawDist : 0;
    const uy = rawDist > 1e-4 ? dy / rawDist : 1;

    const px = uy * bendSign;
    const py = -ux * bendSign;

    const jx = ax + (ux * cosA + px * sinA) * l1;
    const jy = ay + (uy * cosA + py * sinA) * l1;

    const ex = ax + ux * dist;
    const ey = ay + uy * dist;

    return { jx, jy, ex, ey };
  }

  /**
   * Computes a single hoof's relative sweep (dx), lift (dy >= 0 upward),
   * and pastern relax angle for a given cycle phase u in [0, 1).
   */
  function evaluateFootCycle(u, duty, strideLen, liftHeight, swingSkew, isHind) {
    u = wrap01(u);
    if (u < duty) {
      const st = u / duty;
      const dx = lerp(strideLen * 0.52, -strideLen * 0.48, st);
      const lift = 0;
      const pasternFlex = lerp(-0.1, 0.22, st);
      return { dx, lift, pasternFlex, grounded: true, strike: st < 0.08 };
    } else {
      const sw = (u - duty) / (1 - duty);
      const easeX = 0.5 - 0.5 * Math.cos(sw * Math.PI);
      const dx = lerp(-strideLen * 0.48, strideLen * 0.52, easeX);

      const peakShape = Math.sin(Math.pow(sw, swingSkew) * Math.PI);
      const lift = Math.max(0, peakShape) * liftHeight;

      const pasternFlex = isHind
        ? Math.sin(sw * Math.PI) * 0.55 - sw * 0.15
        : Math.sin(sw * Math.PI) * 0.78 - sw * 0.18;

      return { dx, lift, pasternFlex, grounded: false, strike: false };
    }
  }

  /**
   * Smooth gait weights (stand, walk, trot, gallop) from continuous gaitValue in [0, 1].
   */
  function getGaitWeights(gaitValue) {
    const g = clamp(gaitValue, 0, 1);
    let wStand = 0, wWalk = 0, wTrot = 0, wGallop = 0;
    if (g <= 0.33) {
      const t = smoothstep(0, 0.33, g);
      wStand = 1 - t;
      wWalk = t;
    } else if (g <= 0.67) {
      const t = smoothstep(0.33, 0.67, g);
      wWalk = 1 - t;
      wTrot = t;
    } else {
      const t = smoothstep(0.67, 1.0, g);
      wTrot = 1 - t;
      wGallop = t;
    }
    return { wStand, wWalk, wTrot, wGallop };
  }

  /**
   * Computes full procedural equine skeleton & facial expression pose in local coordinates.
   * Facing RIGHT (+x), ground is y = 0, upward is -y.
   */
  function computeHorsePose(horse, time) {
    const g = clamp(horse.gaitValue, 0, 1);
    const phase = wrap01(horse.phase);
    const { wStand, wWalk, wTrot, wGallop } = getGaitWeights(g);

    const graze = clamp(horse.grazeAmount, 0, 1);
    const eatReach = clamp(horse.eatReachAmount || 0, 0, 1);
    const eatChew = clamp(horse.eatChewAmount || 0, 0, 1);
    const pet = clamp(horse.petAmount, 0, 1);
    const socialGreet = clamp(horse.socialGreetAmount || 0, 0, 1);
    const socialNuzzle = clamp(horse.socialNuzzleAmount || 0, 0, 1);
    const socialPlay = clamp(horse.socialPlayAmount || 0, 0, 1);
    const socialPlayPhase = horse.socialPlayPhase || 0;
    const chewPhase = horse.chewPhase || 0;

    // Detect if reaching low (ground treat or grazing) for realistic split front-leg stance
    const eatTargetLocalY = horse.eatTargetLocalY !== undefined ? horse.eatTargetLocalY : -10;
    const lowReach = clamp(
      Math.max(graze, eatReach * smoothstep(-62, -16, eatTargetLocalY)),
      0,
      1
    );

    const breath = Math.sin(time * 2.1 + horse.seed * 0.13) * (1 - g * 0.7);

    // ---- Torso Bounce & Pitch ----
    const walkBob = Math.sin(phase * Math.PI * 4 - 0.5) * 2.1;
    const trotBob = Math.sin(phase * Math.PI * 4 - 0.8) * 5.2 - 1.5;
    const gallopBob = Math.sin(phase * Math.PI * 2 - 0.35) * 9.5 - 4.5;
    const playLiftWave = Math.max(0, Math.sin(socialPlayPhase));
    const playBob = -playLiftWave * 4.5 * socialPlay;
    const bodyBob =
      wStand * (breath * 0.65) +
      wWalk * walkBob +
      wTrot * trotBob +
      wGallop * gallopBob +
      playBob;

    const walkPitch = Math.sin(phase * Math.PI * 2) * 0.015;
    const trotPitch = Math.sin(phase * Math.PI * 4) * 0.025;
    const gallopPitch = Math.cos(phase * Math.PI * 2 - 0.45) * 0.105;
    const lowPitch = lowReach * 0.045;
    const playPitch = -playLiftWave * 0.085 * socialPlay; // proud playful chest lift!
    const bodyPitch =
      wWalk * walkPitch + wTrot * trotPitch + wGallop * gallopPitch + lowPitch + playPitch;

    const torsoCx = 0;
    const torsoCy = -87 + bodyBob;

    function torsoPt(lx, ly) {
      const c = Math.cos(bodyPitch);
      const s = Math.sin(bodyPitch);
      return {
        x: torsoCx + lx * c - ly * s,
        y: torsoCy + lx * s + ly * c,
      };
    }

    // Key torso anatomical landmarks (graceful athletic equine proportions)
    const withers = torsoPt(23, -30);
    const chest = torsoPt(45, 2);
    const shoulderFront = torsoPt(36, -8);
    const backMid = torsoPt(-5, -21);
    const croup = torsoPt(-36, -28);
    const dock = torsoPt(-58, -12);
    const hipBase = torsoPt(-40, -1);
    const flank = torsoPt(-24, 21);
    const girth = torsoPt(21, 25);

    // ---- 4-Leg Biomechanical Foot Targets ----
    const legDefs = [
      {
        key: 'farHind',
        isHind: true,
        isFar: true,
        restX: -40,
        hipOffX: -34,
        hipOffY: 2,
        walkOff: 0.0,
        trotOff: 0.0,
        gallopOff: 0.0,
        grazeDx: -3,
      },
      {
        key: 'nearHind',
        isHind: true,
        isFar: false,
        restX: -35,
        hipOffX: -36,
        hipOffY: 3,
        walkOff: 0.5,
        trotOff: 0.5,
        gallopOff: 0.17,
        grazeDx: 2,
      },
      {
        key: 'farFront',
        isHind: false,
        isFar: true,
        restX: 28,
        hipOffX: 25,
        hipOffY: 16,
        walkOff: 0.25,
        trotOff: 0.5,
        gallopOff: 0.32,
        grazeDx: -8,
      },
      {
        key: 'nearFront',
        isHind: false,
        isFar: false,
        restX: 33,
        hipOffX: 28,
        hipOffY: 17,
        walkOff: 0.75,
        trotOff: 0.0,
        gallopOff: 0.49,
        grazeDx: 10,
      },
    ];

    const legs = {};
    const footGroundStrikes = [];

    for (let i = 0; i < legDefs.length; i++) {
      const def = legDefs[i];

      const wk = evaluateFootCycle(
        phase + def.walkOff,
        0.62,
        def.isHind ? 34 : 36,
        def.isHind ? 11 : 13,
        0.85,
        def.isHind
      );
      const tr = evaluateFootCycle(
        phase + def.trotOff,
        0.46,
        def.isHind ? 54 : 58,
        def.isHind ? 21 : 24,
        0.78,
        def.isHind
      );
      const gl = evaluateFootCycle(
        phase + def.gallopOff,
        0.34,
        def.isHind ? 82 : 86,
        def.isHind ? 30 : 35,
        0.72,
        def.isHind
      );

      const standDx = def.grazeDx * lowReach + (def.isFar ? -2 : 2) * (1 - lowReach);
      let dx =
        wStand * standDx +
        wWalk * wk.dx +
        wTrot * tr.dx +
        wGallop * gl.dx;

      let lift =
        wWalk * wk.lift +
        wTrot * tr.lift +
        wGallop * gl.lift;

      let pasternFlex =
        wWalk * wk.pasternFlex +
        wTrot * tr.pasternFlex +
        wGallop * gl.pasternFlex;

      // Playful prance / proud greeting foreleg paw!
      if (socialPlay > 0.01 && def.key === 'nearFront') {
        const pawArc = playLiftWave * socialPlay;
        dx += pawArc * 20;
        lift = Math.max(lift, pawArc * 27);
        pasternFlex += pawArc * 0.72;
      } else if (socialPlay > 0.01 && def.key === 'farFront') {
        dx -= playLiftWave * socialPlay * 5;
      }

      const hoofX = def.restX + dx;
      const hoofY = -lift;

      const pasternLen = 11.5;
      const pasternAngle = -Math.PI * 0.5 - 0.34 + pasternFlex;
      const fetlockTargetX = hoofX + Math.cos(pasternAngle) * pasternLen;
      const fetlockTargetY = hoofY + Math.sin(pasternAngle) * pasternLen;

      if (def.isHind) {
        const hip = torsoPt(def.hipOffX, def.hipOffY);
        const swingFactor = clamp(dx / 45, -1, 1);
        const stifleX = hip.x + 11 + swingFactor * 9.5;
        const stifleY = hip.y + 19 - Math.max(0, lift * 0.24);

        const ik = solve2BoneIK(
          stifleX,
          stifleY,
          fetlockTargetX,
          fetlockTargetY,
          30.5,
          31.5,
          -1
        );

        const actualHoofX = ik.ex - Math.cos(pasternAngle) * pasternLen;
        const actualHoofY = Math.min(1, ik.ey - Math.sin(pasternAngle) * pasternLen);

        legs[def.key] = {
          isHind: true,
          isFar: def.isFar,
          hip,
          stifle: { x: stifleX, y: stifleY },
          joint: { x: ik.jx, y: ik.jy },
          fetlock: { x: ik.ex, y: ik.ey },
          hoof: { x: actualHoofX, y: actualHoofY },
          pasternFlex,
          lift,
        };
      } else {
        const shoulder = torsoPt(def.hipOffX + 5, def.hipOffY - 22);
        const swingFactor = clamp(dx / 45, -1, 1);
        const elbow = torsoPt(
          def.hipOffX + swingFactor * 6.5,
          def.hipOffY - Math.max(0, lift * 0.14)
        );

        const ik = solve2BoneIK(
          elbow.x,
          elbow.y,
          fetlockTargetX,
          fetlockTargetY,
          32.5,
          29.5,
          +1
        );

        const actualHoofX = ik.ex - Math.cos(pasternAngle) * pasternLen;
        const actualHoofY = Math.min(1, ik.ey - Math.sin(pasternAngle) * pasternLen);

        legs[def.key] = {
          isHind: false,
          isFar: def.isFar,
          shoulder,
          elbow,
          joint: { x: ik.jx, y: ik.jy },
          fetlock: { x: ik.ex, y: ik.ey },
          hoof: { x: actualHoofX, y: actualHoofY },
          pasternFlex,
          lift,
        };
      }

      if ((wTrot > 0.35 || wGallop > 0.25) && (tr.strike || gl.strike) && lift < 3) {
        footGroundStrikes.push({
          x: legs[def.key].hoof.x,
          y: 0,
          intensity: wTrot * 0.55 + wGallop * 1.0,
        });
      }
    }

    // ---- Neck & Head Pose ----
    const walkHeadNod = Math.sin(phase * Math.PI * 4 + 0.4) * 4.5;
    const trotHeadBob = Math.sin(phase * Math.PI * 4 - 0.3) * 3.2;
    const gallopNeckStretch = Math.sin(phase * Math.PI * 2 + 0.6) * 5.5;

    let pollOffX =
      wStand * 42 +
      wWalk * (45 + walkHeadNod * 0.4) +
      wTrot * 41 +
      wGallop * (58 + gallopNeckStretch);
    let pollOffY =
      wStand * -36 +
      wWalk * (-32 + walkHeadNod) +
      wTrot * (-41 + trotHeadBob) +
      wGallop * (-17 + gallopNeckStretch * 0.45);

    // 1. Grazing pose (smooth extended neck down to meadow grass)
    if (graze > 0.001) {
      const nibble = Math.sin(time * 5.2 + horse.seed) * 2.2 * graze;
      pollOffX = lerp(pollOffX, 58 + nibble * 0.4, graze);
      pollOffY = lerp(pollOffY, 76 + nibble, graze);
    }

    // 2. Social horse-to-horse greeting (gentle inquisitive neck stretch toward friend!)
    if (socialGreet > 0.001) {
      const greetBob = Math.sin(time * 3.4 + horse.seed) * 2.5 * socialGreet;
      pollOffX = lerp(pollOffX, 55, socialGreet);
      pollOffY = lerp(pollOffY, -22 + greetBob, socialGreet);
    }

    // 3. Social gentle neck nuzzle / mutual grooming
    if (socialNuzzle > 0.001) {
      const nuzzleWave = Math.sin(time * 4.2 + horse.seed) * 4.0 * socialNuzzle;
      pollOffX = lerp(pollOffX, 52 + nuzzleWave * 0.45, socialNuzzle);
      pollOffY = lerp(pollOffY, -4 + nuzzleWave, socialNuzzle);
    }

    // 3b. Social playful prance / joyful play-bow greeting
    if (socialPlay > 0.001) {
      const toss = playLiftWave * socialPlay;
      const playNod = Math.sin(socialPlayPhase * 2) * 3.5 * socialPlay;
      pollOffX = lerp(pollOffX, 37 + toss * 6, socialPlay);
      pollOffY = lerp(pollOffY, -42 - toss * 10 + playNod, socialPlay);
    }

    // 4. Two-stage Treat Eating:
    //    Stage A (eatReach): Anatomically constrained reach to exact treat local coords (ground OR hand!)
    //    Stage B (eatChew):  Lifted contented head gently chewing while looking warmly at the viewer!
    let eatHeadPitch = 1.05;
    if (eatReach > 0.001) {
      const targetMx = clamp(horse.eatTargetLocalX !== undefined ? horse.eatTargetLocalX : 88, 72, 108);
      const targetMy = clamp(eatTargetLocalY, -145, -6);

      // Smooth natural head pitch based on treat height (steep downward for grass, level/gentle for hand)
      const heightT = clamp((targetMy - -130) / 124, 0, 1); // 0 = high hand, 1 = ground
      eatHeadPitch = lerp(0.84, 1.32, heightT);

      // Desired poll position behind & above muzzle along head pitch
      const headLen = 36;
      let desiredPollX = targetMx - Math.cos(eatHeadPitch) * headLen;
      let desiredPollY = targetMy - Math.sin(eatHeadPitch) * headLen;

      // Enforce realistic equine neck length from withers [48..76] so neck never crumples or over-stretches!
      let vx = desiredPollX - withers.x;
      let vy = desiredPollY - withers.y;
      // Keep poll cleanly in front of chest (vx >= 34)
      vx = Math.max(34, vx);
      const vLen = Math.hypot(vx, vy) || 1;
      const clampedLen = clamp(vLen, 48, 78);
      vx = (vx / vLen) * clampedLen;
      vy = (vy / vLen) * clampedLen;

      const biteBob = Math.sin(chewPhase * Math.PI * 2) * 2.2;
      pollOffX = lerp(pollOffX, vx, eatReach);
      pollOffY = lerp(pollOffY, vy + biteBob, eatReach);
    }

    if (eatChew > 0.001) {
      // Relaxed proud head-up chewing posture!
      const happyChewNod = Math.sin(chewPhase * Math.PI * 2) * 2.4;
      pollOffX = lerp(pollOffX, 43, eatChew);
      pollOffY = lerp(pollOffY, -34 + happyChewNod, eatChew);
    }

    if (pet > 0.001) {
      pollOffX += pet * 3.2;
      pollOffY += pet * 4.0;
    }

    const lookPitch = clamp(horse.lookPitch || 0, -0.32, 0.38);

    const poll = {
      x: withers.x + pollOffX,
      y: withers.y + pollOffY + breath * 0.55 + lookPitch * 9 * (1 - eatReach),
    };

    // Neck crest & throat control points (smooth arched equine neck, adapting cleanly when dipping low!)
    const neckDipT = clamp((poll.y - withers.y) / 72, 0, 1);
    const archBoost =
      wTrot * 9 + wStand * 5 + pet * 4 + socialPlay * 11 - wGallop * 6 - neckDipT * 10 - socialGreet * 4;
    const neckCrestCtrl = {
      x: lerp(withers.x, poll.x, 0.48) - archBoost * 0.32 + neckDipT * 6,
      y: lerp(withers.y, poll.y, 0.48) - 10 - archBoost,
    };
    const throatBase = torsoPt(42, -5);
    const neckThroatCtrl = {
      x: lerp(throatBase.x, poll.x, 0.44) + 7 * (1 - neckDipT * 0.6),
      y: lerp(throatBase.y, poll.y, 0.5) + 9 * (1 - neckDipT * 0.55),
    };

    // Head pitch
    let headPitch =
      wStand * 1.06 +
      wWalk * (1.02 + Math.sin(phase * Math.PI * 4 + 0.2) * 0.06) +
      wTrot * 1.15 +
      wGallop * (0.76 + Math.sin(phase * Math.PI * 2) * 0.07);

    headPitch = lerp(headPitch, 1.38, graze);
    if (socialGreet > 0.001) {
      headPitch = lerp(headPitch, 0.86 + Math.sin(time * 3.4 + horse.seed) * 0.05, socialGreet);
    }
    if (socialNuzzle > 0.001) {
      headPitch = lerp(headPitch, 1.18 + Math.sin(time * 4.2 + horse.seed) * 0.08, socialNuzzle);
    }
    if (socialPlay > 0.001) {
      headPitch = lerp(headPitch, 1.12 - playLiftWave * 0.24, socialPlay);
    }
    if (eatReach > 0.001) {
      headPitch = lerp(headPitch, eatHeadPitch + Math.sin(chewPhase * Math.PI * 2) * 0.05, eatReach);
    }
    if (eatChew > 0.001) {
      headPitch = lerp(headPitch, 1.04 + Math.sin(chewPhase * Math.PI * 2) * 0.05, eatChew);
    }
    headPitch += lookPitch * 0.28 * (1 - eatReach) + pet * 0.07;

    // Expressive 3/4 Face Turn
    const faceTurn = clamp(horse.faceTurn, 0, 1);
    const headYaw = lerp(0.24, 0.78, faceTurn);

    // Blinking & warm happy squint (petting, happy chewing, or gentle nuzzling)
    const happySquint = clamp(
      pet * 0.85 + eatChew * 0.8 + eatReach * 0.35 + socialNuzzle * 0.72 + (horse.isKissing ? 0.9 : 0),
      0,
      0.92
    );
    const blink = clamp(horse.blinkAmount || 0, 0, 1);

    // Jaw chew opening (crisp rhythmic chew during treat eating & grazing!)
    const activeEating = Math.max(eatReach, eatChew);
    const chewOpen =
      activeEating > 0.1
        ? (0.5 + 0.5 * Math.sin(chewPhase * Math.PI * 2)) * activeEating * 4.4
        : graze > 0.75
          ? (0.5 + 0.5 * Math.sin(time * 7.5 + horse.seed)) * 1.8
          : 0;

    // Expressive independent ears
    const earAlert =
      wGallop * -0.28 +
      wTrot * 0.14 +
      eatReach * 0.3 +
      eatChew * 0.12 +
      socialGreet * 0.32 +
      socialPlay * 0.34 +
      socialNuzzle * -0.1 +
      pet * -0.14 +
      faceTurn * 0.16;
    const earTwitchNear =
      Math.sin(time * 1.7 + horse.seed * 0.7) * 0.06 + (horse.earTwitch || 0);
    const earTwitchFar =
      Math.cos(time * 1.3 + horse.seed * 1.1) * 0.06 - (horse.earTwitch || 0) * 0.5;

    const nostrilFlare = clamp(wGallop * 0.75 + eatReach * 0.4 + socialGreet * 0.35 + socialPlay * 0.5, 0, 1);

    const tailLift = wTrot * 0.42 + wGallop * 0.78 + pet * 0.16 + socialGreet * 0.14 + socialPlay * 0.62;
    const tailSwish =
      Math.sin(time * (2.0 + g * 4.5) + horse.seed) * (0.14 + g * 0.18) +
      (horse.tailSwishBoost || 0);

    // Exact projected muzzle point matching HorseRenderer's proj(36.5, 1.5, 0)
    const cp = Math.cos(headPitch);
    const sp = Math.sin(headPitch);
    const cy = Math.cos(headYaw);
    const mx0 = 36.5 * cp - 1.5 * sp;
    const my0 = 36.5 * sp + 1.5 * cp;
    const muzzleX = poll.x + mx0 * cy;
    const muzzleY = poll.y + my0;

    return {
      bodyPitch,
      bodyBob,
      gaitValue: g,
      weights: { wStand, wWalk, wTrot, wGallop },
      withers,
      chest,
      shoulderFront,
      backMid,
      croup,
      dock,
      hipBase,
      flank,
      girth,
      poll,
      neckCrestCtrl,
      neckThroatCtrl,
      throatBase,
      headPitch,
      headYaw,
      faceTurn,
      blink,
      happySquint,
      chewOpen,
      earNear: earAlert + earTwitchNear,
      earFar: earAlert + earTwitchFar,
      nostrilFlare,
      tailLift,
      tailSwish,
      legs,
      muzzle: { x: muzzleX, y: muzzleY },
      footGroundStrikes,
      graze,
      eatReach,
      eatChew,
      pet,
    };
  }

  P.HorseKinematics = {
    solve2BoneIK,
    computeHorsePose,
    getGaitWeights,
  };
})();
