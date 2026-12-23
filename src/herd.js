(function () {
  const P = (window.Pasture = window.Pasture || {});
  const { clamp, lerp, damp, wrap01, deriveCoatPalette } = P.Utils;

  const GAIT_VALUES = {
    idle: 0.0,
    walk: 0.33,
    trot: 0.67,
    gallop: 1.0,
  };

  function getGaitKinematicsSpeed(gaitValue) {
    const { wWalk, wTrot, wGallop } = P.HorseKinematics.getGaitWeights(gaitValue);
    const freq = wWalk * 0.88 + wTrot * 1.32 + wGallop * 1.44;
    const speed = wWalk * 52 + wTrot * 155 + wGallop * 320;
    return { freq, speed };
  }

  class HerdManager {
    constructor(scenery, particles, treats) {
      this.scenery = scenery;
      this.particles = particles;
      this.treats = treats;
      this.horses = [];
      this.selectedHorseId = null;
      this.hoveredHorseId = null;
      this.width = 1920;
      this.height = 1080;
    }

    resize(w, h) {
      const oldW = this.width || w;
      this.width = w;
      this.height = h;
      const bounds = this.scenery.getPastureBounds();
      for (let i = 0; i < this.horses.length; i++) {
        const hr = this.horses[i];
        hr.x = clamp((hr.x / oldW) * w, 80, Math.max(120, w - 80));
        hr.y = lerp(bounds.top, bounds.bottom, hr.depthT);
        this._updateScale(hr);
      }
    }

    syncFromConfigs(configs) {
      const bounds = this.scenery.getPastureBounds();
      const existingById = {};
      for (let i = 0; i < this.horses.length; i++) {
        existingById[this.horses[i].config.id] = this.horses[i];
      }

      const laneSlots = [0.76, 0.36, 0.56, 0.22, 0.88];
      const nextHorses = [];

      for (let i = 0; i < configs.length; i++) {
        const cfg = configs[i];
        const prev = existingById[cfg.id];
        if (prev) {
          prev.config = cfg;
          prev.palette = deriveCoatPalette(
            cfg.coat,
            cfg.mane,
            cfg.syncTail ? cfg.mane : cfg.tail,
            cfg.hooves,
            cfg.eyes,
            cfg.markingColor
          );
          this._updateScale(prev);
          nextHorses.push(prev);
        } else {
          const depthT = laneSlots[i % laneSlots.length];
          const startX = this.width * (0.22 + ((i * 0.27) % 0.62));
          const hr = this._createHorseEntity(cfg, startX, depthT, i);
          hr.y = lerp(bounds.top, bounds.bottom, depthT);
          this._updateScale(hr);
          nextHorses.push(hr);
        }
      }

      this.horses = nextHorses;

      // Clear stale social partner links if a horse was removed
      for (let i = 0; i < this.horses.length; i++) {
        const hr = this.horses[i];
        if (hr.social && !this.getHorseById(hr.social.partnerId)) {
          hr.social = null;
        }
      }

      if (this.selectedHorseId && !this.getHorseById(this.selectedHorseId)) {
        this.selectedHorseId = null;
      }
    }

    _createHorseEntity(cfg, x, depthT, index) {
      const initialModes = ['walk', 'idle', 'walk', 'trot', 'idle'];
      const mode = initialModes[index % initialModes.length];
      const gaitVal = GAIT_VALUES[mode];

      return {
        config: cfg,
        palette: deriveCoatPalette(
          cfg.coat,
          cfg.mane,
          cfg.syncTail ? cfg.mane : cfg.tail,
          cfg.hooves,
          cfg.eyes,
          cfg.markingColor
        ),
        seed: cfg.seed || 1000 + index * 211,
        x,
        y: 650,
        depthT,
        targetDepthT: depthT,
        scale: 1,
        facing: index % 2 === 0 ? 1 : -1,
        gaitMode: mode,
        gaitValue: gaitVal,
        targetGait: gaitVal,
        phase: (index * 0.31) % 1,
        grazeAmount: mode === 'idle' && index === 1 ? 0.6 : 0,
        targetGraze: mode === 'idle' && index === 1 ? 1 : 0,

        // Two-stage eating state (bite/reach -> happy head-up chew)
        eatStage: null, // null | 'bite' | 'chew'
        eatStageTimer: 0,
        eatStageDuration: 1.5,
        eatReachAmount: 0,
        eatChewAmount: 0,
        chewPhase: 0,
        eatTargetLocalX: 88,
        eatTargetLocalY: -10,
        eatWorldAnchorX: null,
        eatWorldAnchorY: null,
        eatingTreatId: null,
        eatingType: 'carrot',
        eatingHandTreat: false,

        // Petting state
        petAmount: 0,
        petTimer: 0,

        // Social herd interactions ('greet' | 'nuzzle' | 'playRun')
        social: null,
        socialCooldown: 4 + index * 2.5,
        socialGreetAmount: 0,
        socialNuzzleAmount: 0,

        faceTurn: mode === 'idle' ? 0.65 : 0.22,
        lookPitch: 0,
        blinkAmount: 0,
        blinkPhase: 0,
        blinkTimer: 1.5 + Math.random() * 3.5,
        earTwitch: 0,
        earTarget: 0,
        earTimer: 2 + Math.random() * 4,
        tailSwishBoost: 0,
        moveTarget: null,
        userLockTimer: 0,
        aiTimer: 3 + Math.random() * 6,
        pose: null,
        hoofDustCooldown: 0,
      };
    }

    _updateScale(hr) {
      const vpScale = clamp(Math.min(this.width / 1380, this.height / 760), 0.62, 1.48);
      const depthScale = lerp(0.76, 1.06, hr.depthT);
      hr.scale = vpScale * depthScale * (hr.config.size || 1.0);
    }

    getHorseById(id) {
      for (let i = 0; i < this.horses.length; i++) {
        if (this.horses[i].config.id === id) return this.horses[i];
      }
      return null;
    }

    getSelectedHorse() {
      return this.selectedHorseId ? this.getHorseById(this.selectedHorseId) : null;
    }

    _cancelSocial(hr) {
      if (!hr || !hr.social) return;
      const partner = this.getHorseById(hr.social.partnerId);
      hr.social = null;
      if (partner && partner.social && partner.social.partnerId === hr.config.id) {
        partner.social = null;
      }
    }

    setHorseGait(horse, mode) {
      if (!horse || !(mode in GAIT_VALUES)) return;
      this._cancelSocial(horse);
      horse.gaitMode = mode;
      horse.targetGait = GAIT_VALUES[mode];
      horse.moveTarget = null;
      horse.targetGraze = 0;
      horse.userLockTimer = 22;
      if (mode === 'idle') {
        horse.aiTimer = 6;
      } else if (mode === 'trot' || mode === 'gallop') {
        // Playfully inspire a nearby relaxed herd mate to run alongside!
        this._maybeInspireCompanionRun(horse, mode);
      }
    }

    flipHorse(horse) {
      if (!horse) return;
      this._cancelSocial(horse);
      horse.facing *= -1;
      horse.moveTarget = null;
      horse.userLockTimer = Math.max(horse.userLockTimer, 14);
    }

    petHorse(horse) {
      if (!horse) return;
      horse.petTimer = 2.4;
      horse.targetGraze = 0;
      horse.tailSwishBoost = 0.25;
      const muz = this.getHorseMuzzleWorld(horse);
      const neckX = horse.x + horse.facing * 32 * horse.scale;
      const neckY = horse.y - 122 * horse.scale;
      this.particles.spawnHearts((muz.x + neckX) * 0.5, neckY - 8, 5);
      this.particles.spawnSparkles(neckX, neckY, 6, '#ffe89c');
    }

    callHorseTo(horse, worldX, worldY) {
      if (!horse) return;
      this._cancelSocial(horse);
      const bounds = this.scenery.getPastureBounds();
      const clampedX = clamp(worldX, 90, this.width - 90);
      const clampedY = clamp(worldY, bounds.top, bounds.bottom);
      const dist = Math.hypot(clampedX - horse.x, clampedY - horse.y);
      horse.moveTarget = {
        x: clampedX,
        y: clampedY,
        gait: dist > 320 ? 'trot' : 'walk',
      };
      horse.targetGraze = 0;
      horse.userLockTimer = 18;
      if (Math.abs(clampedX - horse.x) > 15) {
        horse.facing = clampedX >= horse.x ? 1 : -1;
      }
    }

    /**
     * Triggers a clean two-stage eating sequence (hand-fed or dropped meadow treat).
     */
    startEatingTreat(horse, treatType, options) {
      if (!horse) return;
      this._cancelSocial(horse);
      horse.moveTarget = null;
      horse.targetGraze = 0;
      horse.gaitMode = 'idle';
      horse.targetGait = 0;

      const opts = options || {};
      horse.eatStage = 'bite';
      horse.eatStageDuration = opts.isHand ? 1.25 : 1.55;
      horse.eatStageTimer = horse.eatStageDuration;
      horse.chewPhase = 0;
      horse.eatingType = treatType || 'carrot';
      horse.eatingTreatId = opts.treatId || null;
      horse.eatingHandTreat = !!opts.isHand;

      // Exact local target coords for realistic neck+head reach
      horse.eatTargetLocalX = opts.localX !== undefined ? opts.localX : 88;
      horse.eatTargetLocalY = opts.localY !== undefined ? opts.localY : -10;
      horse.eatWorldAnchorX = opts.worldX !== undefined ? opts.worldX : null;
      horse.eatWorldAnchorY = opts.worldY !== undefined ? opts.worldY : null;
    }

    findNearestHorse(x, y) {
      let best = null;
      let bestD = Infinity;
      for (let i = 0; i < this.horses.length; i++) {
        const hr = this.horses[i];
        const d = Math.hypot(hr.x - x, hr.y - 60 * hr.scale - y);
        if (d < bestD) {
          bestD = d;
          best = hr;
        }
      }
      return best;
    }

    getHorseMuzzleWorld(horse) {
      if (horse.pose && horse.pose.muzzle) {
        return {
          x: horse.x + horse.pose.muzzle.x * horse.scale * horse.facing,
          y: horse.y + horse.pose.muzzle.y * horse.scale,
        };
      }
      return {
        x: horse.x + 86 * horse.scale * horse.facing,
        y: horse.y - 115 * horse.scale,
      };
    }

    getHorseAnchorAbove(horse) {
      const topY = horse.pose
        ? Math.min(horse.pose.withers.y, horse.pose.poll.y - 18)
        : -158;
      return {
        x: horse.x + horse.facing * 8 * horse.scale,
        y: horse.y + topY * horse.scale - 14,
      };
    }

    hitTest(x, y) {
      const sorted = this.horses.slice().sort((a, b) => b.y - a.y);
      for (let i = 0; i < sorted.length; i++) {
        const hr = sorted[i];
        const lx = ((x - hr.x) / hr.scale) * hr.facing;
        const ly = (y - hr.y) / hr.scale;

        if (lx >= -64 && lx <= 56 && ly >= -126 && ly <= 8) {
          return hr;
        }
        if (hr.pose && hr.pose.poll) {
          const dxHead = lx - (hr.pose.poll.x + 12);
          const dyHead = ly - (hr.pose.poll.y + 16);
          if (Math.hypot(dxHead, dyHead) <= 44) {
            return hr;
          }
        }
      }
      return null;
    }

    // ==================== Horse-to-Horse Social Interactions ====================

    _maybeInspireCompanionRun(leader, mode) {
      if (this.horses.length < 2) return;
      for (let i = 0; i < this.horses.length; i++) {
        const mate = this.horses[i];
        if (mate === leader) continue;
        if (mate.eatStage || mate.social || mate.moveTarget || mate.userLockTimer > 0) continue;
        if (mate.socialCooldown > 0) continue;
        const dist = Math.hypot(mate.x - leader.x, mate.y - leader.y);
        if (dist < 420 && Math.random() < 0.65) {
          mate.social = {
            kind: 'playRun',
            partnerId: leader.config.id,
            phase: 'active',
            timer: 4.5 + Math.random() * 3.0,
            offsetX: (Math.random() > 0.5 ? -1 : 1) * (95 + Math.random() * 55),
            offsetDepth: clamp(leader.depthT + (mate.depthT >= leader.depthT ? 0.14 : -0.14), 0.14, 0.9),
          };
          mate.socialCooldown = 14 + Math.random() * 8;
          mate.targetGraze = 0;
          break; // 1 playful buddy per burst keeps it cozy!
        }
      }
    }

    _tryInitiateSocialInteractions(sceneryState) {
      if (!sceneryState.autonomousHerd || this.horses.length < 2) return;
      if (this.treats.modeActive || this.treats.droppedTreats.length > 0) return;

      for (let i = 0; i < this.horses.length; i++) {
        const a = this.horses[i];
        if (a.social || a.eatStage || a.moveTarget || a.userLockTimer > 0 || a.socialCooldown > 0) continue;

        for (let j = i + 1; j < this.horses.length; j++) {
          const b = this.horses[j];
          if (b.social || b.eatStage || b.moveTarget || b.userLockTimer > 0 || b.socialCooldown > 0) continue;

          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy);

          // Within cozy social distance (~110..330px)
          if (dist > 90 && dist < 330 && Math.random() < 0.015) {
            const roll = Math.random();
            if (roll < 0.55) {
              // 1. Nose-to-Nose Greeting!
              const midX = clamp((a.x + b.x) * 0.5, 190, this.width - 190);
              const sharedDepth = clamp((a.depthT + b.depthT) * 0.5, 0.18, 0.86);
              const leftHorse = a.x <= b.x ? a : b;
              const rightHorse = a.x <= b.x ? b : a;
              const halfGap = 105 * ((leftHorse.scale + rightHorse.scale) * 0.5);

              leftHorse.social = {
                kind: 'greet',
                partnerId: rightHorse.config.id,
                phase: 'approach',
                targetX: midX - halfGap,
                targetDepth: sharedDepth - 0.015,
                faceDir: 1,
                timer: 3.4 + Math.random() * 1.4,
                heartSpawned: false,
              };
              rightHorse.social = {
                kind: 'greet',
                partnerId: leftHorse.config.id,
                phase: 'approach',
                targetX: midX + halfGap,
                targetDepth: sharedDepth + 0.015,
                faceDir: -1,
                timer: 3.4 + Math.random() * 1.4,
                heartSpawned: false,
              };
              leftHorse.socialCooldown = 14 + Math.random() * 10;
              rightHorse.socialCooldown = 14 + Math.random() * 10;
              leftHorse.targetGraze = 0;
              rightHorse.targetGraze = 0;
              return;
            } else if (roll < 0.85) {
              // 2. Friendly Neck Nuzzle / Mutual Grooming!
              const midX = clamp((a.x + b.x) * 0.5, 180, this.width - 180);
              const sharedDepth = clamp((a.depthT + b.depthT) * 0.5, 0.22, 0.84);
              const leftHorse = a.x <= b.x ? a : b;
              const rightHorse = a.x <= b.x ? b : a;
              const halfGap = 62 * ((leftHorse.scale + rightHorse.scale) * 0.5);

              leftHorse.social = {
                kind: 'nuzzle',
                partnerId: rightHorse.config.id,
                phase: 'approach',
                targetX: midX - halfGap,
                targetDepth: sharedDepth - 0.02,
                faceDir: 1,
                timer: 4.0 + Math.random() * 1.6,
                heartSpawned: false,
              };
              rightHorse.social = {
                kind: 'nuzzle',
                partnerId: leftHorse.config.id,
                phase: 'approach',
                targetX: midX + halfGap,
                targetDepth: sharedDepth + 0.02,
                faceDir: -1,
                timer: 4.0 + Math.random() * 1.6,
                heartSpawned: false,
              };
              leftHorse.socialCooldown = 16 + Math.random() * 10;
              rightHorse.socialCooldown = 16 + Math.random() * 10;
              leftHorse.targetGraze = 0;
              rightHorse.targetGraze = 0;
              return;
            } else {
              // 3. Playful Companion Trot together!
              const runDir = a.x < this.width * 0.5 ? 1 : -1;
              a.facing = runDir;
              a.gaitMode = 'trot';
              a.targetGait = GAIT_VALUES.trot;
              a.targetGraze = 0;
              a.aiTimer = 4.5;
              a.socialCooldown = 15 + Math.random() * 8;

              b.social = {
                kind: 'playRun',
                partnerId: a.config.id,
                phase: 'active',
                timer: 4.5,
                offsetX: -runDir * (92 + Math.random() * 40),
                offsetDepth: clamp(a.depthT + (b.depthT >= a.depthT ? 0.14 : -0.14), 0.14, 0.9),
              };
              b.socialCooldown = 15 + Math.random() * 8;
              b.targetGraze = 0;
              return;
            }
          }
        }
      }
    }

    _updateSocialBehavior(hr, dt) {
      if (!hr.social) return false;
      const soc = hr.social;
      const partner = this.getHorseById(soc.partnerId);
      if (!partner || partner.eatStage) {
        this._cancelSocial(hr);
        return false;
      }

      if (soc.kind === 'playRun') {
        soc.timer -= dt;
        if (soc.timer <= 0 || partner.gaitValue < 0.25) {
          hr.social = null;
          hr.gaitMode = 'walk';
          hr.targetGait = GAIT_VALUES.walk;
          hr.aiTimer = 4 + Math.random() * 4;
          return false;
        }
        // Match partner's direction & joyful pace!
        const desiredX = clamp(partner.x + soc.offsetX, 95, this.width - 95);
        const dx = desiredX - hr.x;
        hr.facing = partner.facing;
        const speedBoost = clamp(dx * hr.facing * 0.0025, -0.18, 0.24);
        hr.targetGait = clamp(partner.targetGait + speedBoost, 0.35, 1.0);
        hr.gaitMode = hr.targetGait > 0.8 ? 'gallop' : 'trot';
        hr.depthT = damp(hr.depthT, soc.offsetDepth, 1.4, dt);
        hr.targetGraze = 0;
        return true;
      }

      // 'greet' (Nose-to-nose) or 'nuzzle' (Mutual neck grooming)
      if (soc.phase === 'approach') {
        const dx = soc.targetX - hr.x;
        const distDepth = Math.abs(soc.targetDepth - hr.depthT);
        if (Math.abs(dx) < 16 && distDepth < 0.04) {
          soc.phase = 'ready';
          hr.facing = soc.faceDir;
          hr.targetGait = 0;
          hr.gaitMode = 'idle';
        } else {
          if (Math.abs(dx) > 6) hr.facing = dx >= 0 ? 1 : -1;
          hr.targetGait = GAIT_VALUES.walk;
          hr.gaitMode = 'walk';
          hr.depthT = damp(hr.depthT, soc.targetDepth, 1.9, dt);
          // Safety abort if taking too long
          soc.approachElapsed = (soc.approachElapsed || 0) + dt;
          if (soc.approachElapsed > 7) {
            this._cancelSocial(hr);
            return false;
          }
        }
        return true;
      }

      if (soc.phase === 'ready') {
        hr.facing = soc.faceDir;
        hr.targetGait = 0;
        hr.gaitMode = 'idle';
        hr.x = damp(hr.x, soc.targetX, 3.5, dt);
        hr.depthT = damp(hr.depthT, soc.targetDepth, 3.0, dt);

        if (partner.social && (partner.social.phase === 'ready' || partner.social.phase === 'active')) {
          soc.phase = 'active';
          partner.social.phase = 'active';
        } else {
          soc.waitElapsed = (soc.waitElapsed || 0) + dt;
          if (soc.waitElapsed > 5) {
            this._cancelSocial(hr);
            return false;
          }
        }
        return true;
      }

      // 'active' greeting or nuzzling moment!
      hr.facing = soc.faceDir;
      hr.targetGait = 0;
      hr.gaitMode = 'idle';
      hr.x = damp(hr.x, soc.targetX, 4.0, dt);
      soc.timer -= dt;

      // Spawn warm friendly heart/sparkle between the two horses!
      if (!soc.heartSpawned && soc.timer < 2.6 && hr.config.id < partner.config.id) {
        soc.heartSpawned = true;
        const muzA = this.getHorseMuzzleWorld(hr);
        const muzB = this.getHorseMuzzleWorld(partner);
        const midX = (muzA.x + muzB.x) * 0.5;
        const midY = (muzA.y + muzB.y) * 0.5 - 16;
        this.particles.spawnHearts(midX, midY, soc.kind === 'nuzzle' ? 4 : 3);
        this.particles.spawnSparkles(midX, midY + 8, 4, '#ffe9a8');
        hr.tailSwishBoost = 0.22;
        partner.tailSwishBoost = 0.22;
      }

      if (soc.timer <= 0) {
        hr.social = null;
        hr.aiTimer = 2.5 + Math.random() * 4;
        return false;
      }
      return true;
    }

    // ==================== Main Update Loop ====================

    update(dt, time, pointer, sceneryState, theme) {
      const bounds = this.scenery.getPastureBounds();
      const margin = 82;

      // Occasionally spark cozy herd social moments between pairs
      this._tryInitiateSocialInteractions(sceneryState);

      for (let i = 0; i < this.horses.length; i++) {
        const hr = this.horses[i];

        if (hr.userLockTimer > 0) hr.userLockTimer = Math.max(0, hr.userLockTimer - dt);
        if (hr.hoofDustCooldown > 0) hr.hoofDustCooldown = Math.max(0, hr.hoofDustCooldown - dt);
        if (hr.socialCooldown > 0) hr.socialCooldown = Math.max(0, hr.socialCooldown - dt);
        if (hr.petTimer > 0) hr.petTimer = Math.max(0, hr.petTimer - dt);

        hr.petAmount = damp(hr.petAmount, hr.petTimer > 0 ? 1 : 0, 5.5, dt);
        hr.tailSwishBoost = damp(hr.tailSwishBoost, 0, 2.8, dt);

        // Blinking & ear twitches
        hr.blinkTimer -= dt;
        if (hr.blinkTimer <= 0) {
          hr.blinkTimer = 2.6 + Math.random() * 4.2;
          hr.blinkPhase = 1.0;
        }
        if (hr.blinkPhase > 0) {
          hr.blinkPhase = Math.max(0, hr.blinkPhase - dt * 5.2);
          hr.blinkAmount = Math.sin(hr.blinkPhase * Math.PI);
        } else {
          hr.blinkAmount = 0;
        }

        hr.earTimer -= dt;
        if (hr.earTimer <= 0) {
          hr.earTimer = 2.2 + Math.random() * 4.5;
          hr.earTarget = (Math.random() - 0.5) * 0.34;
        }
        hr.earTwitch = damp(hr.earTwitch, hr.earTarget || 0, 6, dt);

        // Priority 1: Treats (highest priority!)
        const treatHandled = this._updateTreatBehavior(hr, dt, pointer);

        // Priority 2: User manual move target (click meadow)
        let socialHandled = false;
        if (!treatHandled && hr.moveTarget) {
          const dx = hr.moveTarget.x - hr.x;
          const dy = hr.moveTarget.y - hr.y;
          const dist = Math.hypot(dx, dy);

          if (dist < 26) {
            hr.moveTarget = null;
            hr.gaitMode = 'idle';
            hr.targetGait = 0;
            hr.aiTimer = 4 + Math.random() * 5;
          } else {
            if (Math.abs(dx) > 10) hr.facing = dx >= 0 ? 1 : -1;
            const desiredGait = dist > 260 ? 'trot' : 'walk';
            hr.gaitMode = desiredGait;
            hr.targetGait = GAIT_VALUES[desiredGait];
            hr.targetGraze = 0;
            const targetDepth = clamp(
              (hr.moveTarget.y - bounds.top) / Math.max(1, bounds.bottom - bounds.top),
              0.05,
              0.96
            );
            hr.depthT = damp(hr.depthT, targetDepth, 1.6, dt);
          }
        } else if (!treatHandled && hr.social) {
          // Priority 3: Horse-to-horse social interaction!
          socialHandled = this._updateSocialBehavior(hr, dt);
        } else if (!treatHandled && sceneryState.autonomousHerd && hr.userLockTimer <= 0) {
          // Priority 4: Peaceful autonomous pasture wandering/grazing
          hr.aiTimer -= dt;
          if (hr.aiTimer <= 0) {
            this._pickAutonomousBehavior(hr);
          }
          hr.depthT = damp(hr.depthT, hr.targetDepthT, 0.45, dt);
        }

        // Smooth gait & posture interpolation (stop crisply when starting to bite a treat!)
        const gaitDampLambda = hr.eatStage ? 9.5 : 2.7;
        hr.gaitValue = damp(hr.gaitValue, hr.targetGait, gaitDampLambda, dt);
        if (hr.gaitValue > 0.08) hr.targetGraze = 0;

        hr.grazeAmount = damp(hr.grazeAmount, hr.eatStage ? 0 : hr.targetGraze, 2.6, dt);
        hr.eatReachAmount = damp(hr.eatReachAmount, hr.eatStage === 'bite' ? 1 : 0, 6.2, dt);
        hr.eatChewAmount = damp(hr.eatChewAmount, hr.eatStage === 'chew' ? 1 : 0, 4.8, dt);

        const isActiveGreet = !!(hr.social && hr.social.phase === 'active' && hr.social.kind === 'greet');
        const isActiveNuzzle = !!(hr.social && hr.social.phase === 'active' && hr.social.kind === 'nuzzle');
        hr.socialGreetAmount = damp(hr.socialGreetAmount, isActiveGreet ? 1 : 0, 4.0, dt);
        hr.socialNuzzleAmount = damp(hr.socialNuzzleAmount, isActiveNuzzle ? 1 : 0, 3.8, dt);

        // Advance locomotion & stride phase smoothly
        const { freq, speed } = getGaitKinematicsSpeed(hr.gaitValue);
        if (hr.gaitValue > 0.015) {
          hr.phase = wrap01(hr.phase + freq * dt);
          hr.x += hr.facing * speed * hr.scale * dt;
        }

        // Gentle meadow edge turnarounds
        if (hr.x < margin && hr.facing < 0) {
          hr.x = margin;
          hr.facing = 1;
          if (hr.moveTarget && hr.moveTarget.x < margin) hr.moveTarget = null;
        } else if (hr.x > this.width - margin && hr.facing > 0) {
          hr.x = this.width - margin;
          hr.facing = -1;
          if (hr.moveTarget && hr.moveTarget.x > this.width - margin) hr.moveTarget = null;
        }

        hr.y = lerp(bounds.top, bounds.bottom, hr.depthT);
        this._updateScale(hr);

        // ---- Expressive Face Turn & Cursor Awareness ----
        let desiredFaceTurn = 0.22;
        let desiredLookPitch = 0;

        if (hr.eatStage === 'bite') {
          // Focused nicely on the treat (slight 3/4 so face stays visible without twisting away from carrot!)
          desiredFaceTurn = 0.34;
        } else if (hr.eatStage === 'chew') {
          // Lifted head happily chewing — turns warmly toward you!
          desiredFaceTurn = 0.88;
        } else if (isActiveGreet || isActiveNuzzle) {
          // Turned warmly toward friend while staying gently 3/4 readable
          desiredFaceTurn = 0.36;
        } else if (hr.petTimer > 0) {
          desiredFaceTurn = 0.92;
          desiredLookPitch = -0.05;
        } else if (hr.gaitValue < 0.12 && hr.grazeAmount < 0.3) {
          desiredFaceTurn = 0.72;
        } else if (hr.gaitValue < 0.45) {
          desiredFaceTurn = 0.34;
        } else if (hr.gaitValue < 0.8) {
          desiredFaceTurn = 0.24;
        } else {
          desiredFaceTurn = 0.18;
        }

        // Curious glance toward cursor / hovered horse / held treat (unless focused on biting or socializing)
        if (pointer.active && hr.grazeAmount < 0.4 && hr.eatStage !== 'bite' && !isActiveGreet && !isActiveNuzzle) {
          const headX = hr.x + hr.facing * 58 * hr.scale;
          const headY = hr.y - 125 * hr.scale;
          const distCursor = Math.hypot(pointer.x - headX, pointer.y - headY);
          const interestRadius = this.treats.modeActive ? 420 : 230;
          if (distCursor < interestRadius) {
            const closeness = 1 - distCursor / interestRadius;
            desiredFaceTurn = Math.max(desiredFaceTurn, lerp(0.45, 0.94, closeness));
            desiredLookPitch = clamp(((pointer.y - headY) / 220) * closeness, -0.26, 0.32);
          }
        }

        if (hr.config.id === this.selectedHorseId && hr.grazeAmount < 0.3 && hr.eatStage !== 'bite') {
          desiredFaceTurn = Math.max(desiredFaceTurn, 0.62);
        }

        hr.faceTurn = damp(hr.faceTurn, desiredFaceTurn, 3.8, dt);
        hr.lookPitch = damp(hr.lookPitch, desiredLookPitch, 4.2, dt);

        // Compute biomechanical skeleton pose
        hr.pose = P.HorseKinematics.computeHorsePose(hr, time);

        // Hoof dust/grass/snow puffs during trot & gallop
        if (hr.pose.footGroundStrikes.length > 0 && hr.hoofDustCooldown <= 0) {
          const strike = hr.pose.footGroundStrikes[0];
          const wx = hr.x + strike.x * hr.scale * hr.facing;
          const wy = hr.y + strike.y * hr.scale;
          this.particles.spawnHoofPuff(wx, wy, hr.facing, strike.intensity, !!theme.snowCap);
          hr.hoofDustCooldown = hr.gaitValue > 0.78 ? 0.09 : 0.16;
        }
      }
    }

    _updateTreatBehavior(hr, dt, pointer) {
      // ---- Active Two-Stage Eating Sequence ('bite' -> 'chew') ----
      if (hr.eatStage) {
        hr.eatStageTimer -= dt;
        hr.chewPhase += dt * (hr.eatStage === 'bite' ? 3.4 : 2.7);
        hr.targetGait = 0;
        hr.gaitMode = 'idle';
        hr.targetGraze = 0;

        if (hr.eatStage === 'bite') {
          // Gently keep exact eating distance aligned to a dropped treat so muzzle meets it perfectly!
          if (hr.eatingTreatId) {
            const tr = this.treats.droppedTreats.find((t) => t.id === hr.eatingTreatId);
            if (tr) {
              const idealX = tr.x - hr.facing * 88 * hr.scale;
              hr.x = damp(hr.x, idealX, 6.5, dt);
              hr.eatTargetLocalX = clamp(((tr.x - hr.x) / hr.scale) * hr.facing, 76, 102);
              hr.eatTargetLocalY = -8;
              const prog = clamp(1 - hr.eatStageTimer / Math.max(0.1, hr.eatStageDuration), 0, 1);
              tr.eatenProgress = prog;
            }
          }

          // Crisp crumbs while taking bites!
          if (Math.random() < dt * 5.2) {
            const muz = this.getHorseMuzzleWorld(hr);
            this.particles.spawnCrumbs(muz.x, muz.y + 3, hr.eatingType);
          }

          if (hr.eatStageTimer <= 0) {
            // Treat finished -> consume dropped treat & transition to lifted happy chewing!
            if (hr.eatingTreatId) {
              const tr = this.treats.droppedTreats.find((t) => t.id === hr.eatingTreatId);
              if (tr) tr.consumed = true;
            }
            hr.eatingTreatId = null;
            hr.eatingHandTreat = false;
            hr.eatStage = 'chew';
            hr.eatStageDuration = 1.45;
            hr.eatStageTimer = 1.45;
            hr.tailSwishBoost = 0.25;
            const muz = this.getHorseMuzzleWorld(hr);
            this.particles.spawnHearts(muz.x, muz.y - 24 * hr.scale, 4);
            this.particles.spawnSparkles(muz.x, muz.y - 10 * hr.scale, 5, '#ffe99e');
          }
          return true;
        }

        // Stage B: 'chew' — head comfortably raised, happy eyes, warm gentle chewing!
        if (Math.random() < dt * 2.2) {
          const muz = this.getHorseMuzzleWorld(hr);
          this.particles.spawnCrumbs(muz.x, muz.y + 3, hr.eatingType);
        }

        if (hr.eatStageTimer <= 0) {
          hr.eatStage = null;
          hr.aiTimer = 3.5 + Math.random() * 4;
          const muz = this.getHorseMuzzleWorld(hr);
          this.particles.spawnHearts(muz.x, muz.y - 28 * hr.scale, 3);
        }
        return true;
      }

      // 1. Hand-held cursor treat!
      if (this.treats.modeActive && pointer.active && this.treats.handCooldown <= 0) {
        const bounds = this.scenery.getPastureBounds();
        const muz = this.getHorseMuzzleWorld(hr);
        const distMuzzle = Math.hypot(pointer.x - muz.x, pointer.y - muz.y);
        const distBody = Math.hypot(pointer.x - hr.x, pointer.y - (hr.y - 80 * hr.scale));

        if (distMuzzle < 48 * hr.scale) {
          const localX = clamp(((pointer.x - hr.x) / hr.scale) * hr.facing, 74, 102);
          const localY = clamp((pointer.y - hr.y) / hr.scale, -138, -28);
          this.startEatingTreat(hr, this.treats.selectedType, {
            isHand: true,
            localX,
            localY,
          });
          this.treats.handCooldown = 1.7;
          this.particles.spawnSparkles(pointer.x, pointer.y, 7, '#ffeb9e');
          return true;
        }

        if (distBody < 380 && pointer.y > bounds.top - 170) {
          this._cancelSocial(hr);
          const dx = pointer.x - hr.x;
          if (Math.abs(dx) > 22) hr.facing = dx >= 0 ? 1 : -1;
          const stopDist = 82 * hr.scale;
          if (Math.abs(dx) > stopDist) {
            hr.targetGait = Math.abs(dx) > 220 ? GAIT_VALUES.trot : GAIT_VALUES.walk;
            hr.gaitMode = Math.abs(dx) > 220 ? 'trot' : 'walk';
          } else {
            hr.targetGait = 0;
            hr.gaitMode = 'idle';
          }
          hr.targetGraze = 0;
          return true;
        }
      }

      // 2. Dropped meadow treats!
      let bestTreat = null;
      let bestDist = Infinity;
      for (let i = 0; i < this.treats.droppedTreats.length; i++) {
        const tr = this.treats.droppedTreats[i];
        if (tr.consumed) continue;
        if (tr.claimedBy && tr.claimedBy !== hr.config.id) continue;
        const d = Math.hypot(tr.x - hr.x, tr.y - hr.y);
        if (d < 540 && d < bestDist) {
          bestDist = d;
          bestTreat = tr;
        }
      }

      if (bestTreat) {
        this._cancelSocial(hr);
        const bounds = this.scenery.getPastureBounds();
        const dx = bestTreat.x - hr.x;
        const standDir = dx >= 0 ? 1 : -1;
        const standOffset = 88 * hr.scale;
        const desiredStopX = bestTreat.x - standDir * standOffset;
        const remX = desiredStopX - hr.x;
        const remY = bestTreat.y - hr.y;

        if (Math.abs(dx) > 14) hr.facing = standDir;

        if (Math.abs(remX) < 22 * hr.scale && Math.abs(remY) < 26) {
          bestTreat.claimedBy = hr.config.id;
          hr.facing = standDir;
          this.startEatingTreat(hr, bestTreat.type, {
            treatId: bestTreat.id,
            localX: clamp(((bestTreat.x - hr.x) / hr.scale) * hr.facing, 76, 102),
            localY: -8,
          });
          this.particles.spawnSparkles(bestTreat.x, bestTreat.y - 6, 5, '#ffe89e');
          return true;
        }

        const distToStop = Math.hypot(remX, remY);
        // Smooth deceleration into walk before arriving so horse never overshoots the treat!
        hr.targetGait = distToStop > 210 ? GAIT_VALUES.trot : GAIT_VALUES.walk;
        hr.gaitMode = distToStop > 210 ? 'trot' : 'walk';
        hr.targetGraze = 0;

        const targetDepth = clamp(
          (bestTreat.y - bounds.top) / Math.max(1, bounds.bottom - bounds.top),
          0.06,
          0.95
        );
        hr.depthT = damp(hr.depthT, targetDepth, 2.0, dt);
        return true;
      }

      return false;
    }

    _pickAutonomousBehavior(hr) {
      const r = Math.random();
      if (r < 0.34) {
        hr.gaitMode = 'walk';
        hr.targetGait = GAIT_VALUES.walk;
        hr.targetGraze = 0;
        if (Math.random() < 0.35) hr.facing *= -1;
        hr.targetDepthT = clamp(hr.depthT + (Math.random() - 0.5) * 0.22, 0.12, 0.92);
        hr.aiTimer = 5 + Math.random() * 8;
      } else if (r < 0.62) {
        hr.gaitMode = 'idle';
        hr.targetGait = 0;
        hr.targetGraze = 1;
        hr.aiTimer = 5 + Math.random() * 7;
      } else if (r < 0.84) {
        hr.gaitMode = 'idle';
        hr.targetGait = 0;
        hr.targetGraze = 0;
        hr.aiTimer = 4 + Math.random() * 5;
      } else if (r < 0.96) {
        hr.gaitMode = 'trot';
        hr.targetGait = GAIT_VALUES.trot;
        hr.targetGraze = 0;
        hr.aiTimer = 3.5 + Math.random() * 4.5;
        this._maybeInspireCompanionRun(hr, 'trot');
      } else {
        hr.gaitMode = 'gallop';
        hr.targetGait = GAIT_VALUES.gallop;
        hr.targetGraze = 0;
        hr.aiTimer = 2.6 + Math.random() * 2.4;
        this._maybeInspireCompanionRun(hr, 'gallop');
      }
    }

    draw(ctx, theme, time) {
      const sorted = this.horses.slice().sort((a, b) => a.y - b.y);
      for (let i = 0; i < sorted.length; i++) {
        const hr = sorted[i];
        if (!hr.pose) continue;
        const isSel = hr.config.id === this.selectedHorseId;
        const isHov = hr.config.id === this.hoveredHorseId;

        P.HorseRenderer.drawHorse(ctx, hr, hr.pose, theme, time, isSel, isHov);

        // Draw a shrinking hand-fed treat right at the horse's muzzle while taking bites!
        if (hr.eatStage === 'bite' && hr.eatingHandTreat) {
          const muz = this.getHorseMuzzleWorld(hr);
          const remFrac = clamp(hr.eatStageTimer / Math.max(0.1, hr.eatStageDuration), 0.18, 1);
          this.treats.drawTreatGraphic(
            ctx,
            hr.eatingType,
            muz.x + hr.facing * 6 * hr.scale,
            muz.y + 4 * hr.scale,
            remFrac * hr.scale * 1.05,
            time,
            true
          );
        }

        // Subtle, clean non-interactive name badge above selected or hovered horse
        if ((isSel || isHov) && !this.treats.modeActive) {
          this._drawHorseNameTag(ctx, hr, isSel);
        }
      }
    }

    _drawHorseNameTag(ctx, hr, isSelected) {
      const anchor = this.getHorseAnchorAbove(hr);
      const name = hr.config.name || 'Horse';
      ctx.save();
      ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
      const textW = ctx.measureText(name).width;
      const padX = 10;
      const boxW = textW + padX * 2 + 12;
      const boxH = 22;
      const bx = clamp(anchor.x - boxW * 0.5, 10, this.width - boxW - 10);
      const by = clamp(anchor.y - boxH + 4, 10, this.height - 96);

      ctx.fillStyle = isSelected ? 'rgba(24, 20, 18, 0.74)' : 'rgba(24, 20, 18, 0.52)';
      ctx.strokeStyle = isSelected ? 'rgba(230, 169, 107, 0.7)' : 'rgba(255, 245, 232, 0.18)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(bx, by, boxW, boxH, 999);
      else ctx.rect(bx, by, boxW, boxH);
      ctx.fill();
      ctx.stroke();

      // Coat color dot
      ctx.fillStyle = hr.config.coat;
      ctx.beginPath();
      ctx.arc(bx + 11, by + boxH * 0.5, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = '#f9f4ee';
      ctx.textBaseline = 'middle';
      ctx.fillText(name, bx + 20, by + boxH * 0.5 + 0.5);
      ctx.restore();
    }
  }

  P.HerdManager = HerdManager;
})();
