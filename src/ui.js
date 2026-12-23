(function () {
  const P = (window.Pasture = window.Pasture || {});
  const { clamp, hexToHsv, hsvToHex } = P.Utils;

  class UIController {
    constructor(app) {
      this.app = app;
      this.activeDrawer = null; // null | 'herd' | 'scenery'
      this.editingHorseIndex = 0;
      this.pairingMode = false;

      // Inline HSV picker state
      this.pickerContext = null; // { kind: 'horse'|'scene', key: string }
      this.pickerH = 25;
      this.pickerS = 0.65;
      this.pickerV = 0.55;
      this.draggingSV = false;
      this.draggingHue = false;

      this._cacheElements();
      this._buildStaticControls();
      this._bindEvents();
      this.refreshAll();
    }

    _cacheElements() {
      this.el = {
        canvas: document.getElementById('pasture-canvas'),
        pill: document.getElementById('horse-action-pill'),
        pillDot: document.getElementById('pill-horse-dot'),
        pillLabel: document.getElementById('pill-horse-label'),
        pillPairDivider: document.getElementById('pill-pair-divider'),
        btnStartPair: document.getElementById('btn-start-pair'),
        pairPickBar: document.getElementById('pair-pick-bar'),
        pickDotA: document.getElementById('pick-dot-a'),
        pickLabelA: document.getElementById('pick-label-a'),
        btnPairNearest: document.getElementById('btn-pair-nearest'),
        btnPairCancel: document.getElementById('btn-pair-cancel'),
        pairPill: document.getElementById('pair-action-pill'),
        pairDotA: document.getElementById('pair-dot-a'),
        pairLabelA: document.getElementById('pair-label-a'),
        pairDotB: document.getElementById('pair-dot-b'),
        pairLabelB: document.getElementById('pair-label-b'),
        btnPairKiss: document.getElementById('btn-pair-kiss'),
        btnPairClose: document.getElementById('btn-pair-close'),
        treatBar: document.getElementById('treat-bar'),
        toolbar: document.getElementById('hud-toolbar'),
        btnTreat: document.getElementById('btn-treat'),
        btnHerd: document.getElementById('btn-herd'),
        btnScenery: document.getElementById('btn-scenery'),
        btnGuide: document.getElementById('btn-guide'),
        btnCollapse: document.getElementById('btn-collapse'),
        collapseIcon: document.getElementById('collapse-icon'),
        btnTreatDone: document.getElementById('btn-treat-done'),

        drawer: document.getElementById('hud-drawer'),
        drawerTitle: document.getElementById('drawer-title'),
        btnDrawerClose: document.getElementById('btn-drawer-close'),
        panelHerd: document.getElementById('panel-herd'),
        panelScenery: document.getElementById('panel-scenery'),
        panelGuide: document.getElementById('panel-guide'),

        herdCountLabel: document.getElementById('herd-count-label'),
        btnAddHorse: document.getElementById('btn-add-horse'),
        btnRemoveHorse: document.getElementById('btn-remove-horse'),
        horseTabs: document.getElementById('horse-tabs'),
        horseNameInput: document.getElementById('horse-name-input'),
        btnRandomName: document.getElementById('btn-random-name'),
        btnToggleNameIdeas: document.getElementById('btn-toggle-name-ideas'),
        nameIdeasRow: document.getElementById('name-ideas-row'),
        bondHearts: document.getElementById('bond-hearts'),
        coatPresetGrid: document.getElementById('coat-preset-grid'),
        btnSyncTail: document.getElementById('btn-sync-tail'),

        faceChips: document.getElementById('face-marking-chips'),
        legChips: document.getElementById('leg-marking-chips'),
        patternChips: document.getElementById('pattern-chips'),
        sizeChips: document.getElementById('size-chips'),

        btnAccSaddle: document.getElementById('btn-acc-saddle'),
        btnAccBridle: document.getElementById('btn-acc-bridle'),
        btnAccWraps: document.getElementById('btn-acc-wraps'),
        btnAccCrown: document.getElementById('btn-acc-crown'),
        btnAccBlanket: document.getElementById('btn-acc-blanket'),
        btnAccRibbons: document.getElementById('btn-acc-ribbons'),
        gearCustomCard: document.getElementById('gear-custom-card'),
        gearPickerSlot: document.getElementById('gear-picker-slot'),
        blanketPatternChips: document.getElementById('blanket-pattern-chips'),
        gearMetalChips: document.getElementById('gear-metal-chips'),

        btnLongDriveEyes: document.getElementById('btn-long-drive-eyes'),
        bigEyesCustomCard: document.getElementById('bigeyes-custom-card'),
        bigEyesSizeChips: document.getElementById('bigeyes-size-chips'),
        bigEyesStyleChips: document.getElementById('bigeyes-style-chips'),
        btnResetBigEyesColor: document.getElementById('btn-reset-bigeyes-color'),
        bigEyesPickerSlot: document.getElementById('bigeyes-picker-slot'),

        themeGrid: document.getElementById('theme-grid'),
        btnResetSceneColors: document.getElementById('btn-reset-scene-colors'),
        btnToggleLiveSky: document.getElementById('btn-toggle-live-sky'),
        btnToggleParticles: document.getElementById('btn-toggle-particles'),
        btnToggleFence: document.getElementById('btn-toggle-fence'),
        btnToggleAutonomy: document.getElementById('btn-toggle-autonomy'),

        pickerPanel: document.getElementById('inline-color-picker'),
        pickerTargetLabel: document.getElementById('picker-target-label'),
        btnPickerClose: document.getElementById('btn-picker-close'),
        svCanvas: document.getElementById('picker-sv-canvas'),
        svThumb: document.getElementById('picker-sv-thumb'),
        hueCanvas: document.getElementById('picker-hue-canvas'),
        hueThumb: document.getElementById('picker-hue-thumb'),
        pickerSwatches: document.getElementById('picker-swatches'),
        scenePickerSlot: document.getElementById('scene-picker-slot'),
      };
      this.pickerHomeParent = this.el.pickerPanel.parentElement;
      this.pickerHomeNext = this.el.pickerPanel.nextElementSibling;
    }

    _buildStaticControls() {
      // 1. Coat preset cards
      const presets = P.Presets.COAT_PRESETS;
      this.el.coatPresetGrid.innerHTML = '';
      for (let i = 0; i < presets.length; i++) {
        const pr = presets[i];
        const btn = document.createElement('button');
        btn.className = 'preset-card';
        btn.dataset.presetId = pr.id;
        btn.innerHTML =
          `<span class="preset-dual-dot" style="background: linear-gradient(135deg, ${pr.coat} 55%, ${pr.mane} 55%);"></span>` +
          `<span>${pr.name}</span>`;
        btn.addEventListener('click', () => this._applyCoatPreset(pr));
        this.el.coatPresetGrid.appendChild(btn);
      }

      // 1b. Cozy click-only horse name suggestions (works even if keyboard input is off in Lively!)
      const nameIdeas = P.Presets.COZY_NAME_IDEAS || P.Presets.DEFAULT_NAMES;
      this.el.nameIdeasRow.innerHTML = '';
      for (let i = 0; i < nameIdeas.length; i++) {
        const idea = nameIdeas[i];
        const chip = document.createElement('button');
        chip.className = 'chip';
        chip.textContent = idea;
        chip.addEventListener('click', () => {
          this._setEditingHorseName(idea);
        });
        this.el.nameIdeasRow.appendChild(chip);
      }

      // 2. Scenery theme cards
      const themes = P.Presets.SCENERY_THEMES;
      this.el.themeGrid.innerHTML = '';
      for (let i = 0; i < themes.length; i++) {
        const th = themes[i];
        const card = document.createElement('button');
        card.className = 'theme-card';
        card.dataset.themeId = th.id;
        card.innerHTML =
          `<div class="theme-preview" style="background: linear-gradient(180deg, ${th.skyTop}, ${th.skyBottom});">` +
          `<div class="theme-preview-grass" style="background: ${th.grassNear};"></div>` +
          `</div>` +
          `<span>${th.name}</span>`;
        card.addEventListener('click', () => {
          const prevTheme = this.app.state.scenery.themeId;
          this.app.state.scenery.themeId = th.id;
          this.app.state.scenery.liveTimeSync = false;
          this.app.state.scenery.customColors = {};
          // Switching from Cozy Rain to a sunny/pastel/golden sky reveals a gentle after-rain rainbow!
          if (prevTheme === 'rain' && (th.id === 'sunny' || th.id === 'golden' || th.id === 'pastel')) {
            this.app.wildlife.triggerRainbow();
          }
          this.closeColorPicker();
          this.app.onStateChanged();
          this.refreshSceneryPanel();
        });
        this.el.themeGrid.appendChild(card);
      }

      // 3. Curated color swatches inside inline HSV picker
      this.el.pickerSwatches.innerHTML = '';
      const swatches = P.Presets.SWATCH_COLORS;
      for (let i = 0; i < swatches.length; i++) {
        const hex = swatches[i];
        const b = document.createElement('button');
        b.className = 'swatch-btn';
        b.style.background = hex;
        b.title = hex;
        b.addEventListener('click', () => {
          const hsv = hexToHsv(hex);
          this.pickerH = hsv.h;
          this.pickerS = hsv.s;
          this.pickerV = hsv.v;
          this._renderPickerCanvases();
          this._commitPickerColor(hex);
        });
        this.el.pickerSwatches.appendChild(b);
      }

      // Draw static hue rainbow bar once
      const hCtx = this.el.hueCanvas.getContext('2d');
      const hw = this.el.hueCanvas.width;
      const hh = this.el.hueCanvas.height;
      const hGrad = hCtx.createLinearGradient(0, 0, hw, 0);
      hGrad.addColorStop(0.0, '#ff0000');
      hGrad.addColorStop(0.17, '#ffff00');
      hGrad.addColorStop(0.33, '#00ff00');
      hGrad.addColorStop(0.5, '#00ffff');
      hGrad.addColorStop(0.67, '#0000ff');
      hGrad.addColorStop(0.83, '#ff00ff');
      hGrad.addColorStop(1.0, '#ff0000');
      hCtx.fillStyle = hGrad;
      hCtx.fillRect(0, 0, hw, hh);
    }

    _bindEvents() {
      // Stop canvas clicks from firing when clicking UI controls
      const uiRoots = [
        this.el.toolbar,
        this.el.drawer,
        this.el.pill,
        this.el.pairPickBar,
        this.el.pairPill,
        this.el.treatBar,
      ];
      for (let i = 0; i < uiRoots.length; i++) {
        uiRoots[i].addEventListener('pointerdown', (e) => e.stopPropagation());
      }

      // Toolbar actions
      this.el.btnTreat.addEventListener('click', () => {
        const next = !this.app.treats.modeActive;
        this.setTreatMode(next);
      });
      this.el.btnTreatDone.addEventListener('click', () => this.setTreatMode(false));

      this.el.treatBar.querySelectorAll('.treat-chip').forEach((chip) => {
        chip.addEventListener('click', () => {
          this.app.treats.setType(chip.dataset.treat);
          this.el.treatBar.querySelectorAll('.treat-chip').forEach((c) => {
            c.classList.toggle('active', c === chip);
          });
        });
      });

      this.el.btnHerd.addEventListener('click', () => this.toggleDrawer('herd'));
      this.el.btnScenery.addEventListener('click', () => this.toggleDrawer('scenery'));
      this.el.btnGuide.addEventListener('click', () => this.toggleDrawer('guide'));
      this.el.btnDrawerClose.addEventListener('click', () => this.closeDrawer());

      this.el.btnCollapse.addEventListener('click', () => {
        this.app.state.ui.collapsed = !this.app.state.ui.collapsed;
        if (this.app.state.ui.collapsed) {
          this.closeDrawer();
          this.setTreatMode(false);
        }
        this.app.onStateChanged();
        this.refreshToolbar();
      });

      // Floating horse pill actions
      this.el.pill.querySelectorAll('.pill-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const hr = this.app.herd.getSelectedHorse();
          const act = btn.dataset.action;
          if (act === 'close') {
            this.pairingMode = false;
            this.app.herd.clearSelection();
            this.hideSelectionBars();
            return;
          }
          if (!hr) return;
          if (act === 'pair') {
            if (this.app.herd.horses.length >= 2) {
              this.pairingMode = true;
              this.updateSelectionBars();
            }
          } else if (act === 'idle' || act === 'walk' || act === 'trot' || act === 'gallop') {
            this.app.herd.setHorseGait(hr, act);
            this.updateSelectionBars();
          } else if (act === 'flip') {
            this.app.herd.flipHorse(hr);
          } else if (act === 'pet') {
            this.app.herd.petHorse(hr);
          } else if (act === 'style') {
            const idx = this.app.state.horses.findIndex((c) => c.id === hr.config.id);
            if (idx >= 0) this.editingHorseIndex = idx;
            this.openDrawer('herd');
          }
        });
      });

      // Pick-2nd-horse prompt buttons
      this.el.btnPairNearest.addEventListener('click', () => {
        const first = this.app.herd.getSelectedHorse();
        const mate = this.app.herd.findNearestCompanion(first);
        if (first && mate) {
          this.app.herd.pairWithHorse(mate);
          this.pairingMode = false;
          this.updateSelectionBars();
        }
      });

      this.el.btnPairCancel.addEventListener('click', () => {
        this.pairingMode = false;
        this.updateSelectionBars();
      });

      // Pair interaction buttons (Greet, Nuzzle, Graze, Play, Chase, Race)
      this.el.pairPill.querySelectorAll('[data-social]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const pair = this.app.herd.getSelectedPair();
          if (!pair) return;
          const kind = btn.dataset.social;
          this.app.herd.triggerPairInteraction(pair[0], pair[1], kind, true);
          this.updateSelectionBars();
        });
      });

      this.el.btnPairClose.addEventListener('click', () => {
        this.pairingMode = false;
        this.app.herd.clearSelection();
        this.hideSelectionBars();
      });

      // Add / Remove horse (1 to 5)
      this.el.btnAddHorse.addEventListener('click', () => {
        if (this.app.state.horses.length >= 5) return;
        const idx = this.app.state.horses.length;
        const presetOrder = ['bay', 'dapple_grey', 'palomino', 'friesian', 'pinto'];
        const cfg = P.Presets.makeHorseConfig(presetOrder[idx % presetOrder.length], idx);
        this.app.state.horses.push(cfg);
        this.editingHorseIndex = this.app.state.horses.length - 1;
        this.app.onStateChanged();
        this.app.herd.selectSingleHorse(this.app.herd.getHorseById(cfg.id));
        this.refreshHerdPanel();
      });

      this.el.btnRemoveHorse.addEventListener('click', () => {
        if (this.app.state.horses.length <= 1) return;
        this.app.state.horses.splice(this.editingHorseIndex, 1);
        this.editingHorseIndex = clamp(this.editingHorseIndex, 0, this.app.state.horses.length - 1);
        this.app.onStateChanged();
        this.refreshHerdPanel();
      });

      // Horse Name Editing (live typing + random + click-only name suggestions)
      this.el.horseNameInput.addEventListener('input', () => {
        const cfg = this.getEditingHorseConfig();
        if (!cfg) return;
        const cleaned = this.el.horseNameInput.value.slice(0, 18);
        cfg.name = cleaned.trim() ? cleaned : 'Horse';
        this.app.onStateChanged();
        this._refreshHorseTabsOnly();
        const sel = this.app.herd.getSelectedHorse();
        if (sel && sel.config.id === cfg.id) {
          this.updateHorsePillState(sel);
        }
      });

      this.el.horseNameInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          this.el.horseNameInput.blur();
        }
      });

      this.el.btnRandomName.addEventListener('click', () => {
        const cfg = this.getEditingHorseConfig();
        if (!cfg) return;
        const pool = P.Presets.COZY_NAME_IDEAS || P.Presets.DEFAULT_NAMES;
        const used = new Set(this.app.state.horses.map((h) => h.name));
        const unused = pool.filter((n) => !used.has(n));
        const list = unused.length > 0 ? unused : pool.filter((n) => n !== cfg.name);
        const pick = list[Math.floor(Math.random() * list.length)] || pool[0];
        this._setEditingHorseName(pick);
      });

      this.el.btnToggleNameIdeas.addEventListener('click', () => {
        const showing = this.el.nameIdeasRow.classList.toggle('hidden');
        this.el.btnToggleNameIdeas.classList.toggle('accent', !showing);
      });

      // Horse color slot clicks
      document.querySelectorAll('[data-color-key]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const key = btn.dataset.colorKey;
          const cfg = this.getEditingHorseConfig();
          if (!cfg) return;
          if (key === 'tail' && cfg.syncTail) {
            cfg.syncTail = false;
            this.app.onStateChanged();
          }
          const labels = {
            coat: 'Coat Color',
            mane: 'Mane Color',
            tail: 'Tail Color',
            hooves: 'Hoof Color',
            eyes: 'Eye Color',
            markingColor: 'Marking Color',
          };
          this.openColorPicker({ kind: 'horse', key }, labels[key] || key, cfg[key] || '#ffffff');
          this.refreshHerdPanel();
        });
      });

      this.el.btnSyncTail.addEventListener('click', () => {
        const cfg = this.getEditingHorseConfig();
        if (!cfg) return;
        cfg.syncTail = !cfg.syncTail;
        if (cfg.syncTail) cfg.tail = cfg.mane;
        this.app.onStateChanged();
        this.refreshHerdPanel();
      });

      // Marking & pattern & size chips
      this._bindChipGroup(this.el.faceChips, 'faceMarking');
      this._bindChipGroup(this.el.legChips, 'legMarking');
      this._bindChipGroup(this.el.patternChips, 'pattern');
      this._bindChipGroup(this.el.sizeChips, 'size', true);

      // Equipment, Accessories & Customizable Gear + Customizable Big Eyes
      const toggleAcc = (key) => {
        const cfg = this.getEditingHorseConfig();
        if (!cfg) return;
        cfg.accessories = Object.assign(
          { flowerCrown: false, blanket: false, ribbons: false, saddle: false, bridle: false, legWraps: false },
          cfg.accessories || {}
        );
        cfg.accessories[key] = !cfg.accessories[key];
        this.app.onStateChanged();
        this.refreshHerdPanel();
      };
      this.el.btnAccSaddle.addEventListener('click', () => toggleAcc('saddle'));
      this.el.btnAccBridle.addEventListener('click', () => toggleAcc('bridle'));
      this.el.btnAccWraps.addEventListener('click', () => toggleAcc('legWraps'));
      this.el.btnAccCrown.addEventListener('click', () => toggleAcc('flowerCrown'));
      this.el.btnAccBlanket.addEventListener('click', () => toggleAcc('blanket'));
      this.el.btnAccRibbons.addEventListener('click', () => toggleAcc('ribbons'));

      // Gear Color Pickers (Leather / Fabric / Accent)
      document.querySelectorAll('[data-gear-color]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const cfg = this.getEditingHorseConfig();
          if (!cfg) return;
          cfg.gearStyle = Object.assign(
            { tackColor: '#5c341d', blanketColor: '#a84757', accentColor: '#f287a4', blanketPattern: 'plaid', metal: 'gold' },
            cfg.gearStyle || {}
          );
          const key = btn.dataset.gearColor;
          const labels = {
            tackColor: 'Leather Tack Color',
            blanketColor: 'Blanket / Pad / Wrap Color',
            accentColor: 'Ribbons & Crown Color',
          };
          this.openColorPicker({ kind: 'gear', key }, labels[key] || key, cfg.gearStyle[key]);
          this.refreshHerdPanel();
        });
      });

      this.el.blanketPatternChips.querySelectorAll('.chip').forEach((chip) => {
        chip.addEventListener('click', () => {
          const cfg = this.getEditingHorseConfig();
          if (!cfg) return;
          cfg.gearStyle = cfg.gearStyle || {};
          cfg.gearStyle.blanketPattern = chip.dataset.value;
          this.app.onStateChanged();
          this.refreshHerdPanel();
        });
      });

      this.el.gearMetalChips.querySelectorAll('.chip').forEach((chip) => {
        chip.addEventListener('click', () => {
          const cfg = this.getEditingHorseConfig();
          if (!cfg) return;
          cfg.gearStyle = cfg.gearStyle || {};
          cfg.gearStyle.metal = chip.dataset.value;
          this.app.onStateChanged();
          this.refreshHerdPanel();
        });
      });

      // Big Eyes Toggle + Size / Style / Custom Pupil Color!
      this.el.btnLongDriveEyes.addEventListener('click', () => {
        const cfg = this.getEditingHorseConfig();
        if (!cfg) return;
        cfg.longDriveEyes = !cfg.longDriveEyes;
        cfg.bigEyesConfig = Object.assign(
          { size: 1.05, style: 'classic', pupilColor: '#111011' },
          cfg.bigEyesConfig || {}
        );
        if (!cfg.longDriveEyes && this.pickerContext && this.pickerContext.kind === 'bigeyes') {
          this.closeColorPicker();
        }
        this.app.onStateChanged();
        this.refreshHerdPanel();
      });

      this.el.bigEyesSizeChips.querySelectorAll('.chip').forEach((chip) => {
        chip.addEventListener('click', () => {
          const cfg = this.getEditingHorseConfig();
          if (!cfg) return;
          cfg.bigEyesConfig = Object.assign({ size: 1.05, style: 'classic', pupilColor: '#111011' }, cfg.bigEyesConfig || {});
          cfg.bigEyesConfig.size = parseFloat(chip.dataset.value);
          this.app.onStateChanged();
          this.refreshHerdPanel();
        });
      });

      this.el.bigEyesStyleChips.querySelectorAll('.chip').forEach((chip) => {
        chip.addEventListener('click', () => {
          const cfg = this.getEditingHorseConfig();
          if (!cfg) return;
          cfg.bigEyesConfig = Object.assign({ size: 1.05, style: 'classic', pupilColor: '#111011' }, cfg.bigEyesConfig || {});
          cfg.bigEyesConfig.style = chip.dataset.value;
          this.app.onStateChanged();
          this.refreshHerdPanel();
        });
      });

      document.querySelectorAll('[data-bigeyes-color]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const cfg = this.getEditingHorseConfig();
          if (!cfg) return;
          cfg.bigEyesConfig = Object.assign({ size: 1.05, style: 'classic', pupilColor: '#111011' }, cfg.bigEyesConfig || {});
          const key = btn.dataset.bigeyesColor;
          this.openColorPicker({ kind: 'bigeyes', key }, 'Big Eyes Pupil / Iris', cfg.bigEyesConfig[key]);
          this.refreshHerdPanel();
        });
      });

      this.el.btnResetBigEyesColor.addEventListener('click', () => {
        const cfg = this.getEditingHorseConfig();
        if (!cfg) return;
        cfg.bigEyesConfig = Object.assign({ size: 1.05, style: 'classic', pupilColor: '#111011' }, cfg.bigEyesConfig || {});
        cfg.bigEyesConfig.pupilColor = '#111011';
        if (this.pickerContext && this.pickerContext.kind === 'bigeyes') {
          this.closeColorPicker();
        }
        this.app.onStateChanged();
        this.refreshHerdPanel();
      });

      // Scenery custom colors
      document.querySelectorAll('[data-scene-color]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const key = btn.dataset.sceneColor;
          const theme = P.Presets.getResolvedTheme(this.app.state.scenery);
          const labels = {
            skyTop: 'Sky Top Color',
            skyBottom: 'Horizon Color',
            grassNear: 'Meadow Color',
          };
          this.openColorPicker({ kind: 'scene', key }, labels[key] || key, theme[key]);
          this.refreshSceneryPanel();
        });
      });

      this.el.btnResetSceneColors.addEventListener('click', () => {
        this.app.state.scenery.customColors = {};
        this.closeColorPicker();
        this.app.onStateChanged();
        this.refreshSceneryPanel();
      });

      this.el.btnToggleLiveSky.addEventListener('click', () => {
        this.app.state.scenery.liveTimeSync = !this.app.state.scenery.liveTimeSync;
        this.app.onStateChanged();
        this.refreshSceneryPanel();
      });

      this.el.btnToggleParticles.addEventListener('click', () => {
        this.app.state.scenery.ambientParticles = !this.app.state.scenery.ambientParticles;
        this.app.onStateChanged();
        this.refreshSceneryPanel();
      });

      this.el.btnToggleFence.addEventListener('click', () => {
        this.app.state.scenery.showFenceAndTrees = !this.app.state.scenery.showFenceAndTrees;
        this.app.onStateChanged();
        this.refreshSceneryPanel();
      });

      this.el.btnToggleAutonomy.addEventListener('click', () => {
        this.app.state.scenery.autonomousHerd = !this.app.state.scenery.autonomousHerd;
        this.app.onStateChanged();
        this.refreshSceneryPanel();
      });

      // Inline HSV color picker interactions
      this.el.btnPickerClose.addEventListener('click', () => this.closeColorPicker());

      const updateSVFromEvent = (e) => {
        const rect = this.el.svCanvas.getBoundingClientRect();
        const sx = clamp((e.clientX - rect.left) / rect.width, 0, 1);
        const sy = clamp((e.clientY - rect.top) / rect.height, 0, 1);
        this.pickerS = sx;
        this.pickerV = 1 - sy;
        this._updatePickerThumbs();
        this._commitPickerColor(hsvToHex(this.pickerH, this.pickerS, this.pickerV));
      };

      const updateHueFromEvent = (e) => {
        const rect = this.el.hueCanvas.getBoundingClientRect();
        const hx = clamp((e.clientX - rect.left) / rect.width, 0, 1);
        this.pickerH = hx * 359.5;
        this._renderPickerCanvases();
        this._commitPickerColor(hsvToHex(this.pickerH, this.pickerS, this.pickerV));
      };

      this.el.svCanvas.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.draggingSV = true;
        updateSVFromEvent(e);
      });

      this.el.hueCanvas.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.draggingHue = true;
        updateHueFromEvent(e);
      });

      window.addEventListener('pointermove', (e) => {
        if (this.draggingSV) updateSVFromEvent(e);
        if (this.draggingHue) updateHueFromEvent(e);
      });

      window.addEventListener('pointerup', () => {
        this.draggingSV = false;
        this.draggingHue = false;
      });
    }

    _bindChipGroup(container, prop, asNumber) {
      container.querySelectorAll('.chip').forEach((chip) => {
        chip.addEventListener('click', () => {
          const cfg = this.getEditingHorseConfig();
          if (!cfg) return;
          cfg[prop] = asNumber ? parseFloat(chip.dataset.value) : chip.dataset.value;
          this.app.onStateChanged();
          this.refreshHerdPanel();
        });
      });
    }

    getEditingHorseConfig() {
      const list = this.app.state.horses;
      if (!list.length) return null;
      this.editingHorseIndex = clamp(this.editingHorseIndex, 0, list.length - 1);
      return list[this.editingHorseIndex];
    }

    _setEditingHorseName(newName) {
      const cfg = this.getEditingHorseConfig();
      if (!cfg) return;
      cfg.name = String(newName || 'Horse').trim().slice(0, 18) || 'Horse';
      this.el.horseNameInput.value = cfg.name;
      this.app.onStateChanged();
      this._refreshHorseTabsOnly();
      const sel = this.app.herd.getSelectedHorse();
      if (sel && sel.config.id === cfg.id) {
        this.updateHorsePillState(sel);
      }
    }

    _applyCoatPreset(pr) {
      const cfg = this.getEditingHorseConfig();
      if (!cfg) return;
      cfg.coat = pr.coat;
      cfg.mane = pr.mane;
      cfg.tail = pr.tail;
      cfg.syncTail = pr.mane === pr.tail;
      cfg.hooves = pr.hooves;
      cfg.eyes = pr.eyes;
      cfg.markingColor = pr.markingColor;
      cfg.faceMarking = pr.faceMarking;
      cfg.legMarking = pr.legMarking;
      cfg.pattern = pr.pattern;
      this.closeColorPicker();
      this.app.onStateChanged();
      this.refreshHerdPanel();
    }

    setTreatMode(active) {
      this.app.treats.setMode(active);
      if (active) {
        this.closeDrawer();
        this.pairingMode = false;
        this.app.herd.clearSelection();
        this.hideSelectionBars();
      }
      this.el.btnTreat.classList.toggle('active', active);
      this.el.treatBar.classList.toggle('hidden', !active);
      this.el.canvas.classList.toggle('cursor-treat', active);
    }

    toggleDrawer(which) {
      if (this.activeDrawer === which) {
        this.closeDrawer();
      } else {
        this.openDrawer(which);
      }
    }

    openDrawer(which) {
      if (this.app.treats.modeActive) {
        this.setTreatMode(false);
      }
      this.activeDrawer = which;
      this.closeColorPicker();
      this.el.drawer.classList.remove('hidden');
      this.el.panelHerd.classList.toggle('hidden', which !== 'herd');
      this.el.panelScenery.classList.toggle('hidden', which !== 'scenery');
      this.el.panelGuide.classList.toggle('hidden', which !== 'guide');
      const titles = {
        herd: 'Herd & Horse Styling',
        scenery: 'Scenery & Mood',
        guide: 'Quick Guide',
      };
      this.el.drawerTitle.textContent = titles[which] || 'Cozy Pasture';
      this.el.btnHerd.classList.toggle('active', which === 'herd');
      this.el.btnScenery.classList.toggle('active', which === 'scenery');
      this.el.btnGuide.classList.toggle('active', which === 'guide');
      if (which === 'herd') this.refreshHerdPanel();
      else if (which === 'scenery') this.refreshSceneryPanel();
    }

    closeDrawer() {
      this.activeDrawer = null;
      this.closeColorPicker();
      this.el.drawer.classList.add('hidden');
      this.el.btnHerd.classList.remove('active');
      this.el.btnScenery.classList.remove('active');
      this.el.btnGuide.classList.remove('active');
    }

    openColorPicker(context, label, initialHex) {
      this.pickerContext = context;
      this.el.pickerTargetLabel.textContent = label;
      const hsv = hexToHsv(initialHex);
      this.pickerH = hsv.h;
      this.pickerS = hsv.s;
      this.pickerV = hsv.v;

      // Mount inline HSV picker right inside the active customization section
      if (context.kind === 'scene') {
        this.el.scenePickerSlot.appendChild(this.el.pickerPanel);
      } else if (context.kind === 'gear') {
        this.el.gearPickerSlot.appendChild(this.el.pickerPanel);
      } else if (context.kind === 'bigeyes') {
        this.el.bigEyesPickerSlot.appendChild(this.el.pickerPanel);
      } else {
        this.pickerHomeParent.insertBefore(this.el.pickerPanel, this.pickerHomeNext);
      }

      this.el.pickerPanel.classList.remove('hidden');
      this._renderPickerCanvases();
    }

    closeColorPicker() {
      this.pickerContext = null;
      this.el.pickerPanel.classList.add('hidden');
      document.querySelectorAll('.color-slot').forEach((b) => b.classList.remove('active'));
    }

    _renderPickerCanvases() {
      const ctx = this.el.svCanvas.getContext('2d');
      const w = this.el.svCanvas.width;
      const h = this.el.svCanvas.height;

      // Pure hue fill
      ctx.fillStyle = hsvToHex(this.pickerH, 1, 1);
      ctx.fillRect(0, 0, w, h);

      // Horizontal white -> transparent (saturation)
      const whiteGrad = ctx.createLinearGradient(0, 0, w, 0);
      whiteGrad.addColorStop(0, '#ffffff');
      whiteGrad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = whiteGrad;
      ctx.fillRect(0, 0, w, h);

      // Vertical transparent -> black (value)
      const blackGrad = ctx.createLinearGradient(0, 0, 0, h);
      blackGrad.addColorStop(0, 'rgba(0,0,0,0)');
      blackGrad.addColorStop(1, '#000000');
      ctx.fillStyle = blackGrad;
      ctx.fillRect(0, 0, w, h);

      this._updatePickerThumbs();
    }

    _updatePickerThumbs() {
      this.el.svThumb.style.left = (this.pickerS * 100).toFixed(2) + '%';
      this.el.svThumb.style.top = ((1 - this.pickerV) * 100).toFixed(2) + '%';
      this.el.hueThumb.style.left = ((this.pickerH / 360) * 100).toFixed(2) + '%';
    }

    _commitPickerColor(hex) {
      if (!this.pickerContext) return;
      if (this.pickerContext.kind === 'horse') {
        const cfg = this.getEditingHorseConfig();
        if (!cfg) return;
        cfg[this.pickerContext.key] = hex;
        if (this.pickerContext.key === 'mane' && cfg.syncTail) {
          cfg.tail = hex;
        }
        this.app.onStateChanged();
        this._refreshHorseDots(cfg);
        this._refreshHorseTabsOnly();
      } else if (this.pickerContext.kind === 'gear') {
        const cfg = this.getEditingHorseConfig();
        if (!cfg) return;
        cfg.gearStyle = cfg.gearStyle || {};
        cfg.gearStyle[this.pickerContext.key] = hex;
        this.app.onStateChanged();
        this._refreshGearControls(cfg);
      } else if (this.pickerContext.kind === 'bigeyes') {
        const cfg = this.getEditingHorseConfig();
        if (!cfg) return;
        cfg.bigEyesConfig = cfg.bigEyesConfig || {};
        cfg.bigEyesConfig[this.pickerContext.key] = hex;
        this.app.onStateChanged();
        this._refreshBigEyesControls(cfg);
      } else if (this.pickerContext.kind === 'scene') {
        this.app.state.scenery.customColors[this.pickerContext.key] = hex;
        this.app.onStateChanged();
        this._refreshSceneDots();
      }
    }

    setHudVisible(visible) {
      this.el.toolbar.classList.toggle('hidden', !visible);
      if (!visible) {
        this.closeDrawer();
        this.setTreatMode(false);
        this.pairingMode = false;
        this.hideSelectionBars();
      }
    }

    refreshAll() {
      this.refreshToolbar();
      this.refreshHerdPanel();
      this.refreshSceneryPanel();
    }

    refreshToolbar() {
      const collapsed = !!this.app.state.ui.collapsed;
      this.el.toolbar.classList.toggle('collapsed', collapsed);
      this.el.collapseIcon.textContent = collapsed ? '‹' : '›';
    }

    _refreshHorseTabsOnly() {
      const horses = this.app.state.horses;
      this.el.herdCountLabel.textContent = String(horses.length);
      this.el.btnAddHorse.disabled = horses.length >= 5;
      this.el.btnRemoveHorse.disabled = horses.length <= 1;

      this.el.horseTabs.innerHTML = '';
      for (let i = 0; i < horses.length; i++) {
        const h = horses[i];
        const tab = document.createElement('button');
        tab.className = 'horse-tab' + (i === this.editingHorseIndex ? ' active' : '');
        tab.innerHTML =
          `<span class="horse-tab-swatch" style="background: ${h.coat};"></span>` +
          `<span>${h.name}</span>`;
        tab.addEventListener('click', () => {
          this.editingHorseIndex = i;
          this.pairingMode = false;
          this.app.herd.selectSingleHorse(this.app.herd.getHorseById(h.id));
          this.closeColorPicker();
          this.refreshHerdPanel();
        });
        this.el.horseTabs.appendChild(tab);
      }
    }

    _refreshHorseDots(cfg) {
      const keys = ['coat', 'mane', 'tail', 'hooves', 'eyes', 'markingColor'];
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        const dot = document.getElementById('dot-' + k);
        if (dot) {
          dot.style.background = k === 'tail' && cfg.syncTail ? cfg.mane : cfg[k];
        }
      }
      document.querySelectorAll('[data-color-key]').forEach((btn) => {
        const isAct =
          this.pickerContext &&
          this.pickerContext.kind === 'horse' &&
          this.pickerContext.key === btn.dataset.colorKey;
        btn.classList.toggle('active', !!isAct);
      });
    }

    refreshHerdPanel() {
      this._refreshHorseTabsOnly();
      const cfg = this.getEditingHorseConfig();
      if (!cfg) return;

      if (document.activeElement !== this.el.horseNameInput) {
        this.el.horseNameInput.value = cfg.name || '';
      }

      // Update Bond hearts display (1..5 hearts based on 0..100 bond score)
      const bond = typeof cfg.bond === 'number' ? cfg.bond : 15;
      const filled = clamp(Math.ceil(bond / 20), 1, 5);
      this.el.bondHearts.textContent = '♥'.repeat(filled) + '♡'.repeat(5 - filled);

      this._refreshHorseDots(cfg);
      this.el.btnSyncTail.classList.toggle('active', !!cfg.syncTail);

      this._markActiveChip(this.el.faceChips, cfg.faceMarking);
      this._markActiveChip(this.el.legChips, cfg.legMarking);
      this._markActiveChip(this.el.patternChips, cfg.pattern);
      this._markActiveChip(this.el.sizeChips, String(cfg.size || 1.0), true);

      const acc = cfg.accessories || {};
      this.el.btnAccSaddle.classList.toggle('active', !!acc.saddle);
      this.el.btnAccBridle.classList.toggle('active', !!acc.bridle);
      this.el.btnAccWraps.classList.toggle('active', !!acc.legWraps);
      this.el.btnAccCrown.classList.toggle('active', !!acc.flowerCrown);
      this.el.btnAccBlanket.classList.toggle('active', !!acc.blanket);
      this.el.btnAccRibbons.classList.toggle('active', !!acc.ribbons);
      this.el.btnLongDriveEyes.classList.toggle('active', !!cfg.longDriveEyes);

      this._refreshGearControls(cfg);
      this._refreshBigEyesControls(cfg);
    }

    _refreshGearControls(cfg) {
      const acc = cfg.accessories || {};
      const anyGear = !!(acc.saddle || acc.bridle || acc.legWraps || acc.blanket || acc.flowerCrown || acc.ribbons);
      this.el.gearCustomCard.classList.toggle('hidden', !anyGear);
      if (!anyGear && this.pickerContext && this.pickerContext.kind === 'gear') {
        this.closeColorPicker();
      }
      const gs = Object.assign(
        { tackColor: '#5c341d', blanketColor: '#a84757', accentColor: '#f287a4', blanketPattern: 'plaid', metal: 'gold' },
        cfg.gearStyle || {}
      );
      ['tackColor', 'blanketColor', 'accentColor'].forEach((k) => {
        const dot = document.getElementById('dot-' + k);
        if (dot) dot.style.background = gs[k];
      });
      document.querySelectorAll('[data-gear-color]').forEach((btn) => {
        const isAct = this.pickerContext && this.pickerContext.kind === 'gear' && this.pickerContext.key === btn.dataset.gearColor;
        btn.classList.toggle('active', !!isAct);
      });
      this._markActiveChip(this.el.blanketPatternChips, gs.blanketPattern);
      this._markActiveChip(this.el.gearMetalChips, gs.metal);
    }

    _refreshBigEyesControls(cfg) {
      const active = !!cfg.longDriveEyes;
      this.el.bigEyesCustomCard.classList.toggle('hidden', !active);
      const be = Object.assign({ size: 1.05, style: 'classic', pupilColor: '#111011' }, cfg.bigEyesConfig || {});
      const dot = document.getElementById('dot-pupilColor');
      if (dot) dot.style.background = be.pupilColor;
      document.querySelectorAll('[data-bigeyes-color]').forEach((btn) => {
        const isAct = this.pickerContext && this.pickerContext.kind === 'bigeyes' && this.pickerContext.key === btn.dataset.bigeyesColor;
        btn.classList.toggle('active', !!isAct);
      });
      this._markActiveChip(this.el.bigEyesSizeChips, String(be.size), true);
      this._markActiveChip(this.el.bigEyesStyleChips, be.style);
    }

    _markActiveChip(container, value, numeric) {
      container.querySelectorAll('.chip').forEach((chip) => {
        const match = numeric
          ? Math.abs(parseFloat(chip.dataset.value) - parseFloat(value)) < 0.05
          : chip.dataset.value === value;
        chip.classList.toggle('active', match);
      });
    }

    _refreshSceneDots() {
      const theme = P.Presets.getResolvedTheme(this.app.state.scenery);
      const keys = ['skyTop', 'skyBottom', 'grassNear'];
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        const dot = document.getElementById('dot-' + k);
        if (dot) dot.style.background = theme[k];
      }
      document.querySelectorAll('[data-scene-color]').forEach((btn) => {
        const isAct =
          this.pickerContext &&
          this.pickerContext.kind === 'scene' &&
          this.pickerContext.key === btn.dataset.sceneColor;
        btn.classList.toggle('active', !!isAct);
      });
    }

    refreshSceneryPanel() {
      const sc = this.app.state.scenery;
      this.el.themeGrid.querySelectorAll('.theme-card').forEach((c) => {
        c.classList.toggle('active', !sc.liveTimeSync && c.dataset.themeId === sc.themeId);
      });
      this._refreshSceneDots();
      this.el.btnToggleLiveSky.classList.toggle('active', !!sc.liveTimeSync);
      this.el.btnToggleParticles.classList.toggle('active', !!sc.ambientParticles);
      this.el.btnToggleFence.classList.toggle('active', !!sc.showFenceAndTrees);
      this.el.btnToggleAutonomy.classList.toggle('active', !!sc.autonomousHerd);
    }

    updateSelectionBars() {
      if (this.app.treats.modeActive || this.el.toolbar.classList.contains('hidden')) {
        this.hideSelectionBars();
        return;
      }

      const pair = this.app.herd.getSelectedPair();
      const first = this.app.herd.getSelectedHorse();

      if (!first) {
        this.pairingMode = false;
        this.hideSelectionBars();
        return;
      }

      // If herd dropped down to 1 horse, exit pairing mode cleanly
      if (this.app.herd.horses.length < 2) {
        this.pairingMode = false;
      }

      if (pair) {
        this.pairingMode = false;
        this.el.pill.classList.add('hidden');
        this.el.pairPickBar.classList.add('hidden');
        this.el.pairPill.classList.remove('hidden');

        this.el.pairDotA.style.background = pair[0].config.coat;
        this.el.pairLabelA.textContent = pair[0].config.name;
        this.el.pairDotB.style.background = pair[1].config.coat;
        this.el.pairLabelB.textContent = pair[1].config.name;

        // Show special Kiss button whenever Ana/Bubu & Seby/Dudu are paired!
        const isLovePair = this.app.herd.isSpecialLovePair(pair[0], pair[1]);
        this.el.btnPairKiss.classList.toggle('hidden', !isLovePair);

        const activeKind =
          pair[0].social && pair[0].social.partnerId === pair[1].config.id
            ? pair[0].social.kind
            : null;
        this.el.pairPill.querySelectorAll('[data-social]').forEach((b) => {
          b.classList.toggle('active', b.dataset.social === activeKind);
        });
        return;
      }

      if (this.pairingMode) {
        this.el.pill.classList.add('hidden');
        this.el.pairPill.classList.add('hidden');
        this.el.pairPickBar.classList.remove('hidden');
        this.el.pickDotA.style.background = first.config.coat;
        this.el.pickLabelA.textContent = first.config.name;
        return;
      }

      // Single selected horse bar
      this.el.pairPickBar.classList.add('hidden');
      this.el.pairPill.classList.add('hidden');
      this.el.pill.classList.remove('hidden');

      const canPair = this.app.herd.horses.length >= 2;
      this.el.pillPairDivider.classList.toggle('hidden', !canPair);
      this.el.btnStartPair.classList.toggle('hidden', !canPair);
      this.updateHorsePillState(first);
    }

    updateHorsePill(horse) {
      this.updateSelectionBars();
    }

    updateHorsePillState(horse) {
      this.el.pillDot.style.background = horse.config.coat;
      this.el.pillLabel.textContent = horse.config.name;
      this.el.pill.querySelectorAll('.pill-btn[data-action]').forEach((b) => {
        const a = b.dataset.action;
        if (a === 'idle' || a === 'walk' || a === 'trot' || a === 'gallop') {
          b.classList.toggle('active', horse.gaitMode === a);
        }
      });
    }

    hideSelectionBars() {
      this.el.pill.classList.add('hidden');
      this.el.pairPickBar.classList.add('hidden');
      this.el.pairPill.classList.add('hidden');
    }

    hideHorsePill() {
      this.hideSelectionBars();
    }
  }

  P.UIController = UIController;
})();
