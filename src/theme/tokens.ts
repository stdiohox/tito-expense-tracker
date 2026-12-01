import { Platform } from 'react-native';

import type { CategoryIcon } from '@/domain/types';

/*
 * Tito Finance palette, the same as the web app (expenses.titofinance.com, css/style.css):
 * indigo #272C77 (brand, primary buttons), indigo light #353CA0 (pressed, links, active tab,
 * progress), indigo pale #E6E9FF (tints, selection), gold #C89B3C (the ONE pop: today, active dots,
 * % badges, success), clay #C75D3F for over budget and errors (always with words), on a warm cream
 * base. Light mode follows the web app with more depth: the hero and onboarding are a soft white to
 * indigo pale gradient with a warm gold glow and ink text, glass cards are frosted white (62%) with a
 * white edge, and cards and panels carry the web's soft shadow and hairline edge. The web app has no dark mode; ours keeps the indigo gradient hero and is
 * built from the brand on deep indigo #12143A.
 * Where a web colour is too light to read as text, a deeper shade of the same hue is used for text
 * only (DESIGN.md lists them). Every text and indicator pair here is checked by
 * scripts/check-contrast.mjs (WCAG AA).
 */

export type Palette = {
  ground: string;
  surface: string;
  raised: string;
  ink: string;
  inkSoft: string;
  inkMute: string;
  line: string;
  /** Resting border of text fields: 3:1 against surface and ground (WCAG 1.4.11). */
  fieldBorder: string;
  /** Switch track when off: 3:1 against surface, and the white thumb 3:1 against it. */
  switchOff: string;
  /** Brand surfaces (Home header, onboarding): solid fallback, and the gradient BrandGradient draws. */
  brand: string;
  brandStart: string;
  brandMid: string;
  brandEnd: string;
  /** Soft highlight in the top-right corner of the gradient. */
  brandGlow: string;
  /** Colour the gradient's bottom band fades to (indigo pale in light mode, the ground in dark). */
  brandFade: string;
  onBrand: string;
  onBrandSoft: string;
  /** Glass cards on the gradient: a translucent deep indigo tint (see glass) with a light edge. */
  glassTint: string;
  glassEdge: string;
  /** Interactive accent on ground/surface: links, active tab, progress fills, selection. */
  accent: string;
  /** Primary button fill and its label. */
  button: string;
  onButton: string;
  buttonPressed: string;
  accentTint: string;
  /** The ONE pop (gold). Only on dark or indigo surfaces: today dot, active dots, success mark. */
  pop: string;
  /** The pop as it may appear on this scheme's ground and surface (deeper gold in light, gold in dark). */
  popOnGround: string;
  /** The pop as text on glass cards over the brand gradient (a paler gold, for text only). */
  popOnBrand: string;
  /** Percent badges: background and text. */
  badge: string;
  onBadge: string;
  /**
   * Budget passed (clay; the name is historical). Always paired with words; never an alarm red.
   * Used as text and as the over-budget fill, so in light mode it is the deeper, text-safe clay.
   */
  burgundy: string;
  positive: string;
  danger: string;
  dangerTint: string;
  /** Non-selected bars in charts (3:1 against ground). */
  barMuted: string;
  chartLine: string;
  chartGhost: string;
  /** Snackbar background, its text and its action ("Undo"). */
  toast: string;
  onToast: string;
  toastAction: string;
  /** The onboarding button: indigo with a cream label in light mode (like the web app), a white pill
   * with an indigo label on the gradient in dark mode. */
  welcomeButton: string;
  welcomeButtonPressed: string;
  onWelcomeButton: string;
  /** Switch thumb. */
  thumb: string;
  /** Shadows of the floating elements (DESIGN.md, Shadow Vocabulary). */
  fabShadow: string;
  toastShadow: string;
  /** Keyboard focus outline on the web build (web-focus.ts). */
  focusRing: string;
  /** The floating dock: frosted white glass in both modes (see dockGlass); its content uses the light palette. */
  dock: string;
  /** Initials avatar on the brand gradient: indigo pale disc, deep indigo letters. */
  avatar: string;
  onAvatar: string;
  /** Dims the page behind a bottom sheet (used at 40%). */
  scrim: string;
  /** Soft lift under white cards and panels (the web app's card shadow), as a CSS box-shadow. */
  cardShadow: string;
  /** Budget and progress fills: a left-to-right gradient, both ends 3:1 against the track (line). */
  barStart: string;
  barEnd: string;
};

export const light: Palette = {
  ground: '#FAF6F0',
  surface: '#FFFFFF',
  raised: '#F4EFE5',
  ink: '#1A1815',
  inkSoft: '#4A453E',
  inkMute: '#736C64',
  line: '#E5DFD2',
  fieldBorder: '#8A8278',
  switchOff: '#8A8278',
  brand: '#FFFFFF',
  brandStart: '#FFFFFF',
  brandMid: '#F3F4FF',
  brandEnd: '#E6E9FF',
  brandGlow: '#F1DDAF',
  brandFade: '#FAF6F0',
  onBrand: '#1A1815',
  onBrandSoft: '#4A453E',
  glassTint: '#FFFFFF',
  glassEdge: '#FFFFFF',
  accent: '#353CA0',
  button: '#272C77',
  onButton: '#F4EFE5',
  buttonPressed: '#353CA0',
  accentTint: '#E6E9FF',
  pop: '#A57F2E',
  popOnGround: '#876826',
  popOnBrand: '#876826',
  badge: '#F7EFDD',
  onBadge: '#7A5D22',
  burgundy: '#A74B31',
  positive: '#58754A',
  danger: '#A74B31',
  dangerTint: '#F5E2D9',
  barMuted: '#8489CD',
  chartLine: '#353CA0',
  chartGhost: 'rgba(26,24,21,0.35)',
  toast: '#1A1815',
  onToast: '#FAF6F0',
  toastAction: '#E6E9FF',
  welcomeButton: '#272C77',
  welcomeButtonPressed: '#353CA0',
  onWelcomeButton: '#F4EFE5',
  thumb: '#FFFFFF',
  fabShadow: '#1A1815',
  toastShadow: '#000000',
  focusRing: '#353CA0',
  dock: '#FFFFFF',
  avatar: '#272C77',
  onAvatar: '#F4EFE5',
  scrim: '#1A1815',
  cardShadow: '0px 1px 2px rgba(26,24,21,0.05), 0px 8px 24px rgba(26,24,21,0.07)',
  barStart: '#272C77',
  barEnd: '#6E75CF',
};

export const dark: Palette = {
  ground: '#12143A',
  surface: '#1C1F4F',
  raised: '#252963',
  ink: '#FAF6F0',
  inkSoft: '#C9C3B8',
  inkMute: '#9D968E',
  line: '#34386E',
  fieldBorder: '#6569A2',
  switchOff: '#6569A2',
  brand: '#272C77',
  brandStart: '#1A1D4F',
  brandMid: '#272C77',
  brandEnd: '#353CA0',
  brandGlow: '#E6E9FF',
  brandFade: '#12143A',
  onBrand: '#FFFFFF',
  onBrandSoft: '#E6E9FF',
  glassTint: '#1A1D4F',
  glassEdge: '#FFFFFF',
  accent: '#9599DC',
  button: '#5E65CA',
  onButton: '#FFFFFF',
  buttonPressed: '#353CA0',
  accentTint: '#2A2F6E',
  pop: '#C89B3C',
  popOnGround: '#C89B3C',
  popOnBrand: '#DEC48C',
  badge: '#3A3326',
  onBadge: '#D9B15A',
  burgundy: '#E88A6E',
  positive: '#7CA16B',
  danger: '#E88A6E',
  dangerTint: '#3D2433',
  barMuted: '#6167B5',
  chartLine: '#E6E9FF',
  chartGhost: 'rgba(255,255,255,0.4)',
  toast: '#252963',
  onToast: '#FFFFFF',
  toastAction: '#E6E9FF',
  welcomeButton: '#FFFFFF',
  welcomeButtonPressed: '#E6E9FF',
  onWelcomeButton: '#272C77',
  thumb: '#FFFFFF',
  fabShadow: '#000000',
  toastShadow: '#000000',
  focusRing: '#9599DC',
  dock: '#FFFFFF',
  avatar: '#E6E9FF',
  onAvatar: '#1A1D4F',
  scrim: '#000000',
  cardShadow: '0px 1px 2px rgba(0,0,0,0.3), 0px 8px 24px rgba(0,0,0,0.28)',
  barStart: '#7A80D6',
  barEnd: '#B3B6EE',
};

/**
 * Geometry of the brand gradient, shared by BrandGradient and the contrast check: where the middle
 * stop sits, the peak opacity of the indigo pale top-right glow and of the white bottom-left sheen, and the
 * height of the bottom band (no content sits in it) that fades to brandFade.
 */
export const brandGradient = {
  mid: { light: 0.45, dark: 0.5 },
  glow: { light: 0.55, dark: 0.14 },
  sheen: { light: 0, dark: 0.04 },
  /**
   * Optional white flare in the top-right corner (screen heroes): peak opacity, fading to 0 at
   * flareRadius of the box. Heroes keep text out of that corner, so text contrast is unaffected.
   */
  flare: { light: 0, dark: 0.45 },
  flareRadius: 0.32,
  fade: 28,
} as const;

/**
 * Frosted glass on the gradient: a deep indigo tint, then a white frost over it, and a light edge.
 * 10% frost is the most that keeps white, soft and pale gold text at AA over every point of the
 * gradient (check-contrast.mjs); the frosted look also comes from the edge and a top highlight.
 */
export const glass = {
  tint: { light: 0.62, dark: 0.3 },
  frost: { light: 0, dark: 0.1 },
  edge: { light: 0.9, dark: 0.28 },
} as const;

/**
 * The dock's frosted white glass: fill opacity, and the ink-tinted edge. 94% is the most see-through
 * the dock can be while its grey labels stay at AA even when deep indigo scrolls behind it
 * (check-contrast.mjs); the glass look also comes from the edge, a top highlight and the shadow.
 */
export const dockGlass = {
  fill: { light: 0.94, dark: 0.94 },
  edge: { light: 0.1, dark: 0.1 },
} as const;

/**
 * Category icon colour per scheme (icon discs only); the disc behind it is the same hue at low alpha.
 * The web app's category colours (plum, slate, moss, sand, rose, teal) plus indigo, gold and clay.
 * Where a web colour is too light against its own disc, a deeper (light) or lighter (dark) shade of
 * the same hue is used.
 */
export const categoryColors: Record<CategoryIcon, { light: string; dark: string }> = {
  rent: { light: '#353CA0', dark: '#6E75CF' }, // indigo
  food: { light: '#6B8E5A', dark: '#6B8E5A' }, // moss
  transport: { light: '#4A5B66', dark: '#68808F' }, // slate
  bills: { light: '#A1804C', dark: '#B89968' }, // sand
  airtime: { light: '#2D7A7A', dark: '#328989' }, // teal
  family: { light: '#BF6D84', dark: '#C2748A' }, // rose
  faith: { light: '#8B4A6B', dark: '#AD658A' }, // plum
  personal: { light: '#A57F2F', dark: '#C89B3C' }, // gold
  health: { light: '#C75D3F', dark: '#C75D3F' }, // clay
  entertainment: { light: '#2D7A7A', dark: '#328989' }, // teal
  shopping: { light: '#BF6D84', dark: '#C2748A' }, // rose
  other: { light: '#4A5B66', dark: '#68808F' }, // slate
  savings: { light: '#6B8E5A', dark: '#6B8E5A' }, // moss
  education: { light: '#353CA0', dark: '#6E75CF' }, // indigo
  gift: { light: '#A57F2F', dark: '#C89B3C' }, // gold
  business: { light: '#A1804C', dark: '#B89968' }, // sand
};

/** Minimum touch target: 44 pt on iOS, 48 dp on Android. */
export const TARGET = Platform.select({ android: 48, default: 44 });

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 20, xxl: 24, xxxl: 32, huge: 44 } as const;
export const radius = { s: 8, m: 12, l: 16, xl: 20, xxl: 28, pill: 999 } as const;

/** Outfit in three weights. Its `tnum` feature gives every digit the same width (590 units). */
export const fonts = {
  regular: 'Outfit_400Regular',
  medium: 'Outfit_500Medium',
  semibold: 'Outfit_600SemiBold',
} as const;

/** Type roles (sizes in pt; scaled by the OS font-size setting). Amounts add tabular figures. */
export const type = {
  hero: { fontFamily: fonts.semibold, fontSize: 40, lineHeight: 46, letterSpacing: -0.8 },
  total: { fontFamily: fonts.semibold, fontSize: 44, lineHeight: 50, letterSpacing: -1 },
  largeTitle: { fontFamily: fonts.semibold, fontSize: 32, lineHeight: 38, letterSpacing: -0.5 },
  title: { fontFamily: fonts.semibold, fontSize: 20, lineHeight: 26, letterSpacing: -0.2 },
  headline: { fontFamily: fonts.semibold, fontSize: 17, lineHeight: 22 },
  body: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 22 },
  bodyStrong: { fontFamily: fonts.medium, fontSize: 16, lineHeight: 22 },
  sub: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 19 },
  caption: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16 },
  button: { fontFamily: fonts.semibold, fontSize: 17, lineHeight: 22 },
} as const;
