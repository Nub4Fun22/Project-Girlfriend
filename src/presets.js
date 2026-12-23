(function () {
  const P = (window.Pasture = window.Pasture || {});

  const STORAGE_KEY = 'cozy_pasture_horses_v1';

  const COAT_PRESETS = [
    {
      id: 'bay',
      name: 'Warm Bay',
      coat: '#8b4c2b',
      mane: '#1f1815',
      tail: '#1f1815',
      hooves: '#292320',
      eyes: '#382214',
      markingColor: '#f6f1ea',
      faceMarking: 'star',
      legMarking: 'socks',
      pattern: 'solid',
    },
    {
      id: 'dapple_grey',
      name: 'Dapple Grey',
      coat: '#c6c9ce',
      mane: '#eef0f3',
      tail: '#dfe2e7',
      hooves: '#5a5856',
      eyes: '#2d231d',
      markingColor: '#f8f8fa',
      faceMarking: 'blaze',
      legMarking: 'none',
      pattern: 'dapples',
    },
    {
      id: 'palomino',
      name: 'Palomino',
      coat: '#d8a556',
      mane: '#f7efd9',
      tail: '#f4ebd0',
      hooves: '#6c5a46',
      eyes: '#3b2416',
      markingColor: '#fcf8ef',
      faceMarking: 'stripe',
      legMarking: 'socks',
      pattern: 'solid',
    },
    {
      id: 'chestnut',
      name: 'Chestnut',
      coat: '#a94f2a',
      mane: '#7c3219',
      tail: '#7c3219',
      hooves: '#44322a',
      eyes: '#3d2213',
      markingColor: '#f8f2ea',
      faceMarking: 'blaze',
      legMarking: 'stockings',
      pattern: 'solid',
    },
    {
      id: 'friesian',
      name: 'Friesian',
      coat: '#262427',
      mane: '#141315',
      tail: '#141315',
      hooves: '#1d1b1c',
      eyes: '#2a1d17',
      markingColor: '#f3f1ed',
      faceMarking: 'none',
      legMarking: 'none',
      pattern: 'solid',
    },
    {
      id: 'buckskin',
      name: 'Buckskin',
      coat: '#c89b62',
      mane: '#211a16',
      tail: '#211a16',
      hooves: '#2a2421',
      eyes: '#362115',
      markingColor: '#f6f1e9',
      faceMarking: 'snip',
      legMarking: 'coronets',
      pattern: 'solid',
    },
    {
      id: 'pinto',
      name: 'Pinto Paint',
      coat: '#7a4429',
      mane: '#f5f0e8',
      tail: '#3a2319',
      hooves: '#5e5045',
      eyes: '#385770',
      markingColor: '#f8f5ef',
      faceMarking: 'blaze',
      legMarking: 'stockings',
      pattern: 'pinto',
    },
    {
      id: 'appaloosa',
      name: 'Appaloosa',
      coat: '#6c4938',
      mane: '#2f211b',
      tail: '#d9d0c5',
      hooves: '#5b5148',
      eyes: '#382216',
      markingColor: '#f5efe6',
      faceMarking: 'star',
      legMarking: 'coronets',
      pattern: 'appaloosa',
    },
    {
      id: 'cremello',
      name: 'Cremello',
      coat: '#efe3cf',
      mane: '#fbf6ec',
      tail: '#f8f1e4',
      hooves: '#a99781',
      eyes: '#6da2c9',
      markingColor: '#ffffff',
      faceMarking: 'none',
      legMarking: 'none',
      pattern: 'solid',
    },
    {
      id: 'lavender',
      name: 'Lavender',
      coat: '#b8a2cc',
      mane: '#efe6fb',
      tail: '#e5d6f7',
      hooves: '#6f5c82',
      eyes: '#59427a',
      markingColor: '#fbf7ff',
      faceMarking: 'star',
      legMarking: 'socks',
      pattern: 'dapples',
    },
    {
      id: 'starlight',
      name: 'Starlight',
      coat: '#343b5c',
      mane: '#b9cff5',
      tail: '#9fb9eb',
      hooves: '#262b42',
      eyes: '#7cc6f5',
      markingColor: '#e6f0ff',
      faceMarking: 'blaze',
      legMarking: 'socks',
      pattern: 'appaloosa',
    },
    {
      id: 'rose_mist',
      name: 'Rose Mist',
      coat: '#d9a3a8',
      mane: '#fff2f4',
      tail: '#fae4e7',
      hooves: '#8a646a',
      eyes: '#52343d',
      markingColor: '#fff7f8',
      faceMarking: 'stripe',
      legMarking: 'coronets',
      pattern: 'solid',
    },
  ];

  const SWATCH_COLORS = [
    '#8b4c2b', '#a94f2a', '#6b3a22', '#c89b62', '#d8a556', '#efe3cf',
    '#262427', '#5a5758', '#c6c9ce', '#f7f4ee', '#1f1815', '#7c3219',
    '#b8a2cc', '#d9a3a8', '#8ab4d6', '#343b5c', '#5b8a64', '#e5c17b',
  ];

  const SCENERY_THEMES = [
    {
      id: 'sunny',
      name: 'Sunny Meadow',
      skyTop: '#64a5d8',
      skyMid: '#9fd0ec',
      skyBottom: '#e5f0d9',
      sunColor: '#fff5cf',
      sunGlow: 'rgba(255, 241, 184, 0.45)',
      cloudColor: 'rgba(255, 253, 248, 0.86)',
      cloudShadow: 'rgba(176, 202, 224, 0.42)',
      hillFar: '#7fa88e',
      hillMid: '#689966',
      grassFar: '#76a95d',
      grassNear: '#588c46',
      grassHighlight: '#90be66',
      fenceWood: '#8c694a',
      fenceShadow: '#5e432c',
      treeFoliage: '#4c7c48',
      treeHighlight: '#6fa05d',
      ambientLight: 'rgba(255, 246, 220, 0.08)',
      horseTint: '#fff8e6',
      horseTintStrength: 0.06,
      particleType: 'pollen',
      stars: 0,
      celestial: 'sun',
      celestialPos: { x: 0.78, y: 0.18 },
      snowCap: false,
      blossomTrees: false,
    },
    {
      id: 'golden',
      name: 'Golden Hour',
      skyTop: '#4c5782',
      skyMid: '#c47b6a',
      skyBottom: '#f4bd7b',
      sunColor: '#ffdfa0',
      sunGlow: 'rgba(255, 186, 108, 0.55)',
      cloudColor: 'rgba(255, 220, 180, 0.78)',
      cloudShadow: 'rgba(155, 92, 102, 0.45)',
      hillFar: '#7c656e',
      hillMid: '#6c6852',
      grassFar: '#7e7d45',
      grassNear: '#5b6334',
      grassHighlight: '#b09950',
      fenceWood: '#6f4c36',
      fenceShadow: '#422a1d',
      treeFoliage: '#555d35',
      treeHighlight: '#8e7c44',
      ambientLight: 'rgba(255, 182, 102, 0.14)',
      horseTint: '#ffbe73',
      horseTintStrength: 0.14,
      particleType: 'goldMotes',
      stars: 0.2,
      celestial: 'sun',
      celestialPos: { x: 0.24, y: 0.34 },
      snowCap: false,
      blossomTrees: false,
    },
    {
      id: 'night',
      name: 'Starry Night',
      skyTop: '#0d1428',
      skyMid: '#1a2748',
      skyBottom: '#2d3f63',
      sunColor: '#f3f1e2',
      sunGlow: 'rgba(205, 224, 255, 0.34)',
      cloudColor: 'rgba(72, 92, 134, 0.44)',
      cloudShadow: 'rgba(24, 34, 62, 0.55)',
      hillFar: '#22324c',
      hillMid: '#1e353f',
      grassFar: '#26443d',
      grassNear: '#1d3631',
      grassHighlight: '#365e53',
      fenceWood: '#3a3438',
      fenceShadow: '#211d22',
      treeFoliage: '#1c3534',
      treeHighlight: '#2b4d4a',
      ambientLight: 'rgba(120, 160, 235, 0.12)',
      horseTint: '#7ca2e8',
      horseTintStrength: 0.18,
      particleType: 'fireflies',
      stars: 1.0,
      celestial: 'moon',
      celestialPos: { x: 0.76, y: 0.18 },
      snowCap: false,
      blossomTrees: false,
    },
    {
      id: 'winter',
      name: 'Cozy Winter',
      skyTop: '#6c84a3',
      skyMid: '#a9bdd4',
      skyBottom: '#e5ecf2',
      sunColor: '#fff9eb',
      sunGlow: 'rgba(255, 248, 228, 0.4)',
      cloudColor: 'rgba(246, 249, 253, 0.85)',
      cloudShadow: 'rgba(155, 174, 198, 0.4)',
      hillFar: '#9fb4c7',
      hillMid: '#bcccd9',
      grassFar: '#dce6ee',
      grassNear: '#c9d7e3',
      grassHighlight: '#f2f7fb',
      fenceWood: '#6d5646',
      fenceShadow: '#463529',
      treeFoliage: '#46615d',
      treeHighlight: '#dce8f0',
      ambientLight: 'rgba(225, 240, 255, 0.12)',
      horseTint: '#d8e9ff',
      horseTintStrength: 0.08,
      particleType: 'snow',
      stars: 0,
      celestial: 'sun',
      celestialPos: { x: 0.74, y: 0.22 },
      snowCap: true,
      blossomTrees: false,
    },
    {
      id: 'pastel',
      name: 'Pastel Blossom',
      skyTop: '#8aa3d6',
      skyMid: '#d7b5d4',
      skyBottom: '#fae2dc',
      sunColor: '#fff4e3',
      sunGlow: 'rgba(255, 225, 215, 0.45)',
      cloudColor: 'rgba(255, 246, 248, 0.86)',
      cloudShadow: 'rgba(208, 176, 206, 0.4)',
      hillFar: '#a89cb8',
      hillMid: '#8ba88e',
      grassFar: '#88b37c',
      grassNear: '#6d9b66',
      grassHighlight: '#a8cc93',
      fenceWood: '#967668',
      fenceShadow: '#694e44',
      treeFoliage: '#e8a8bd',
      treeHighlight: '#fbd2df',
      ambientLight: 'rgba(255, 220, 232, 0.1)',
      horseTint: '#ffdce8',
      horseTintStrength: 0.08,
      particleType: 'petals',
      stars: 0.1,
      celestial: 'sun',
      celestialPos: { x: 0.72, y: 0.21 },
      snowCap: false,
      blossomTrees: true,
    },
    {
      id: 'rain',
      name: 'Cozy Rain',
      skyTop: '#4c5e73',
      skyMid: '#73879c',
      skyBottom: '#aabbc7',
      sunColor: '#e4edf5',
      sunGlow: 'rgba(210, 226, 240, 0.22)',
      cloudColor: 'rgba(130, 146, 166, 0.85)',
      cloudShadow: 'rgba(66, 78, 96, 0.65)',
      hillFar: '#5f767c',
      hillMid: '#4f6e62',
      grassFar: '#547d58',
      grassNear: '#3e6645',
      grassHighlight: '#6b946a',
      fenceWood: '#614d3d',
      fenceShadow: '#3c2e24',
      treeFoliage: '#385c47',
      treeHighlight: '#50755b',
      ambientLight: 'rgba(165, 195, 220, 0.14)',
      horseTint: '#bfd4e8',
      horseTintStrength: 0.12,
      particleType: 'rain',
      stars: 0,
      celestial: 'none',
      celestialPos: { x: 0.72, y: 0.2 },
      snowCap: false,
      blossomTrees: false,
      isRain: true,
    },
  ];

  const DEFAULT_NAMES = ['Willow', 'Clover', 'Hazel', 'Maple', 'Bramble'];
  const COZY_NAME_IDEAS = [
    'Willow', 'Clover', 'Hazel', 'Maple', 'Bramble', 'Luna',
    'Bella', 'Spirit', 'Cinnamon', 'Daisy', 'Honey', 'Nova',
    'Biscuit', 'Starlight', 'Shadow', 'Peaches',
  ];

  function makeDefaultGearStyle(legacy) {
    const leg = legacy || {};
    const tack = leg.tackColor || '#5c341d';
    const fab = leg.blanketColor || '#a84757';
    const acc = leg.accentColor || '#f287a4';
    const metal = leg.metal || 'gold';
    const bPat = leg.blanketPattern || 'plaid';

    return {
      saddle: Object.assign(
        {
          leatherColor: tack,
          padColor: fab,
          padTrimColor: acc,
          metal,
          style: 'english', // 'english' | 'western'
        },
        leg.saddle || {}
      ),
      bridle: Object.assign(
        {
          leatherColor: tack,
          reinsColor: P.Utils.shiftHex(tack, -8, 2, 0),
          jewelColor: acc,
          metal,
          style: 'classic', // 'classic' | 'halter'
        },
        leg.bridle || {}
      ),
      legWraps: Object.assign(
        {
          color: fab,
          trimColor: '#f8efe2',
          legs: 'all', // 'all' | 'front' | 'hind'
          style: 'polo', // 'polo' | 'boots'
        },
        leg.legWraps || {}
      ),
      blanket: Object.assign(
        {
          color: fab,
          accentColor: acc,
          trimColor: '#f8efe2',
          pattern: bPat, // 'plaid' | 'solid' | 'hearts' | 'stars' | 'stripes'
          metal,
        },
        leg.blanket || {}
      ),
      flowerCrown: Object.assign(
        {
          primaryColor: acc,
          secondaryColor: '#d6c2ff',
          leafColor: '#4e8a48',
          style: 'daisies', // 'daisies' | 'roses' | 'tiara'
        },
        leg.flowerCrown || {}
      ),
      ribbons: Object.assign(
        {
          color: acc,
          trimColor: '#fff2d6',
          placement: 'both', // 'both' | 'mane' | 'tail'
          style: 'bow', // 'bow' | 'braids'
        },
        leg.ribbons || {}
      ),
    };
  }

  function makeHorseConfig(presetId, index) {
    const preset = COAT_PRESETS.find((p) => p.id === presetId) || COAT_PRESETS[index % COAT_PRESETS.length];
    return {
      id: 'horse_' + Date.now().toString(36) + '_' + Math.floor(Math.random() * 10000),
      name: DEFAULT_NAMES[index % DEFAULT_NAMES.length],
      coat: preset.coat,
      mane: preset.mane,
      tail: preset.tail,
      syncTail: preset.mane === preset.tail,
      hooves: preset.hooves,
      eyes: preset.eyes,
      markingColor: preset.markingColor,
      faceMarking: preset.faceMarking,
      legMarking: preset.legMarking,
      pattern: preset.pattern,
      size: index === 1 ? 0.96 : index === 2 ? 1.04 : 1.0,
      seed: 1000 + index * 317 + Math.floor(Math.random() * 500),
      accessories: {
        flowerCrown: false,
        blanket: false,
        ribbons: false,
        saddle: false,
        bridle: false,
        legWraps: false,
      },
      gearStyle: makeDefaultGearStyle(),
      longDriveEyes: false,
      bigEyesConfig: {
        size: 1.05,
        style: 'classic',
        pupilColor: '#111011',
      },
      bond: 15,
    };
  }

  function getDefaultState() {
    return {
      horses: [
        makeHorseConfig('bay', 0),
        makeHorseConfig('dapple_grey', 1),
        makeHorseConfig('palomino', 2),
      ],
      scenery: {
        themeId: 'sunny',
        customColors: {},
        ambientParticles: true,
        showFenceAndTrees: true,
        autonomousHerd: true,
        liveTimeSync: false,
      },
      ui: {
        collapsed: false,
        secretsUnlocked: false,
      },
    };
  }

  function loadState() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return getDefaultState();
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.horses) || parsed.horses.length < 1) {
        return getDefaultState();
      }
      const def = getDefaultState();
      const defaultAcc = {
        flowerCrown: false,
        blanket: false,
        ribbons: false,
        saddle: false,
        bridle: false,
        legWraps: false,
      };
      const defaultBigEyes = {
        size: 1.05,
        style: 'classic',
        pupilColor: '#111011',
      };
      const loadedHorses = parsed.horses.slice(0, 5).map((h) =>
        Object.assign(
          {
            longDriveEyes: false,
            bond: 15,
          },
          h,
          {
            accessories: Object.assign({}, defaultAcc, h.accessories || {}),
            gearStyle: makeDefaultGearStyle(h.gearStyle),
            bigEyesConfig: Object.assign({}, defaultBigEyes, h.bigEyesConfig || {}),
          }
        )
      );
      return {
        horses: loadedHorses,
        scenery: Object.assign({}, def.scenery, parsed.scenery || {}),
        ui: Object.assign({}, def.ui, parsed.ui || {}),
      };
    } catch (e) {
      return getDefaultState();
    }
  }

  function saveState(state) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      // Ignore storage quota / sandbox issues gracefully
    }
  }

  function blendThemes(a, b, t) {
    const mix = P.Utils.mixHex;
    const lerp = P.Utils.lerp;
    return Object.assign({}, t < 0.5 ? a : b, {
      skyTop: mix(a.skyTop, b.skyTop, t),
      skyMid: mix(a.skyMid, b.skyMid, t),
      skyBottom: mix(a.skyBottom, b.skyBottom, t),
      sunColor: mix(a.sunColor, b.sunColor, t),
      hillFar: mix(a.hillFar, b.hillFar, t),
      hillMid: mix(a.hillMid, b.hillMid, t),
      grassFar: mix(a.grassFar, b.grassFar, t),
      grassNear: mix(a.grassNear, b.grassNear, t),
      grassHighlight: mix(a.grassHighlight, b.grassHighlight, t),
      fenceWood: mix(a.fenceWood, b.fenceWood, t),
      fenceShadow: mix(a.fenceShadow, b.fenceShadow, t),
      treeFoliage: mix(a.treeFoliage, b.treeFoliage, t),
      treeHighlight: mix(a.treeHighlight, b.treeHighlight, t),
      stars: lerp(a.stars || 0, b.stars || 0, t),
    });
  }

  function getLiveClockTheme() {
    const now = new Date();
    const hour = now.getHours() + now.getMinutes() / 60;
    const sunny = SCENERY_THEMES.find((t) => t.id === 'sunny');
    const golden = SCENERY_THEMES.find((t) => t.id === 'golden');
    const night = SCENERY_THEMES.find((t) => t.id === 'night');
    const pastel = SCENERY_THEMES.find((t) => t.id === 'pastel');

    let res;
    if (hour >= 5 && hour < 7.5) {
      res = blendThemes(night, pastel, (hour - 5) / 2.5);
      res.celestial = 'sun';
      res.celestialPos = { x: P.Utils.lerp(0.14, 0.25, (hour - 5) / 2.5), y: P.Utils.lerp(0.45, 0.3, (hour - 5) / 2.5) };
    } else if (hour >= 7.5 && hour < 10) {
      res = blendThemes(pastel, sunny, (hour - 7.5) / 2.5);
      res.celestial = 'sun';
      res.celestialPos = { x: P.Utils.lerp(0.25, 0.45, (hour - 7.5) / 2.5), y: P.Utils.lerp(0.3, 0.16, (hour - 7.5) / 2.5) };
    } else if (hour >= 10 && hour < 16.5) {
      res = Object.assign({}, sunny);
      const dayT = (hour - 10) / 6.5;
      res.celestialPos = { x: P.Utils.lerp(0.45, 0.78, dayT), y: 0.15 + Math.pow(dayT - 0.5, 2) * 0.24 };
    } else if (hour >= 16.5 && hour < 19.5) {
      const t = (hour - 16.5) / 3.0;
      res = blendThemes(sunny, golden, t);
      res.celestial = 'sun';
      res.celestialPos = { x: P.Utils.lerp(0.78, 0.86, t), y: P.Utils.lerp(0.22, 0.42, t) };
    } else if (hour >= 19.5 && hour < 21.5) {
      const t = (hour - 19.5) / 2.0;
      res = blendThemes(golden, night, t);
      res.celestial = t > 0.55 ? 'moon' : 'sun';
      res.celestialPos = t > 0.55 ? { x: 0.24, y: 0.24 } : { x: 0.88, y: 0.46 };
    } else {
      res = Object.assign({}, night);
      const nHour = hour >= 21.5 ? hour - 21.5 : hour + 2.5;
      const nT = P.Utils.clamp(nHour / 7.5, 0, 1);
      res.celestial = 'moon';
      res.celestialPos = { x: P.Utils.lerp(0.24, 0.78, nT), y: 0.16 + Math.pow(nT - 0.5, 2) * 0.2 };
    }
    return res;
  }

  function getResolvedTheme(sceneryState) {
    const base = sceneryState.liveTimeSync
      ? getLiveClockTheme()
      : SCENERY_THEMES.find((t) => t.id === sceneryState.themeId) || SCENERY_THEMES[0];
    const custom = sceneryState.customColors || {};
    const theme = Object.assign({}, base);
    if (!sceneryState.liveTimeSync) {
      if (custom.skyTop) theme.skyTop = custom.skyTop;
      if (custom.skyBottom) {
        theme.skyBottom = custom.skyBottom;
        theme.skyMid = P.Utils.mixHex(theme.skyTop, custom.skyBottom, 0.52);
      }
      if (custom.grassNear) {
        theme.grassNear = custom.grassNear;
        theme.grassFar = P.Utils.shiftHex(custom.grassNear, 9, -4, 3);
        theme.grassHighlight = P.Utils.shiftHex(custom.grassNear, 16, 4, 6);
      }
    }
    return theme;
  }

  P.Presets = {
    COAT_PRESETS,
    SWATCH_COLORS,
    SCENERY_THEMES,
    DEFAULT_NAMES,
    COZY_NAME_IDEAS,
    makeDefaultGearStyle,
    makeHorseConfig,
    getDefaultState,
    loadState,
    saveState,
    getResolvedTheme,
  };
})();
