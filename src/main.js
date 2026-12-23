(function () {
  const P = (window.Pasture = window.Pasture || {});
  const { clamp } = P.Utils;

  class CozyPastureApp {
    constructor() {
      this.canvas = document.getElementById('pasture-canvas');
      this.ctx = this.canvas.getContext('2d');
      this.dpr = 1;
      this.width = window.innerWidth;
      this.height = window.innerHeight;

      this.state = P.Presets.loadState();
      this.particles = new P.ParticleSystem();
      this.scenery = new P.Scenery();
      this.treats = new P.TreatManager();
      this.wildlife = new P.WildlifeAndSkyFX(this.scenery);
      this.herd = new P.HerdManager(this.scenery, this.particles, this.treats, this.wildlife);
      this.herd.onBondChanged = () => {
        P.Presets.saveState(this.state);
        if (this.ui && this.ui.activeDrawer === 'herd') {
          this.ui.refreshHerdPanel();
        }
      };

      this.pointer = {
        x: -999,
        y: -999,
        active: false,
      };

      this.time = 0;
      this.lastTimestamp = 0;
      this.paused = false;

      this._resize();
      this.herd.syncFromConfigs(this.state.horses);
      this._syncAmbientType();

      this.ui = new P.UIController(this);
      this._bindCanvasInput();
      this._bindLifecycleHooks();

      requestAnimationFrame((ts) => this._loop(ts));
    }

    _resize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.scenery.resize(this.width, this.height);
      this.particles.resize(this.width, this.height);
      this.wildlife.resize(this.width, this.height);
      this.herd.resize(this.width, this.height);
    }

    _syncAmbientType() {
      const theme = P.Presets.getResolvedTheme(this.state.scenery);
      this.particles.setAmbientType(theme.particleType);
    }

    onStateChanged() {
      P.Presets.saveState(this.state);
      this.herd.syncFromConfigs(this.state.horses);
      this._syncAmbientType();
    }

    _bindCanvasInput() {
      window.addEventListener('resize', () => this._resize());

      this.canvas.addEventListener('pointermove', (e) => {
        this.pointer.x = e.clientX;
        this.pointer.y = e.clientY;
        this.pointer.active = true;

        if (!this.treats.modeActive) {
          const hit = this.herd.hitTest(e.clientX, e.clientY);
          const overTree = !hit && this.scenery.hitTestAppleTree(e.clientX, e.clientY, this.state.scenery);
          this.herd.hoveredHorseId = hit ? hit.config.id : null;
          this.canvas.classList.toggle('cursor-pointer', !!hit || overTree);
        } else {
          this.herd.hoveredHorseId = null;
          this.canvas.classList.remove('cursor-pointer');
        }
      });

      window.addEventListener('pointerleave', () => {
        this.pointer.active = false;
        this.herd.hoveredHorseId = null;
      });

      this.canvas.addEventListener('pointerdown', (e) => {
        // Left click only (keeps Windows desktop right-click menu unobstructed!)
        if (e.button !== 0) return;

        const x = e.clientX;
        const y = e.clientY;
        this.pointer.x = x;
        this.pointer.y = y;
        this.pointer.active = true;

        const bounds = this.scenery.getPastureBounds();

        // 0. Interactive Apple Tree: clicking the canopy shakes down a ripe red apple!
        if (this.scenery.hitTestAppleTree(x, y, this.state.scenery)) {
          const drop = this.scenery.shakeAppleTree();
          this.treats.dropAppleFromTree(drop.startX, drop.startY, drop.landX, drop.landY);
          this.particles.spawnSparkles(drop.startX, drop.startY, 5, '#e8f5b8');
          return;
        }

        // 1. Treat mode: drop treat onto meadow or feed directly to clicked horse!
        if (this.treats.modeActive) {
          const hit = this.herd.hitTest(x, y);
          if (hit) {
            const handType = this.treats.getActiveHandType();
            const muz = this.herd.getHorseMuzzleWorld(hit);
            this.herd.startEatingTreat(hit, handType, {
              isHand: true,
              localX: 88,
              localY: -98,
            });
            this.treats.onHandTreatConsumed();
            this.particles.spawnSparkles(muz.x, muz.y, handType === 'goldenCarrot' ? 11 : 7, '#ffeb9e');
            return;
          }
          const treatY = clamp(y, bounds.top - 8, bounds.bottom + 24);
          const droppedType = this.treats.dropTreat(clamp(x, 60, this.width - 60), treatY);
          this.particles.spawnSparkles(x, treatY - 6, droppedType === 'goldenCarrot' ? 8 : 4, '#fff2c2');
          return;
        }

        // 2. Normal mode: click horse -> select single horse or pair 2 horses!
        const hit = this.herd.hitTest(x, y);
        if (hit) {
          // Clicking a 2nd horse while in Pair Picker mode (or Shift+Click) pairs them!
          if ((this.ui.pairingMode || e.shiftKey) && this.herd.selectedHorseId) {
            if (hit.config.id === this.herd.selectedHorseId) {
              this.ui.pairingMode = false;
              this.herd.pairedHorseId = null;
            } else {
              this.herd.pairWithHorse(hit);
              this.ui.pairingMode = false;
            }
            this.ui.updateSelectionBars();
            return;
          }

          // If a pair is already active and user clicks a 3rd horse, swap the 2nd horse smoothly!
          const currentPair = this.herd.getSelectedPair();
          if (currentPair && hit.config.id !== this.herd.selectedHorseId && hit.config.id !== this.herd.pairedHorseId) {
            this.herd.pairWithHorse(hit);
            this.ui.updateSelectionBars();
            return;
          }

          this.ui.pairingMode = false;
          this.herd.selectSingleHorse(hit);
          // Sync Herd drawer editing tab to clicked horse
          const idx = this.state.horses.findIndex((c) => c.id === hit.config.id);
          if (idx >= 0) {
            this.ui.editingHorseIndex = idx;
            if (this.ui.activeDrawer === 'herd') {
              this.ui.refreshHerdPanel();
            }
          }
          this.ui.updateSelectionBars();
          return;
        }

        // 3. Click empty meadow -> gently guide paired horses OR selected/nearest horse over there!
        if (y >= this.scenery.getHorizonY() - 10) {
          const clampedY = clamp(y, bounds.top, bounds.bottom);
          const pair = this.herd.getSelectedPair();
          if (pair) {
            this.herd.callPairTo(pair[0], pair[1], x, clampedY);
            this.particles.spawnMeadowRipple(x, clampedY);
            return;
          }
          const targetHorse =
            this.herd.getSelectedHorse() || this.herd.findNearestHorse(x, y);
          if (targetHorse) {
            this.herd.callHorseTo(targetHorse, x, clampedY);
            this.particles.spawnMeadowRipple(x, clampedY);
          }
        } else {
          // Clicking sky softly dismisses selection & open drawers
          this.ui.pairingMode = false;
          this.herd.clearSelection();
          this.ui.hideSelectionBars();
          if (this.ui.activeDrawer) {
            this.ui.closeDrawer();
          }
        }
      });
    }

    _bindLifecycleHooks() {
      // Browser tab / minimized pause
      document.addEventListener('visibilitychange', () => {
        this.paused = document.hidden;
        if (!this.paused) this.lastTimestamp = performance.now();
      });

      // Lively Wallpaper playback pause hook (saves CPU/GPU during fullscreen games!)
      window.livelyWallpaperPlaybackChanged = (data) => {
        try {
          const obj = typeof data === 'string' ? JSON.parse(data) : data;
          this.paused = !!(obj && obj.IsPaused);
          if (!this.paused) this.lastTimestamp = performance.now();
        } catch (e) {
          // ignore malformed payload
        }
      };

      // Lively Wallpaper properties listener (respects localStorage user custom horses)
      let livelyInitDone = false;
      setTimeout(() => {
        livelyInitDone = true;
      }, 1500);

      window.livelyPropertyListener = (name, val) => {
        if (name === 'showHud') {
          this.ui.setHudVisible(!!val);
        } else if (livelyInitDone && name === 'ambientParticles') {
          this.state.scenery.ambientParticles = !!val;
          this.onStateChanged();
          this.ui.refreshSceneryPanel();
        } else if (livelyInitDone && name === 'autonomousHerd') {
          this.state.scenery.autonomousHerd = !!val;
          this.onStateChanged();
          this.ui.refreshSceneryPanel();
        }
      };

      // Wallpaper Engine properties & pause listener
      window.wallpaperPropertyListener = {
        applyUserProperties: (props) => {
          if (!props) return;
          if (props.showhud) {
            this.ui.setHudVisible(!!props.showhud.value);
          }
          if (props.ambientparticles) {
            this.state.scenery.ambientParticles = !!props.ambientparticles.value;
            this.onStateChanged();
            this.ui.refreshSceneryPanel();
          }
          if (props.autonomousherd) {
            this.state.scenery.autonomousHerd = !!props.autonomousherd.value;
            this.onStateChanged();
            this.ui.refreshSceneryPanel();
          }
        },
        setPaused: (isPaused) => {
          this.paused = !!isPaused;
          if (!this.paused) this.lastTimestamp = performance.now();
        },
      };
    }

    _loop(timestamp) {
      requestAnimationFrame((ts) => this._loop(ts));
      if (this.paused) return;

      if (!this.lastTimestamp) this.lastTimestamp = timestamp;
      const dt = Math.min((timestamp - this.lastTimestamp) / 1000, 0.05);
      this.lastTimestamp = timestamp;
      this.time += dt;

      const theme = P.Presets.getResolvedTheme(this.state.scenery);
      this.particles.setAmbientType(theme.particleType);

      // Update world simulation
      this.scenery.update(dt);
      this.treats.update(dt);
      this.herd.update(dt, this.time, this.pointer, this.state.scenery, theme);
      this.wildlife.update(dt, this.time, theme, this.herd, this.state.scenery);
      this.particles.update(dt, this.time, this.state.scenery.ambientParticles);

      // Keep bottom-center horse / pair control bars cleanly synced
      this.ui.updateSelectionBars();

      // Render frame
      const ctx = this.ctx;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);

      this.scenery.drawBackground(ctx, theme, this.state.scenery, this.time);
      this.wildlife.drawSkyLayer(ctx, theme, this.time);
      this.particles.drawRipples(ctx);
      this.treats.drawDroppedTreats(ctx, this.time);
      this.herd.draw(ctx, theme, this.time);
      this.wildlife.drawForegroundLayer(ctx, this.time);
      this.particles.drawEffects(ctx);
      this.scenery.drawForegroundGrass(ctx, theme, this.time);
      this.particles.drawAmbient(ctx, this.time, this.state.scenery.ambientParticles);
      this.treats.drawCursorTreat(ctx, this.pointer.x, this.pointer.y, this.time);

      ctx.restore();
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    window.pastureApp = new CozyPastureApp();
  });
})();
