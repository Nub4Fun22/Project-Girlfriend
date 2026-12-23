(function () {
  const P = (window.Pasture = window.Pasture || {});

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function damp(a, b, lambda, dt) {
    return lerp(a, b, 1 - Math.exp(-lambda * dt));
  }

  function wrap01(v) {
    return ((v % 1) + 1) % 1;
  }

  function seededRandom(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function hexToRgb(hex) {
    let h = String(hex || '#8a5233').replace('#', '').trim();
    if (h.length === 3) {
      h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    }
    const n = parseInt(h, 16);
    if (Number.isNaN(n)) return { r: 138, g: 82, b: 51 };
    return {
      r: (n >> 16) & 255,
      g: (n >> 8) & 255,
      b: n & 255,
    };
  }

  function rgbToHex(r, g, b) {
    const toHex = (c) => clamp(Math.round(c), 0, 255).toString(16).padStart(2, '0');
    return '#' + toHex(r) + toHex(g) + toHex(b);
  }

  function rgbToHsl(r, g, b) {
    r /= 255;
    g /= 255;
    b /= 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h = 0;
    let s = 0;
    const l = (max + min) / 2;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case r:
          h = (g - b) / d + (g < b ? 6 : 0);
          break;
        case g:
          h = (b - r) / d + 2;
          break;
        default:
          h = (r - g) / d + 4;
          break;
      }
      h /= 6;
    }
    return { h: h * 360, s: s * 100, l: l * 100 };
  }

  function hslToRgb(h, s, l) {
    h = ((h % 360) + 360) % 360 / 360;
    s = clamp(s, 0, 100) / 100;
    l = clamp(l, 0, 100) / 100;
    if (s === 0) {
      const v = l * 255;
      return { r: v, g: v, b: v };
    }
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    const hue2rgb = (t) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    return {
      r: hue2rgb(h + 1 / 3) * 255,
      g: hue2rgb(h) * 255,
      b: hue2rgb(h - 1 / 3) * 255,
    };
  }

  function rgbToHsv(r, g, b) {
    r /= 255;
    g /= 255;
    b /= 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const d = max - min;
    let h = 0;
    const s = max === 0 ? 0 : d / max;
    const v = max;
    if (d !== 0) {
      switch (max) {
        case r:
          h = (g - b) / d + (g < b ? 6 : 0);
          break;
        case g:
          h = (b - r) / d + 2;
          break;
        default:
          h = (r - g) / d + 4;
          break;
      }
      h /= 6;
    }
    return { h: h * 360, s, v };
  }

  function hsvToRgb(h, s, v) {
    h = ((h % 360) + 360) % 360;
    const c = v * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = v - c;
    let r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; }
    else if (h < 120) { r = x; g = c; }
    else if (h < 180) { g = c; b = x; }
    else if (h < 240) { g = x; b = c; }
    else if (h < 300) { r = x; b = c; }
    else { r = c; b = x; }
    return {
      r: Math.round((r + m) * 255),
      g: Math.round((g + m) * 255),
      b: Math.round((b + m) * 255),
    };
  }

  function hexToHsv(hex) {
    const { r, g, b } = hexToRgb(hex);
    return rgbToHsv(r, g, b);
  }

  function hsvToHex(h, s, v) {
    const { r, g, b } = hsvToRgb(h, s, v);
    return rgbToHex(r, g, b);
  }

  function shiftHex(hex, dl, ds, dh) {
    const { r, g, b } = hexToRgb(hex);
    const hsl = rgbToHsl(r, g, b);
    const rgb = hslToRgb(
      hsl.h + (dh || 0),
      clamp(hsl.s + (ds || 0), 0, 100),
      clamp(hsl.l + (dl || 0), 2, 98)
    );
    return rgbToHex(rgb.r, rgb.g, rgb.b);
  }

  function mixHex(hexA, hexB, t) {
    const a = hexToRgb(hexA);
    const b = hexToRgb(hexB);
    return rgbToHex(lerp(a.r, b.r, t), lerp(a.g, b.g, t), lerp(a.b, b.b, t));
  }

  function hexAlpha(hex, alpha) {
    const { r, g, b } = hexToRgb(hex);
    return `rgba(${r}, ${g}, ${b}, ${clamp(alpha, 0, 1).toFixed(3)})`;
  }

  /**
   * Generates harmonious highlight, shadow, muzzle, inner-ear, and depth-leg tones
   * from any base coat hex (works for realistic equine coats and fantasy pastels).
   */
  function deriveCoatPalette(coatHex, maneHex, tailHex, hoofHex, eyeHex, markingHex) {
    const { r, g, b } = hexToRgb(coatHex);
    const hsl = rgbToHsl(r, g, b);
    const isVeryDark = hsl.l < 22;
    const isVeryLight = hsl.l > 78;

    const highlight = isVeryDark
      ? shiftHex(coatHex, 17, 2, -4)
      : shiftHex(coatHex, isVeryLight ? 7 : 14, -4, 4);

    const mid = coatHex;
    const shadow = isVeryDark
      ? shiftHex(coatHex, -8, -4, -6)
      : shiftHex(coatHex, -14, 6, -6);
    const deepShadow = isVeryDark
      ? shiftHex(coatHex, -12, -5, -8)
      : shiftHex(coatHex, -24, 8, -8);

    // Far legs sit naturally darker for depth separation
    const farLeg = isVeryDark
      ? shiftHex(coatHex, -7, -3, -5)
      : shiftHex(coatHex, -16, 4, -5);

    // Equine muzzles are typically velvety dark grey/brown (or soft dusty rose on pale horses)
    const muzzle = isVeryLight
      ? mixHex(coatHex, '#8c7474', 0.48)
      : mixHex(coatHex, '#261f1e', 0.56);

    const nostril = '#171211';
    const innerEar = isVeryLight
      ? mixHex(coatHex, '#d9a4a4', 0.55)
      : mixHex(coatHex, '#b5817a', 0.34);

    // Mane & tail highlights/shadows
    const maneRgb = hexToRgb(maneHex);
    const maneHsl = rgbToHsl(maneRgb.r, maneRgb.g, maneRgb.b);
    const maneHighlight = shiftHex(maneHex, maneHsl.l < 22 ? 18 : 13, -4, 3);
    const maneShadow = shiftHex(maneHex, -14, 5, -5);

    const tailRgb = hexToRgb(tailHex);
    const tailHsl = rgbToHsl(tailRgb.r, tailRgb.g, tailRgb.b);
    const tailHighlight = shiftHex(tailHex, tailHsl.l < 22 ? 18 : 13, -4, 3);
    const tailShadow = shiftHex(tailHex, -14, 5, -5);

    const hoofHighlight = shiftHex(hoofHex, 15, -4, 0);
    const hoofShadow = shiftHex(hoofHex, -14, 4, 0);

    const dappleLight = isVeryLight
      ? shiftHex(coatHex, -10, -3, -3)
      : shiftHex(coatHex, 13, -6, 3);
    const dappleRim = shiftHex(coatHex, isVeryLight ? -16 : -11, 3, -4);

    return {
      coat: mid,
      highlight,
      shadow,
      deepShadow,
      farLeg,
      muzzle,
      nostril,
      innerEar,
      mane: maneHex,
      maneHighlight,
      maneShadow,
      tail: tailHex,
      tailHighlight,
      tailShadow,
      hoof: hoofHex,
      hoofHighlight,
      hoofShadow,
      eye: eyeHex,
      marking: markingHex || '#f6f1e9',
      dappleLight,
      dappleRim,
      outline: isVeryDark ? '#0e0b0a' : shiftHex(coatHex, -32, 6, -6),
    };
  }

  P.Utils = {
    clamp,
    lerp,
    smoothstep,
    damp,
    wrap01,
    seededRandom,
    hexToRgb,
    rgbToHex,
    rgbToHsl,
    hslToRgb,
    rgbToHsv,
    hsvToRgb,
    hexToHsv,
    hsvToHex,
    shiftHex,
    mixHex,
    hexAlpha,
    deriveCoatPalette,
  };
})();
