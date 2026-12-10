import { COLOR_SCHEMES, colorPalettes, colors } from './colors';
import { radius, spacing } from './spacing';
import { shadows } from './shadows';
import { typography } from './typography';

export const theme = { colors, typography, spacing, radius, shadows } as const;

export type Theme = typeof theme;

export { colors, colorPalettes, COLOR_SCHEMES, radius, shadows, spacing, typography };
export { useTheme } from './useTheme';
export type { ColorPalette, ColorScheme, ColorToken } from './colors';
export type { RadiusToken, SpacingToken } from './spacing';
export type { ShadowToken } from './shadows';
export type { TypographyToken } from './typography';
