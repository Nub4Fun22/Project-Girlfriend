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
    constructor(scenery, particles, treats, wildlife) {
      this.scenery = scenery;
      this.particles = particles;
      this.treats = treats;
      this.wildlife = wildlife || null;
      this.onBondChanged = null;
      this.horses = [];
      this.selectedHorseId = null;
      this.pairedHorseId = null;
      this.hoveredHorseId = null;
      this.width = 1920;
      this.height = 1080;
    }

    isSpecialLovePair(a, b) {
      if (!a || !b || a === b) return false;
      const na = String(a.config.name || '').trim().toLowerCase();
      const nb = String(b.config.name || '').trim().toLowerCase();
      const isAna = (n) => n === 'ana' || n === 'bubu';
      const isSeby = (n) => n === 'seby' || n === 'dudu';
      return (isAna(na) && isSeby(nb)) || (isSeby(na) && isAna(nb));
    }

    addBond(horse, delta) {
      if (!horse || !horse.config) return;
      const cur = typeof horse.config.bond === 'number' ? horse.config.bond : 15;
      horse.config.bond = clamp(cur + delta, 0, 100);
      if (this.onBondChanged) this.onBondChanged(horse);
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

      for (let i = 0; i < this.horses.length; i++) {
        const hr = this.horses[i];
        if (hr.social && !this.getHorseById(hr.social.partnerId)) {
          hr.social = null;
        }
      }

      if (this.selectedHorseId && !this.getHorseById(this.selectedHorseId)) {
        this.selectedHorseId = this.pairedHorseId && this.getHorseById(this.pairedHorseId)
          ? this.pairedHorseId
          : null;
        this.pairedHorseId = null;
      }
      if (this.pairedHorseId && !this.getHorseById(this.pairedHorseId)) {
        this.pairedHorseId = null;
      }
      if (this.pairedHorseId && this.pairedHorseId === this.selectedHorseId) {
        this.pairedHorseId = null;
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

        // Two-stage eating state ('bite' -> 'chew')
        eatStage: null,
        eatStageTimer: 0,
        eatStageDuration: 1.5,
        eatReachAmount: 0,
        eatChewAmount: 0,
        chewPhase: 0,
        eatTargetLocalX: 88,
        eatTargetLocalY: -10,
        eatingTreatId: null,
        eatingType: 'carrot',
        eatingHandTreat: false,

        // Petting state
        petAmount: 0,
        petTimer: 0,

        // Beta extras: Golden Carrot sparkle aura, kiss blushing, butterfly curiosity, cursor eye tracking
        goldenAuraTimer: 0,
        magicSparkleCooldown: 0,
        isKissing: false,
        hasButterflyOnNose: false,
        cursorLocalDirX: 0,
        cursorLocalDirY: 0,
        bondPranceTimer: 0,

        // Social herd interactions ('greet' | 'nuzzle' | 'grazeTogether' | 'playBow' | 'chase' | 'race' | 'kiss' | 'playRun')
        social: null,
        socialCooldown: 4 + index * 2.5,
        socialGreetAmount: 0,
        socialNuzzleAmount: 0,
        socialPlayAmount: 0,
        socialPlayPhase: 0,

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

    getPairedHorse() {
      return this.pairedHorseId ? this.getHorseById(this.pairedHorseId) : null;
    }

    getSelectedPair() {
      const a = this.getSelectedHorse();
      const b = this.getPairedHorse();
      if (a && b && a !== b) return [a, b];
      return null;
    }

    clearSelection() {
      this.selectedHorseId = null;
      this.pairedHorseId = null;
    }

    selectSingleHorse(horse) {
      this.selectedHorseId = horse ? horse.config.id : null;
      this.pairedHorseId = null;
    }

    pairWithHorse(horse) {
      if (!horse || !this.selectedHorseId || horse.config.id === this.selectedHorseId) {
        return false;
      }
      this.pairedHorseId = horse.config.id;
      return true;
    }

    findNearestCompanion(horse) {
      if (!horse) return null;
      let best = null;
      let bestD = Infinity;
      for (let i = 0; i < this.horses.length; i++) {
        const other = this.horses[i];
        if (other === horse) continue;
        const d = Math.hypot(other.x - horse.x, other.y - horse.y);
        if (d < bestD) {
          bestD = d;
          best = other;
        }
      }
      return best;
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
      this.addBond(horse, 8);
      const bond = horse.config.bond || 0;
      if (bond >= 70 && horse.gaitValue < 0.2 && !horse.eatStage && !horse.social) {
        // Deeply bonded horses do an adorable brief joyful prance when petted!
        horse.bondPranceTimer = 1.4;
        horse.socialPlayPhase = 0;
      }
      const muz = this.getHorseMuzzleWorld(horse);
      const secret = P.HorseRenderer.getNameSecret(horse.config.name);
      const isShort = secret === 'hedgehog' || secret === 'pig';
      const neckX = horse.x + horse.facing * (isShort ? 22 : 32) * horse.scale;
      const neckY = horse.y - (isShort ? 78 : 122) * horse.scale;
      this.particles.spawnHearts((muz.x + neckX) * 0.5, neckY - 8, bond >= 60 ? 7 : 5);
      this.particles.spawnSparkles(neckX, neckY, bond >= 60 ? 8 : 6, '#ffe89c');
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

    callPairTo(horseA, horseB, worldX, worldY) {
      if (!horseA || !horseB) return;
      const bounds = this.scenery.getPastureBounds();
      const yA = clamp(worldY - 18, bounds.top, bounds.bottom - 10);
      const yB = clamp(worldY + 18, bounds.top + 10, bounds.bottom);
      const xA = clamp(worldX - 48, 95, this.width - 150);
      const xB = clamp(worldX + 48, 150, this.width - 95);
      this.callHorseTo(horseA, xA, yA);
      this.callHorseTo(horseB, xB, yB);
    }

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

      horse.eatTargetLocalX = opts.localX !== undefined ? opts.localX : 88;
      horse.eatTargetLocalY = opts.localY !== undefined ? opts.localY : -10;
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
      const secret = P.HorseRenderer.getNameSecret(horse.config.name);
      if (secret === 'hedgehog') {
        const drop = (horse.grazeAmount || 0) * 10 + (horse.eatReachAmount || 0) * 8;
        return {
          x: horse.x + 61 * horse.scale * horse.facing,
          y: horse.y + (-44 + drop) * horse.scale,
        };
      }
      if (secret === 'pig') {
        const drop = (horse.grazeAmount || 0) * 10 + (horse.eatReachAmount || 0) * 8;
        return {
          x: horse.x + 60 * horse.scale * horse.facing,
          y: horse.y + (-46 + drop) * horse.scale,
        };
      }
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
      const secret = P.HorseRenderer.getNameSecret(horse.config.name);
      if (secret === 'hedgehog') {
        return { x: horse.x + horse.facing * 4 * horse.scale, y: horse.y - 96 * horse.scale };
      }
      if (secret === 'pig') {
        return { x: horse.x + horse.facing * 6 * horse.scale, y: horse.y - 96 * horse.scale };
      }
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

    // ==================== Horse-to-Horse Social Interactions (6 Types!) ====================

    /**
     * Triggers any of the 6 rich pair interactions between two horses on demand or autonomously:
     *   'greet'         — Nose-to-nose sniff & warm greeting
     *   'nuzzle'        — Cozy mutual neck nuzzle / grooming
     *   'grazeTogether' — Peaceful side-by-side grazing
     *   'playBow'       — Alternating joyful prance & proud foreleg paw
     *   'chase'         — Playful tag across the meadow (swapping leader/chaser!)
     *   'race'          — Synchronized neck-and-neck meadow gallop!
     */
    triggerPairInteraction(a, b, kind, isUserTriggered) {
      if (!a || !b || a === b) return false;
      this._cancelSocial(a);
      this._cancelSocial(b);

      a.moveTarget = null;
      b.moveTarget = null;
      a.targetGraze = 0;
      b.targetGraze = 0;
      a.eatStage = null;
      b.eatStage = null;

      const lockTime = isUserTriggered ? 18 : 0;
      a.userLockTimer = Math.max(a.userLockTimer, lockTime);
      b.userLockTimer = Math.max(b.userLockTimer, lockTime);

      const cooldown = isUserTriggered ? 10 : 14 + Math.random() * 10;
      a.socialCooldown = cooldown;
      b.socialCooldown = cooldown;

      const leftHorse = a.x <= b.x ? a : b;
      const rightHorse = a.x <= b.x ? b : a;
      const avgScale = (leftHorse.scale + rightHorse.scale) * 0.5;
      const midX = clamp((a.x + b.x) * 0.5, 210, this.width - 210);
      const sharedDepth = clamp((a.depthT + b.depthT) * 0.5, 0.2, 0.84);

      if (kind === 'kiss') {
        // Special Ana/Bubu & Seby/Dudu Kiss! Approaches nose-to-nose, blushes, kisses & writes "I Love You" in the sky!
        const secL = P.HorseRenderer.getNameSecret(leftHorse.config.name);
        const secR = P.HorseRenderer.getNameSecret(rightHorse.config.name);
        const bothShort = (secL === 'hedgehog' || secL === 'pig') && (secR === 'hedgehog' || secR === 'pig');
        const halfGap = (bothShort ? 66 : 102) * avgScale;
        const dur = 5.2;
        leftHorse.social = {
          kind: 'kiss',
          partnerId: rightHorse.config.id,
          phase: 'approach',
          targetX: midX - halfGap,
          targetDepth: sharedDepth - 0.015,
          faceDir: 1,
          timer: dur,
          heartSpawned: false,
          skyTriggered: false,
          userInitiated: !!isUserTriggered,
        };
        rightHorse.social = {
          kind: 'kiss',
          partnerId: leftHorse.config.id,
          phase: 'approach',
          targetX: midX + halfGap,
          targetDepth: sharedDepth + 0.015,
          faceDir: -1,
          timer: dur,
          heartSpawned: false,
          skyTriggered: false,
          userInitiated: !!isUserTriggered,
        };
        return true;
      }

      if (kind === 'greet') {
        const halfGap = 105 * avgScale;
        const dur = 3.8;
        leftHorse.social = {
          kind: 'greet',
          partnerId: rightHorse.config.id,
          phase: 'approach',
          targetX: midX - halfGap,
          targetDepth: sharedDepth - 0.015,
          faceDir: 1,
          timer: dur,
          heartSpawned: false,
          userInitiated: !!isUserTriggered,
        };
        rightHorse.social = {
          kind: 'greet',
          partnerId: leftHorse.config.id,
          phase: 'approach',
          targetX: midX + halfGap,
          targetDepth: sharedDepth + 0.015,
          faceDir: -1,
          timer: dur,
          heartSpawned: false,
          userInitiated: !!isUserTriggered,
        };
        return true;
      }

      if (kind === 'nuzzle') {
        const halfGap = 62 * avgScale;
        const dur = 4.4;
        leftHorse.social = {
          kind: 'nuzzle',
          partnerId: rightHorse.config.id,
          phase: 'approach',
          targetX: midX - halfGap,
          targetDepth: sharedDepth - 0.025,
          faceDir: 1,
          timer: dur,
          heartSpawned: false,
          userInitiated: !!isUserTriggered,
        };
        rightHorse.social = {
          kind: 'nuzzle',
          partnerId: leftHorse.config.id,
          phase: 'approach',
          targetX: midX + halfGap,
          targetDepth: sharedDepth + 0.025,
          faceDir: -1,
          timer: dur,
          heartSpawned: false,
          userInitiated: !!isUserTriggered,
        };
        return true;
      }

      if (kind === 'grazeTogether') {
        const dur = 6.2;
        const faceDir = midX < this.width * 0.5 ? 1 : -1;
        leftHorse.social = {
          kind: 'grazeTogether',
          partnerId: rightHorse.config.id,
          phase: 'approach',
          targetX: midX - 96 * avgScale,
          targetDepth: clamp(sharedDepth - 0.07, 0.14, 0.78),
          faceDir,
          timer: dur,
          heartSpawned: false,
          userInitiated: !!isUserTriggered,
        };
        rightHorse.social = {
          kind: 'grazeTogether',
          partnerId: leftHorse.config.id,
          phase: 'approach',
          targetX: midX + 96 * avgScale,
          targetDepth: clamp(sharedDepth + 0.07, 0.24, 0.88),
          faceDir: -faceDir, // gently angled toward a shared clover patch
          timer: dur,
          heartSpawned: false,
          userInitiated: !!isUserTriggered,
        };
        return true;
      }

      if (kind === 'playBow') {
        const halfGap = 124 * avgScale;
        const dur = 4.6;
        leftHorse.socialPlayPhase = 0;
        rightHorse.socialPlayPhase = Math.PI; // alternating playful prances!
        leftHorse.social = {
          kind: 'playBow',
          partnerId: rightHorse.config.id,
          phase: 'approach',
          targetX: midX - halfGap,
          targetDepth: sharedDepth - 0.02,
          faceDir: 1,
          timer: dur,
          sparkleTimer: 0.4,
          userInitiated: !!isUserTriggered,
        };
        rightHorse.social = {
          kind: 'playBow',
          partnerId: leftHorse.config.id,
          phase: 'approach',
          targetX: midX + halfGap,
          targetDepth: sharedDepth + 0.02,
          faceDir: -1,
          timer: dur,
          sparkleTimer: 0.9,
          userInitiated: !!isUserTriggered,
        };
        return true;
      }

      if (kind === 'chase') {
        // Joyful meadow tag! Leader trots/gallops across while chaser pursues, swapping roles mid-run!
        const runDir = midX < this.width * 0.5 ? 1 : -1;
        const leader = runDir > 0 ? rightHorse : leftHorse;
        const chaser = runDir > 0 ? leftHorse : rightHorse;
        const dur = 6.5;

        leader.facing = runDir;
        chaser.facing = runDir;

        leader.social = {
          kind: 'chase',
          role: 'leader',
          partnerId: chaser.config.id,
          phase: 'active',
          runDir,
          timer: dur,
          swapped: false,
          targetDepth: clamp(sharedDepth - 0.06, 0.16, 0.8),
          userInitiated: !!isUserTriggered,
        };
        chaser.social = {
          kind: 'chase',
          role: 'chaser',
          partnerId: leader.config.id,
          phase: 'active',
          runDir,
          timer: dur,
          swapped: false,
          targetDepth: clamp(sharedDepth + 0.07, 0.24, 0.88),
          userInitiated: !!isUserTriggered,
        };

        this.particles.spawnSparkles(leader.x, leader.y - 105 * leader.scale, 5, '#ffe89e');
        this.particles.spawnSparkles(chaser.x, chaser.y - 105 * chaser.scale, 5, '#ffd4e0');
        return true;
      }

      if (kind === 'race') {
        // Side-by-side neck-and-neck meadow gallop!
        const runDir = midX < this.width * 0.5 ? 1 : -1;
        const startX = clamp(midX, 170, this.width - 170);
        const dur = 5.4;

        a.social = {
          kind: 'race',
          partnerId: b.config.id,
          phase: 'lineup',
          targetX: startX - runDir * 14,
          targetDepth: clamp(sharedDepth - 0.08, 0.16, 0.76),
          faceDir: runDir,
          runDir,
          timer: dur,
          strideSeed: 0,
          sparkled: false,
          userInitiated: !!isUserTriggered,
        };
        b.social = {
          kind: 'race',
          partnerId: a.config.id,
          phase: 'lineup',
          targetX: startX + runDir * 14,
          targetDepth: clamp(sharedDepth + 0.08, 0.28, 0.88),
          faceDir: runDir,
          runDir,
          timer: dur,
          strideSeed: 1.7,
          sparkled: false,
          userInitiated: !!isUserTriggered,
        };
        return true;
      }

      return false;
    }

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
          break;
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

          const dist = Math.hypot(b.x - a.x, b.y - a.y);
          if (dist > 85 && dist < 350 && Math.random() < 0.016) {
            if (this.isSpecialLovePair(a, b) && Math.random() < 0.36) {
              this.triggerPairInteraction(a, b, 'kiss', false);
              return;
            }
            const roll = Math.random();
            let kind = 'greet';
            if (roll < 0.28) kind = 'greet';
            else if (roll < 0.5) kind = 'nuzzle';
            else if (roll < 0.68) kind = 'grazeTogether';
            else if (roll < 0.82) kind = 'playBow';
            else if (roll < 0.92) kind = 'chase';
            else kind = 'race';

            this.triggerPairInteraction(a, b, kind, false);
            return;
          }
        }
      }
    }

    _updateSocialBehavior(hr, dt, time) {
      if (!hr.social) return false;
      const soc = hr.social;
      const partner = this.getHorseById(soc.partnerId);
      if (!partner || partner.eatStage) {
        this._cancelSocial(hr);
        return false;
      }

      // ---- 1. Spontaneous Companion PlayRun ----
      if (soc.kind === 'playRun') {
        soc.timer -= dt;
        if (soc.timer <= 0 || partner.gaitValue < 0.25) {
          hr.social = null;
          hr.gaitMode = 'walk';
          hr.targetGait = GAIT_VALUES.walk;
          hr.aiTimer = 4 + Math.random() * 4;
          return false;
        }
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

      // ---- 2. Playful Meadow Chase (swaps leader & chaser halfway!) ----
      if (soc.kind === 'chase') {
        soc.timer -= dt;
        hr.targetGraze = 0;
        hr.depthT = damp(hr.depthT, soc.targetDepth, 1.4, dt);

        // Swap leader <-> chaser when hitting near edge or halfway through!
        const hitEdge =
          (soc.runDir > 0 && hr.x > this.width - 135) ||
          (soc.runDir < 0 && hr.x < 135);
        if (!soc.swapped && (soc.timer < 3.2 || (soc.role === 'leader' && hitEdge))) {
          soc.swapped = true;
          const nextDir = -soc.runDir;
          soc.runDir = nextDir;
          soc.role = soc.role === 'leader' ? 'chaser' : 'leader';
          if (partner.social && partner.social.kind === 'chase') {
            partner.social.swapped = true;
            partner.social.runDir = nextDir;
            partner.social.role = soc.role === 'leader' ? 'chaser' : 'leader';
          }
        }

        hr.facing = soc.runDir;
        if (soc.role === 'leader') {
          hr.targetGait = 0.86;
          hr.gaitMode = 'gallop';
        } else {
          // Chaser surges energetically to catch up behind leader!
          const idealBehind = partner.x - soc.runDir * 135 * hr.scale;
          const gap = (idealBehind - hr.x) * soc.runDir;
          hr.targetGait = clamp(0.86 + gap * 0.0022, 0.58, 1.0);
          hr.gaitMode = hr.targetGait > 0.8 ? 'gallop' : 'trot';
        }

        if (soc.timer <= 0) {
          if (hr.config.id < partner.config.id) {
            this.particles.spawnHearts((hr.x + partner.x) * 0.5, hr.y - 115 * hr.scale, 3);
          }
          hr.social = null;
          hr.gaitMode = 'walk';
          hr.targetGait = GAIT_VALUES.walk;
          hr.aiTimer = 4 + Math.random() * 4;
          return false;
        }
        return true;
      }

      // ---- 3. Side-by-Side Meadow Race! ----
      if (soc.kind === 'race') {
        if (soc.phase === 'lineup') {
          const dx = soc.targetX - hr.x;
          const dDepth = Math.abs(soc.targetDepth - hr.depthT);
          if (Math.abs(dx) < 28 && dDepth < 0.06) {
            soc.phase = 'ready';
            hr.facing = soc.runDir;
            hr.targetGait = 0;
            hr.gaitMode = 'idle';
          } else {
            if (Math.abs(dx) > 8) hr.facing = dx >= 0 ? 1 : -1;
            hr.targetGait = Math.abs(dx) > 210 ? GAIT_VALUES.trot : GAIT_VALUES.walk;
            hr.gaitMode = Math.abs(dx) > 210 ? 'trot' : 'walk';
            hr.depthT = damp(hr.depthT, soc.targetDepth, 2.2, dt);
            soc.approachElapsed = (soc.approachElapsed || 0) + dt;
            if (soc.approachElapsed > 6) soc.phase = 'ready';
          }
          return true;
        }

        if (soc.phase === 'ready') {
          hr.facing = soc.runDir;
          hr.targetGait = 0;
          hr.gaitMode = 'idle';
          hr.depthT = damp(hr.depthT, soc.targetDepth, 3.0, dt);
          if (partner.social && (partner.social.phase === 'ready' || partner.social.phase === 'active')) {
            soc.phase = 'active';
            partner.social.phase = 'active';
            if (!soc.sparkled) {
              soc.sparkled = true;
              this.particles.spawnSparkles(hr.x, hr.y - 105 * hr.scale, 6, '#ffe99e');
            }
          } else {
            soc.waitElapsed = (soc.waitElapsed || 0) + dt;
            if (soc.waitElapsed > 4.5) {
              soc.phase = 'active';
            }
          }
          return true;
        }

        // 'active' neck-and-neck synchronized gallop!
        soc.timer -= dt;
        // Turn together smoothly if reaching edge of meadow during the race
        if ((soc.runDir > 0 && hr.x > this.width - 120) || (soc.runDir < 0 && hr.x < 120)) {
          soc.runDir = -soc.runDir;
          if (partner.social && partner.social.kind === 'race') {
            partner.social.runDir = soc.runDir;
          }
        }
        hr.facing = soc.runDir;
        hr.depthT = damp(hr.depthT, soc.targetDepth, 2.0, dt);
        // Gentle surging variation so the two horses trade the lead by a nose!
        const leadSurge = Math.sin(time * 2.4 + soc.strideSeed) * 0.08;
        const catchup = clamp(((partner.x - hr.x) * soc.runDir) * 0.0016, -0.1, 0.1);
        hr.targetGait = clamp(0.94 + leadSurge + catchup, 0.82, 1.0);
        hr.gaitMode = 'gallop';
        hr.targetGraze = 0;

        if (soc.timer <= 0) {
          if (hr.config.id < partner.config.id) {
            this.particles.spawnSparkles((hr.x + partner.x) * 0.5, hr.y - 115 * hr.scale, 8, '#ffe99e');
            this.particles.spawnHearts((hr.x + partner.x) * 0.5, hr.y - 125 * hr.scale, 4);
          }
          hr.social = null;
          hr.gaitMode = 'trot';
          hr.targetGait = GAIT_VALUES.trot;
          hr.aiTimer = 2.4;
          return false;
        }
        return true;
      }

      // ---- 4. Stationary Pair Meetings ('greet' | 'nuzzle' | 'grazeTogether' | 'playBow') ----
      if (soc.phase === 'approach') {
        const dx = soc.targetX - hr.x;
        const distDepth = Math.abs(soc.targetDepth - hr.depthT);
        if (Math.abs(dx) < 16 && distDepth < 0.045) {
          soc.phase = 'ready';
          hr.facing = soc.faceDir;
          hr.targetGait = 0;
          hr.gaitMode = 'idle';
        } else {
          if (Math.abs(dx) > 6) hr.facing = dx >= 0 ? 1 : -1;
          const dist = Math.abs(dx);
          hr.targetGait = dist > 260 ? GAIT_VALUES.trot : GAIT_VALUES.walk;
          hr.gaitMode = dist > 260 ? 'trot' : 'walk';
          hr.depthT = damp(hr.depthT, soc.targetDepth, 2.1, dt);
          soc.approachElapsed = (soc.approachElapsed || 0) + dt;
          if (soc.approachElapsed > 9) {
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
        hr.x = damp(hr.x, soc.targetX, 3.8, dt);
        hr.depthT = damp(hr.depthT, soc.targetDepth, 3.2, dt);

        if (partner.social && (partner.social.phase === 'ready' || partner.social.phase === 'active')) {
          soc.phase = 'active';
          partner.social.phase = 'active';
        } else {
          soc.waitElapsed = (soc.waitElapsed || 0) + dt;
          if (soc.waitElapsed > 6) {
            this._cancelSocial(hr);
            return false;
          }
        }
        return true;
      }

      // 'active' social animation!
      hr.facing = soc.faceDir;
      hr.targetGait = 0;
      hr.gaitMode = 'idle';
      hr.x = damp(hr.x, soc.targetX, 4.2, dt);
      hr.depthT = damp(hr.depthT, soc.targetDepth, 3.2, dt);
      soc.timer -= dt;

      if (soc.kind === 'grazeTogether') {
        hr.targetGraze = 1;
        if (!soc.heartSpawned && soc.timer < 4.5 && hr.config.id < partner.config.id) {
          soc.heartSpawned = true;
          this.particles.spawnHearts((hr.x + partner.x) * 0.5, hr.y - 75 * hr.scale, 3);
        }
      } else if (soc.kind === 'playBow') {
        hr.targetGraze = 0;
        hr.socialPlayPhase += dt * 4.2;
        soc.sparkleTimer = (soc.sparkleTimer || 0) - dt;
        if (soc.sparkleTimer <= 0) {
          soc.sparkleTimer = 1.15;
          const muz = this.getHorseMuzzleWorld(hr);
          this.particles.spawnSparkles(muz.x, muz.y - 14 * hr.scale, 4, '#ffe89e');
          hr.tailSwishBoost = 0.28;
        }
      } else if (soc.kind === 'kiss') {
        hr.targetGraze = 0;
        if (!soc.skyTriggered && hr.config.id < partner.config.id) {
          soc.skyTriggered = true;
          this.addBond(hr, 15);
          this.addBond(partner, 15);
          if (this.wildlife) {
            this.wildlife.triggerLoveSkyMessage('I Love You', hr.config.name, partner.config.name);
          }
        }
        // Sweet continuous bursts of pink hearts & sparkles during the kiss!
        soc.kissHeartCooldown = (soc.kissHeartCooldown || 0) - dt;
        if (soc.kissHeartCooldown <= 0 && hr.config.id < partner.config.id) {
          soc.kissHeartCooldown = 0.75;
          const muzA = this.getHorseMuzzleWorld(hr);
          const muzB = this.getHorseMuzzleWorld(partner);
          const midX = (muzA.x + muzB.x) * 0.5;
          const midY = (muzA.y + muzB.y) * 0.5 - 12;
          this.particles.spawnHearts(midX, midY, 5);
          this.particles.spawnSparkles(midX, midY + 4, 5, '#ffb8d0');
          hr.tailSwishBoost = 0.3;
          partner.tailSwishBoost = 0.3;
        }
      } else {
        // 'greet' or 'nuzzle'
        hr.targetGraze = 0;
        if (!soc.heartSpawned && soc.timer < 2.8 && hr.config.id < partner.config.id) {
          soc.heartSpawned = true;
          const muzA = this.getHorseMuzzleWorld(hr);
          const muzB = this.getHorseMuzzleWorld(partner);
          const midX = (muzA.x + muzB.x) * 0.5;
          const midY = (muzA.y + muzB.y) * 0.5 - 16;
          this.particles.spawnHearts(midX, midY, soc.kind === 'nuzzle' ? 4 : 3);
          this.particles.spawnSparkles(midX, midY + 8, 4, '#ffe9a8');
          hr.tailSwishBoost = 0.24;
          partner.tailSwishBoost = 0.24;
        }
      }

      if (soc.timer <= 0) {
        hr.social = null;
        hr.targetGraze = 0;
        hr.aiTimer = 2.5 + Math.random() * 4;
        return false;
      }
      return true;
    }

    // ==================== Main Update Loop ====================

    update(dt, time, pointer, sceneryState, theme) {
      const bounds = this.scenery.getPastureBounds();
      const margin = 82;

      this._tryInitiateSocialInteractions(sceneryState);

      for (let i = 0; i < this.horses.length; i++) {
        const hr = this.horses[i];

        if (hr.userLockTimer > 0) hr.userLockTimer = Math.max(0, hr.userLockTimer - dt);
        if (hr.hoofDustCooldown > 0) hr.hoofDustCooldown = Math.max(0, hr.hoofDustCooldown - dt);
        if (hr.socialCooldown > 0) hr.socialCooldown = Math.max(0, hr.socialCooldown - dt);
        if (hr.petTimer > 0) hr.petTimer = Math.max(0, hr.petTimer - dt);
        if (hr.goldenAuraTimer > 0) hr.goldenAuraTimer = Math.max(0, hr.goldenAuraTimer - dt);
        if (hr.magicSparkleCooldown > 0) hr.magicSparkleCooldown = Math.max(0, hr.magicSparkleCooldown - dt);
        if (hr.bondPranceTimer > 0) {
          hr.bondPranceTimer = Math.max(0, hr.bondPranceTimer - dt);
          hr.socialPlayPhase += dt * 4.5;
        }

        hr.petAmount = damp(hr.petAmount, hr.petTimer > 0 ? 1 : 0, 5.5, dt);
        hr.tailSwishBoost = damp(hr.tailSwishBoost, 0, 2.8, dt);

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

        const treatHandled = this._updateTreatBehavior(hr, dt, pointer);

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
          this._updateSocialBehavior(hr, dt, time);
        } else if (!treatHandled && sceneryState.autonomousHerd && hr.userLockTimer <= 0) {
          hr.aiTimer -= dt;
          if (hr.aiTimer <= 0) {
            this._pickAutonomousBehavior(hr);
          }
          hr.depthT = damp(hr.depthT, hr.targetDepthT, 0.45, dt);
        }

        const gaitDampLambda = hr.eatStage ? 9.5 : 2.9;
        hr.gaitValue = damp(hr.gaitValue, hr.targetGait, gaitDampLambda, dt);
        if (hr.gaitValue > 0.08) hr.targetGraze = 0;

        hr.grazeAmount = damp(hr.grazeAmount, hr.eatStage ? 0 : hr.targetGraze, 2.6, dt);
        hr.eatReachAmount = damp(hr.eatReachAmount, hr.eatStage === 'bite' ? 1 : 0, 6.2, dt);
        hr.eatChewAmount = damp(hr.eatChewAmount, hr.eatStage === 'chew' ? 1 : 0, 4.8, dt);

        const isActiveGreet = !!(hr.social && hr.social.phase === 'active' && hr.social.kind === 'greet');
        const isActiveKiss = !!(hr.social && hr.social.phase === 'active' && hr.social.kind === 'kiss');
        const isActiveNuzzle = !!(hr.social && hr.social.phase === 'active' && hr.social.kind === 'nuzzle');
        const isActivePlay = !!(
          (hr.social && hr.social.phase === 'active' && hr.social.kind === 'playBow') ||
          hr.bondPranceTimer > 0
        );
        hr.isKissing = isActiveKiss;
        hr.socialGreetAmount = damp(hr.socialGreetAmount, isActiveGreet || isActiveKiss ? 1 : 0, 4.0, dt);
        hr.socialNuzzleAmount = damp(hr.socialNuzzleAmount, isActiveNuzzle ? 1 : 0, 3.8, dt);
        hr.socialPlayAmount = damp(hr.socialPlayAmount, isActivePlay ? 1 : 0, 4.6, dt);

        // Hold gently still while a butterfly is perched on the nose!
        if (hr.hasButterflyOnNose && !hr.eatStage && !hr.moveTarget) {
          hr.targetGait = 0;
          hr.gaitMode = 'idle';
        }

        const { freq, speed } = getGaitKinematicsSpeed(hr.gaitValue);
        if (hr.gaitValue > 0.015) {
          hr.phase = wrap01(hr.phase + freq * dt);
          hr.x += hr.facing * speed * hr.scale * dt;
        }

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

        let desiredFaceTurn = 0.22;
        let desiredLookPitch = 0;

        if (hr.eatStage === 'bite') {
          desiredFaceTurn = 0.34;
        } else if (hr.eatStage === 'chew') {
          desiredFaceTurn = 0.88;
        } else if (hr.hasButterflyOnNose) {
          desiredFaceTurn = 0.84;
          desiredLookPitch = 0.16;
        } else if (isActiveGreet || isActiveKiss || isActiveNuzzle || isActivePlay) {
          desiredFaceTurn = 0.38;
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

        // Compute normalized local cursor gaze vector for Long Drive Eyes & bonded curiosity!
        const headWorldX = hr.x + hr.facing * 54 * hr.scale;
        const headWorldY = hr.y - 120 * hr.scale;
        if (pointer.active) {
          const dxP = (pointer.x - headWorldX) * hr.facing;
          const dyP = pointer.y - headWorldY;
          const distP = Math.hypot(dxP, dyP) || 1;
          hr.cursorLocalDirX = damp(hr.cursorLocalDirX, clamp(dxP / Math.max(120, distP), -1, 1), 8, dt);
          hr.cursorLocalDirY = damp(hr.cursorLocalDirY, clamp(dyP / Math.max(120, distP), -1, 1), 8, dt);
        } else {
          hr.cursorLocalDirX = damp(hr.cursorLocalDirX, 0, 4, dt);
          hr.cursorLocalDirY = damp(hr.cursorLocalDirY, 0, 4, dt);
        }

        const bond = hr.config.bond || 0;
        if (
          pointer.active &&
          hr.grazeAmount < 0.4 &&
          hr.eatStage !== 'bite' &&
          !hr.hasButterflyOnNose &&
          !isActiveGreet &&
          !isActiveKiss &&
          !isActiveNuzzle &&
          !isActivePlay
        ) {
          const distCursor = Math.hypot(pointer.x - headWorldX, pointer.y - headWorldY);
          const interestRadius = this.treats.modeActive ? 420 : (bond >= 45 ? 320 : 230);
          if (distCursor < interestRadius) {
            const closeness = 1 - distCursor / interestRadius;
            desiredFaceTurn = Math.max(desiredFaceTurn, lerp(0.45, 0.94, closeness));
            desiredLookPitch = clamp(((pointer.y - headWorldY) / 220) * closeness, -0.26, 0.32);
            // Warmly bonded calm horses gently step toward your cursor in the meadow!
            if (
              bond >= 55 &&
              !this.treats.modeActive &&
              hr.gaitValue < 0.12 &&
              !hr.moveTarget &&
              !hr.social &&
              hr.userLockTimer <= 0 &&
              distCursor > 95 &&
              distCursor < 260 &&
              pointer.y > bounds.top - 60
            ) {
              hr.facing = pointer.x >= hr.x ? 1 : -1;
            }
          }
        }

        if (
          (hr.config.id === this.selectedHorseId || hr.config.id === this.pairedHorseId) &&
          hr.grazeAmount < 0.3 &&
          hr.eatStage !== 'bite' &&
          !isActiveGreet &&
          !isActiveNuzzle &&
          !isActivePlay
        ) {
          desiredFaceTurn = Math.max(desiredFaceTurn, 0.56);
        }

        hr.faceTurn = damp(hr.faceTurn, desiredFaceTurn, 3.8, dt);
        hr.lookPitch = damp(hr.lookPitch, desiredLookPitch, 4.2, dt);

        hr.pose = P.HorseKinematics.computeHorsePose(hr, time);

        if (hr.pose.footGroundStrikes.length > 0 && hr.hoofDustCooldown <= 0) {
          const strike = hr.pose.footGroundStrikes[0];
          const wx = hr.x + strike.x * hr.scale * hr.facing;
          const wy = hr.y + strike.y * hr.scale;
          this.particles.spawnHoofPuff(wx, wy, hr.facing, strike.intensity, !!theme.snowCap);
          if (hr.goldenAuraTimer > 0) {
            this.particles.spawnSparkles(wx, wy - 6, 3, '#ffe47a');
          }
          hr.hoofDustCooldown = hr.gaitValue > 0.78 ? 0.09 : 0.16;
        }

        // Shimmering sparkles for Golden Carrot aura, Unicorn, or Rainbow horses!
        const sec = P.HorseRenderer.getNameSecret(hr.config.name);
        if ((hr.goldenAuraTimer > 0 || sec === 'unicorn' || sec === 'rainbow') && hr.magicSparkleCooldown <= 0) {
          const spColor =
            hr.goldenAuraTimer > 0
              ? '#ffe378'
              : sec === 'rainbow'
                ? ['#ff9aa2', '#fff3b0', '#b5ead7', '#a0c4ff', '#d0bfff'][Math.floor(Math.random() * 5)]
                : '#fff6d6';
          this.particles.spawnSparkles(
            hr.x + (Math.random() - 0.5) * 75 * hr.scale,
            hr.y - (35 + Math.random() * 90) * hr.scale,
            1,
            spColor
          );
          hr.magicSparkleCooldown = hr.goldenAuraTimer > 0 ? 0.14 : 0.42;
        }
      }
    }

    _updateTreatBehavior(hr, dt, pointer) {
      if (hr.eatStage) {
        hr.eatStageTimer -= dt;
        hr.chewPhase += dt * (hr.eatStage === 'bite' ? 3.4 : 2.7);
        hr.targetGait = 0;
        hr.gaitMode = 'idle';
        hr.targetGraze = 0;

        if (hr.eatStage === 'bite') {
          if (hr.eatingTreatId) {
            const tr = this.treats.droppedTreats.find((t) => t.id === hr.eatingTreatId);
            if (tr) {
              const idealX = tr.x - hr.facing * 88 * hr.scale;
              hr.x = damp(hr.x, idealX, 6.5, dt);
              hr.eatTargetLocalX = clamp(((tr.x - hr.x) / hr.scale) * hr.facing, 76, 102);
              hr.eatTargetLocalY = -8;
              tr.eatenProgress = clamp(1 - hr.eatStageTimer / Math.max(0.1, hr.eatStageDuration), 0, 1);
            }
          }

          if (Math.random() < dt * 5.2) {
            const muz = this.getHorseMuzzleWorld(hr);
            this.particles.spawnCrumbs(muz.x, muz.y + 3, hr.eatingType);
          }

          if (hr.eatStageTimer <= 0) {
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
            const isGold = hr.eatingType === 'goldenCarrot';
            this.addBond(hr, isGold ? 25 : 14);
            if (isGold) {
              hr.goldenAuraTimer = 9.5;
              hr.bondPranceTimer = 1.8;
              hr.socialPlayPhase = 0;
            }
            const muz = this.getHorseMuzzleWorld(hr);
            this.particles.spawnHearts(muz.x, muz.y - 24 * hr.scale, isGold ? 7 : 4);
            this.particles.spawnSparkles(muz.x, muz.y - 10 * hr.scale, isGold ? 12 : 5, isGold ? '#ffe066' : '#ffe99e');
          }
          return true;
        }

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

      if (this.treats.modeActive && pointer.active && this.treats.handCooldown <= 0) {
        const bounds = this.scenery.getPastureBounds();
        const muz = this.getHorseMuzzleWorld(hr);
        const distMuzzle = Math.hypot(pointer.x - muz.x, pointer.y - muz.y);
        const distBody = Math.hypot(pointer.x - hr.x, pointer.y - (hr.y - 80 * hr.scale));

        if (distMuzzle < 48 * hr.scale) {
          const handType = this.treats.getActiveHandType();
          const localX = clamp(((pointer.x - hr.x) / hr.scale) * hr.facing, 74, 102);
          const localY = clamp((pointer.y - hr.y) / hr.scale, -138, -28);
          this.startEatingTreat(hr, handType, {
            isHand: true,
            localX,
            localY,
          });
          this.treats.onHandTreatConsumed();
          this.treats.handCooldown = 1.7;
          this.particles.spawnSparkles(pointer.x, pointer.y, handType === 'goldenCarrot' ? 11 : 7, '#ffeb9e');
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
      // Draw soft warm connection arc on grass between two paired horses
      const pair = this.getSelectedPair();
      if (pair && !this.treats.modeActive) {
        const [a, b] = pair;
        ctx.save();
        ctx.strokeStyle = 'rgba(246, 206, 165, 0.38)';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y + 2);
        ctx.quadraticCurveTo(
          (a.x + b.x) * 0.5,
          Math.max(a.y, b.y) + 22,
          b.x,
          b.y + 2
        );
        ctx.stroke();
        ctx.restore();
      }

      const sorted = this.horses.slice().sort((a, b) => a.y - b.y);
      for (let i = 0; i < sorted.length; i++) {
        const hr = sorted[i];
        if (!hr.pose) continue;
        let role = null;
        if (hr.config.id === this.selectedHorseId) role = 'primary';
        else if (hr.config.id === this.pairedHorseId) role = 'secondary';
        const isHov = hr.config.id === this.hoveredHorseId;

        P.HorseRenderer.drawHorse(ctx, hr, hr.pose, theme, time, role, isHov);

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

        if ((role || isHov) && !this.treats.modeActive) {
          this._drawHorseNameTag(ctx, hr, role);
        }
      }
    }

    _drawHorseNameTag(ctx, hr, role) {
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

      ctx.fillStyle = role ? 'rgba(24, 20, 18, 0.78)' : 'rgba(24, 20, 18, 0.52)';
      ctx.strokeStyle =
        role === 'primary'
          ? 'rgba(230, 169, 107, 0.8)'
          : role === 'secondary'
            ? 'rgba(242, 157, 179, 0.82)'
            : 'rgba(255, 245, 232, 0.18)';
      ctx.lineWidth = role ? 1.3 : 1;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(bx, by, boxW, boxH, 999);
      else ctx.rect(bx, by, boxW, boxH);
      ctx.fill();
      ctx.stroke();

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
