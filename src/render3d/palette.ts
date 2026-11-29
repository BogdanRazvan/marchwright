/**
 * How a KayKit atlas colour is repainted for a unit: cloth to its hues, steel to gold, the hands
 * to the figure's skin, and everything through the grim grade (spec 0016). Pure (no DOM), so the
 * rules are unit-tested; `models.ts` runs them over each atlas once.
 */

/**
 * The grim grade every colour goes through (the atlas here, built pieces in figure.ts): colours
 * lose some saturation and light, like old oil paint under candlelight.
 */
export const GRIM = { sat: 0.5, light: 0.78, warm: 0.06 } as const;

export interface Palette {
  /** Main cloth hue; null keeps the texture's own colours (accent may still apply). */
  readonly hue: number | null;
  /** Hue for cool-toned (accent) cloth swatches; null follows `hue`. */
  readonly accent: number | null;
  /** Lightness multiplier for recoloured cloth. */
  readonly tone: number;
  /** Steel turns to gold. */
  readonly gild: boolean;
  /** Skin swatches (hands) take this tone; null keeps the model's own. */
  readonly skin: string | null;
  /** The grim grade (spec 0016) on every colour but skin. */
  readonly grim: boolean;
}

export function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h *= 60;
  return [h, s, l];
}

export function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const k = (n: number): number => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number): number => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0), f(8), f(4)];
}

/** Lightness of the KayKit skin swatch the hands are painted in (a skin tone maps onto it). */
const SKIN_L = 0.78;

function hexHsl(hex: string): [number, number, number] {
  const n = parseInt(hex.replace('#', ''), 16);
  return rgbToHsl(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

/** Steel and other near greys: warm greys (hue about 30) must not pass for skin. */
const isSteel = (s: number, l: number): boolean => s < 0.16 && l > 0.32 && l < 0.92;
/**
 * The KayKit skin swatches, measured in the atlases: peach, very saturated and light, e.g.
 * (246, 192, 156). Brown leather (178, 112, 82) and warm steel (151, 143, 134) are not.
 */
const isSkin = (h: number, s: number, l: number): boolean => h >= 15 && h <= 35 && s >= 0.7 && l >= 0.68;

/** A non-skin colour: recoloured cloth, or null to keep it. */
function cloth(h: number, s: number, l: number, p: Palette): [number, number, number] | null {
  const wood = h >= 18 && h <= 45 && l < 0.45;
  if (s < 0.22 || wood) return null;
  const cool = h >= 150 && h < 300;
  const target = cool && p.accent !== null ? p.accent : p.hue;
  return target === null ? null : hslToRgb(target, Math.min(1, s * 1.05), Math.min(0.92, l * p.tone));
}

/**
 * The colour an atlas colour (0..255 channels) becomes, as 0..1 channels, or null to keep it.
 * Order matters: gilded steel first, then skin, then cloth; the grim grade goes over all but skin.
 */
export function atlasColour(r: number, g: number, b: number, p: Palette): [number, number, number] | null {
  const [h, s, l] = rgbToHsl(r / 255, g / 255, b / 255);
  let out: [number, number, number] | null;
  if (p.gild && isSteel(s, l)) out = hslToRgb(42, 0.62, l * 0.82);
  else if (isSkin(h, s, l)) {
    if (p.skin === null) return null;
    const [sh, ss, sl] = hexHsl(p.skin);
    return hslToRgb(sh, ss, Math.min(0.95, sl * (l / SKIN_L)));
  } else out = cloth(h, s, l, p);
  if (!p.grim) return out;
  const [hh, ss, ll] = out ? rgbToHsl(...out) : [h, s, l];
  return hslToRgb(hh, ss * GRIM.sat, ll * GRIM.light);
}
