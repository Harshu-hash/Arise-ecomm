const DEFAULT_COUNT = 24;
const LOTTIE_ACCENT_COUNT = 16;
const FULL_CIRCLE_RAD = Math.PI * 2;
const HALF_TURN_DEG = 180;
const ARM_COUNT = 6;
const GOLDEN_STEP = 0.61803398875;
const X_MARGIN = 0.04;
const X_SPAN = 0.92;
const DOUBLE = 2;
const PRECISION = 2;
const SVG_CENTER = 12;
const PHASE_SEED_MULTIPLIER = 0.371;
const SIZE_SEED_MULTIPLIER = 0.529;
const PALETTE_SEED_PRIME = 7;
const SIGN_FLIP = -1;

export const HEADER_ANIMATION_IDS = [
  'NONE',
  'WINTER',
  'HOLI',
  'DIWALI',
  'SPRING',
  'AUTUMN',
  'FESTIVE',
  'MONSOON',
];

const fmt = n => n.toFixed(PRECISION);

const buildCrystalPath = (armLen, branches) => {
  const parts = [];
  for (let k = 0; k < ARM_COUNT; k += 1) {
    const angle = (k * FULL_CIRCLE_RAD) / ARM_COUNT;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    parts.push(
      `M ${SVG_CENTER} ${SVG_CENTER} L ${fmt(SVG_CENTER + cosA * armLen)} ${fmt(SVG_CENTER + sinA * armLen)}`,
    );
    branches.forEach(branch => {
      const bx = SVG_CENTER + cosA * branch.at;
      const by = SVG_CENTER + sinA * branch.at;
      const offsetRad = (branch.angleDeg * Math.PI) / HALF_TURN_DEG;
      const lx = bx + Math.cos(angle - offsetRad) * branch.len;
      const ly = by + Math.sin(angle - offsetRad) * branch.len;
      const rx = bx + Math.cos(angle + offsetRad) * branch.len;
      const ry = by + Math.sin(angle + offsetRad) * branch.len;
      parts.push(`M ${fmt(lx)} ${fmt(ly)} L ${fmt(bx)} ${fmt(by)} L ${fmt(rx)} ${fmt(ry)}`);
    });
  }
  return parts.join(' ');
};

const CRYSTAL_ARM_0 = 8.5;
const CRYSTAL_ARM_1 = 9.2;

export const HEADER_SVG_SHAPES = {
  crystal0: {
    mode: 'stroke',
    d: buildCrystalPath(CRYSTAL_ARM_0, [{ at: 4.8, len: 2.8, angleDeg: 52 }]),
  },
  crystal1: {
    mode: 'stroke',
    d: buildCrystalPath(CRYSTAL_ARM_1, [
      { at: 4.0, len: 2.9, angleDeg: 54 },
      { at: 6.6, len: 2.0, angleDeg: 50 },
    ]),
  },
  splash0: {
    mode: 'fill',
    d: 'M12 4.5C14.8 4.5 16.5 6.4 18 8.2C19.8 9.2 20.5 12 19 14.3C17.8 16.1 16.4 18.8 13.4 19.2C10.5 19.6 7.8 18.1 6.2 15.8C4.4 13.3 4.8 9.8 7.2 7.8C8.9 6.3 10.1 4.5 12 4.5Z',
  },
  splash1: {
    mode: 'fill',
    d: 'M11.5 5.2C13.6 4.8 15.7 6.5 15.4 8.8C15.1 10.7 13.3 11.9 11.4 11.7C9.4 11.5 7.9 9.7 8.4 7.7C8.8 6.1 9.9 5.5 11.5 5.2ZM16.8 13.2C18.3 13.1 19.4 14.4 19.1 15.9C18.8 17.3 17.2 18.1 15.8 17.5C14.5 17 14.1 15.4 14.8 14.3C15.3 13.6 16 13.2 16.8 13.2ZM7.4 14.2C8.6 14 9.6 15 9.4 16.3C9.2 17.4 8 18.1 6.9 17.7C5.8 17.3 5.4 16 6 15C6.3 14.5 6.8 14.3 7.4 14.2Z',
  },
  sparkle: {
    mode: 'fill',
    d: 'M12 2.5L13.9 9.6L21 11.5L13.9 13.4L12 20.5L10.1 13.4L3 11.5L10.1 9.6Z',
  },
  lantern: {
    mode: 'fill',
    d: 'M8.5 5.5C8.5 3.8 10 2.8 12 2.8C14 2.8 15.5 3.8 15.5 5.5L16.8 13.2C16.8 15.2 14.8 16.8 12 16.8C9.2 16.8 7.2 15.2 7.2 13.2ZM10 17.6H14L13.3 20.2H10.7Z',
  },
  petal0: {
    mode: 'fill',
    d: 'M12 3.2C15.6 5.8 18.2 10.6 16.6 15.5C15.5 18.6 13.6 20.4 12 20.8C10.4 20.4 8.5 18.6 7.4 15.5C5.8 10.6 8.4 5.8 12 3.2Z',
  },
  petal1: {
    mode: 'fill',
    d: 'M12 4C14.8 4.2 17.6 7.2 17.2 11.6C16.8 15.8 14.2 19.2 11.6 20C9.4 18.6 7.2 14.8 7.2 11C7.2 6.8 9.4 3.8 12 4Z',
  },
  leaf0: {
    mode: 'fill',
    d: 'M12 2.5L13.8 7.5L18.8 6.4L16.2 10.8L20.5 13.4L15.4 14.8L16.2 18.2L12.7 16.6V21.5H11.3V16.6L7.8 18.2L8.6 14.8L3.5 13.4L7.8 10.8L5.2 6.4L10.2 7.5Z',
  },
  leaf1: {
    mode: 'fill',
    d: 'M12 2.6C16.4 6.2 18.2 11.8 15.2 16.6C14.1 18.3 13 19.2 12.6 19.6V21.6H11.4V19.6C11 19.2 9.9 18.3 8.8 16.6C5.8 11.8 7.6 6.2 12 2.6Z',
  },
  ribbon: {
    mode: 'fill',
    d: 'M6.5 4.2C9.5 3.6 12.8 5.2 13.8 8.4C14.7 11.2 16.8 13.1 19.2 13.6L17.6 18.4C13.9 17.6 11 15 9.8 11.1C9.1 8.8 7.3 7.8 5.2 8.2Z',
  },
};

export const THEME_CONFIGS = {
  WINTER: {
    direction: 'down',
    count: DEFAULT_COUNT,
    slantDeg: 0,
    layers: [
      { duration: 13500, sizeMin: 4.5, sizeMax: 6.5, opacityMin: 0.62, opacityMax: 0.8, swayAmp: 8, kind: 'bokeh' },
      { duration: 10500, sizeMin: 8.5, sizeMax: 10.5, opacityMin: 0.82, opacityMax: 0.95, swayAmp: -11, kind: 'svg', shape: 'crystal0' },
      { duration: 8200, sizeMin: 10.5, sizeMax: 13.0, opacityMin: 0.78, opacityMax: 0.92, swayAmp: 14, kind: 'svg', shape: 'crystal1' },
      { duration: 6000, sizeMin: 12.5, sizeMax: 16.5, opacityMin: 0.5, opacityMax: 0.68, swayAmp: -16, kind: 'bokeh' },
    ],
    palette: [{ fill: 'rgba(255, 255, 255, 0.94)', halo: 'rgba(224, 242, 254, 0.34)' }],
  },
  HOLI: {
    direction: 'down',
    count: LOTTIE_ACCENT_COUNT,
    slantDeg: 0,
    layers: [
      { duration: 15000, sizeMin: 3.5, sizeMax: 5.5, opacityMin: 0.34, opacityMax: 0.54, swayAmp: 12, kind: 'bokeh' },
      { duration: 11800, sizeMin: 4.5, sizeMax: 7.0, opacityMin: 0.36, opacityMax: 0.58, swayAmp: -15, kind: 'bokeh' },
      { duration: 9200, sizeMin: 5.5, sizeMax: 8.5, opacityMin: 0.32, opacityMax: 0.5, swayAmp: 18, kind: 'bokeh' },
      { duration: 7200, sizeMin: 8.0, sizeMax: 12.0, opacityMin: 0.24, opacityMax: 0.4, swayAmp: -18, kind: 'bokeh' },
    ],
    palette: [
      { fill: '#EC4899', halo: 'rgba(236, 72, 153, 0.28)' },
      { fill: '#F97316', halo: 'rgba(249, 115, 22, 0.28)' },
      { fill: '#06B6D4', halo: 'rgba(6, 182, 212, 0.28)' },
      { fill: '#84CC16', halo: 'rgba(132, 204, 22, 0.28)' },
      { fill: '#A855F7', halo: 'rgba(168, 85, 247, 0.28)' },
      { fill: '#FACC15', halo: 'rgba(250, 204, 21, 0.28)' },
    ],
  },
  DIWALI: {
    direction: 'up',
    count: LOTTIE_ACCENT_COUNT,
    slantDeg: 0,
    layers: [
      { duration: 14000, sizeMin: 4.0, sizeMax: 6.0, opacityMin: 0.42, opacityMax: 0.62, swayAmp: 7, kind: 'bokeh' },
      { duration: 10800, sizeMin: 8.5, sizeMax: 11.0, opacityMin: 0.56, opacityMax: 0.74, swayAmp: -10, kind: 'svg', shape: 'sparkle' },
      { duration: 8800, sizeMin: 11.5, sizeMax: 14.5, opacityMin: 0.58, opacityMax: 0.76, swayAmp: 11, kind: 'svg', shape: 'lantern' },
      { duration: 6800, sizeMin: 8.5, sizeMax: 12.5, opacityMin: 0.36, opacityMax: 0.52, swayAmp: -12, kind: 'bokeh' },
    ],
    palette: [
      { fill: '#FDE047', halo: 'rgba(251, 191, 36, 0.34)' },
      { fill: '#F59E0B', halo: 'rgba(245, 158, 11, 0.32)' },
      { fill: '#FFFBEB', halo: 'rgba(253, 224, 71, 0.36)' },
      { fill: '#FB923C', halo: 'rgba(251, 146, 60, 0.30)' },
    ],
  },
  SPRING: {
    direction: 'down',
    count: LOTTIE_ACCENT_COUNT,
    slantDeg: 0,
    layers: [
      { duration: 14500, sizeMin: 4.0, sizeMax: 6.0, opacityMin: 0.34, opacityMax: 0.54, swayAmp: 12, kind: 'bokeh' },
      { duration: 11200, sizeMin: 9.0, sizeMax: 12.0, opacityMin: 0.44, opacityMax: 0.64, swayAmp: -16, kind: 'svg', shape: 'petal0' },
      { duration: 8800, sizeMin: 10.5, sizeMax: 13.5, opacityMin: 0.42, opacityMax: 0.62, swayAmp: 18, kind: 'svg', shape: 'petal1' },
      { duration: 6800, sizeMin: 9.5, sizeMax: 13.5, opacityMin: 0.28, opacityMax: 0.46, swayAmp: -18, kind: 'bokeh' },
    ],
    palette: [
      { fill: '#FBCFE8', halo: 'rgba(251, 207, 232, 0.34)' },
      { fill: '#F9A8D4', halo: 'rgba(249, 168, 212, 0.30)' },
      { fill: '#FFF1F2', halo: 'rgba(255, 228, 230, 0.36)' },
      { fill: '#FED7AA', halo: 'rgba(254, 215, 170, 0.30)' },
    ],
  },
  AUTUMN: {
    direction: 'down',
    count: LOTTIE_ACCENT_COUNT,
    slantDeg: 0,
    layers: [
      { duration: 14500, sizeMin: 4.0, sizeMax: 6.0, opacityMin: 0.34, opacityMax: 0.54, swayAmp: 11, kind: 'bokeh' },
      { duration: 11400, sizeMin: 10.0, sizeMax: 13.0, opacityMin: 0.44, opacityMax: 0.64, swayAmp: -16, kind: 'svg', shape: 'leaf0' },
      { duration: 9000, sizeMin: 11.0, sizeMax: 14.0, opacityMin: 0.42, opacityMax: 0.62, swayAmp: 18, kind: 'svg', shape: 'leaf1' },
      { duration: 7000, sizeMin: 10.0, sizeMax: 14.0, opacityMin: 0.26, opacityMax: 0.44, swayAmp: -18, kind: 'bokeh' },
    ],
    palette: [
      { fill: '#D97706', halo: 'rgba(217, 119, 6, 0.28)' },
      { fill: '#DC2626', halo: 'rgba(220, 38, 38, 0.26)' },
      { fill: '#EA580C', halo: 'rgba(234, 88, 12, 0.28)' },
      { fill: '#EAB308', halo: 'rgba(234, 179, 8, 0.30)' },
    ],
  },
  FESTIVE: {
    direction: 'down',
    count: LOTTIE_ACCENT_COUNT,
    slantDeg: 0,
    layers: [
      { duration: 13400, sizeMin: 4.0, sizeMax: 6.0, opacityMin: 0.34, opacityMax: 0.54, swayAmp: 9, kind: 'bokeh' },
      { duration: 10200, sizeMin: 8.5, sizeMax: 11.5, opacityMin: 0.44, opacityMax: 0.64, swayAmp: -12, kind: 'svg', shape: 'sparkle' },
      { duration: 8200, sizeMin: 10.0, sizeMax: 13.0, opacityMin: 0.42, opacityMax: 0.62, swayAmp: 15, kind: 'svg', shape: 'ribbon' },
      { duration: 6400, sizeMin: 10.5, sizeMax: 14.0, opacityMin: 0.28, opacityMax: 0.46, swayAmp: -16, kind: 'bokeh' },
    ],
    palette: [
      { fill: '#FDE047', halo: 'rgba(253, 224, 71, 0.32)' },
      { fill: '#FB7185', halo: 'rgba(251, 113, 133, 0.28)' },
      { fill: '#34D399', halo: 'rgba(52, 211, 153, 0.28)' },
      { fill: '#60A5FA', halo: 'rgba(96, 165, 250, 0.28)' },
      { fill: '#FFFFFF', halo: 'rgba(254, 249, 195, 0.36)' },
    ],
  },
  MONSOON: {
    direction: 'slant',
    count: LOTTIE_ACCENT_COUNT,
    slantDeg: 13,
    layers: [
      { duration: 5400, sizeMin: 11, sizeMax: 16, opacityMin: 0.24, opacityMax: 0.38, swayAmp: 0, kind: 'streak' },
      { duration: 4000, sizeMin: 14, sizeMax: 20, opacityMin: 0.3, opacityMax: 0.46, swayAmp: 0, kind: 'streak' },
      { duration: 3100, sizeMin: 17, sizeMax: 24, opacityMin: 0.34, opacityMax: 0.52, swayAmp: 0, kind: 'streak' },
      { duration: 10200, sizeMin: 9, sizeMax: 14, opacityMin: 0.16, opacityMax: 0.28, swayAmp: 10, kind: 'bokeh' },
    ],
    palette: [
      { fill: 'rgba(255, 255, 255, 0.82)', halo: 'rgba(186, 230, 253, 0.26)' },
      { fill: 'rgba(224, 242, 254, 0.85)', halo: 'rgba(186, 230, 253, 0.24)' },
    ],
  },
};

const fract = value => value - Math.floor(value);

export const buildThemeParticles = (themeId, customCount) => {
  const config = THEME_CONFIGS[themeId];
  if (!config) {
    return [];
  }
  const total = customCount ?? config.count;

  return Array.from({ length: total }, (_, index) => {
    const layerIndex = index % config.layers.length;
    const layer = config.layers[layerIndex];
    const tSize = fract(index * SIZE_SEED_MULTIPLIER);
    const color = config.palette[(index * PALETTE_SEED_PRIME) % config.palette.length];

    return {
      id: index,
      layerIndex,
      kind: layer.kind,
      shape: layer.shape ?? null,
      xRatio: X_MARGIN + fract(index * GOLDEN_STEP + X_MARGIN) * X_SPAN,
      yRatio: fract(index * PHASE_SEED_MULTIPLIER + (layerIndex / config.layers.length) / DOUBLE),
      size: layer.sizeMin + tSize * (layer.sizeMax - layer.sizeMin),
      opacity: layer.opacityMin + (1 - tSize) * (layer.opacityMax - layer.opacityMin),
      angle: Math.round(tSize * HALF_TURN_DEG * (index % DOUBLE === 0 ? 1 : SIGN_FLIP)),
      color,
    };
  });
};

export { SVG_CENTER };
