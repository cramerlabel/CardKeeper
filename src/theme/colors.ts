export const COLOR_SCHEMES = [
  {
    id: 'green',
    label: 'Classic Green',
    description: 'The original card-table palette',
  },
  {
    id: 'ocean',
    label: 'Ocean Blue',
    description: 'Deep blue with bright turquoise accents',
  },
  {
    id: 'dark',
    label: 'Midnight Dark',
    description: 'Low-glare charcoal with warm highlights',
  },
] as const;

export type ColorScheme = (typeof COLOR_SCHEMES)[number]['id'];

export interface ColorPalette {
  readonly felt: string;
  readonly feltDark: string;
  readonly feltLight: string;
  readonly surface: string;
  readonly surfaceRaised: string;
  readonly border: string;
  readonly borderStrong: string;
  readonly gold: string;
  readonly goldDark: string;
  readonly cream: string;
  readonly textPrimary: string;
  readonly textSecondary: string;
  readonly textOnAccent: string;
  readonly danger: string;
  readonly success: string;
  readonly cardRed: string;
  readonly cardBlack: string;
  readonly overlay: string;
  readonly boardWood: string;
  readonly boardRim: string;
  readonly boardHole: string;
  readonly boardLine: string;
  readonly pegRed: string;
  readonly pegBlue: string;
  readonly pegGreen: string;
}

const semanticColors = {
  cardRed: '#C8372D',
  cardBlack: '#1C1C1E',
  overlay: 'rgba(0, 0, 0, 0.5)',
  boardWood: '#6B4226',
  boardRim: '#B5834F',
  boardHole: '#120A04',
  boardLine: '#F7EBCB',
  pegRed: '#FF8577',
  pegBlue: '#6EC1FF',
  pegGreen: '#6FE39A',
} as const;

export const colorPalettes = {
  green: {
    felt: '#0B3D2E',
    feltDark: '#072A20',
    feltLight: '#13513E',
    surface: '#124A39',
    surfaceRaised: '#195A46',
    border: '#2A7560',
    borderStrong: '#4F9C85',
    gold: '#EBC35E',
    goldDark: '#B98F2E',
    cream: '#F7F1E1',
    textPrimary: '#F7F1E1',
    textSecondary: '#B7CBC2',
    textOnAccent: '#1B1405',
    danger: '#FF9488',
    success: '#7BE0A6',
    ...semanticColors,
  },
  ocean: {
    felt: '#073B4C',
    feltDark: '#042A38',
    feltLight: '#0E5668',
    surface: '#0A4A5D',
    surfaceRaised: '#126276',
    border: '#2D7D8E',
    borderStrong: '#68B7C5',
    gold: '#82E5DA',
    goldDark: '#3EA99F',
    cream: '#F3FBFC',
    textPrimary: '#F3FBFC',
    textSecondary: '#B9DCE1',
    textOnAccent: '#032A2D',
    danger: '#FF9A90',
    success: '#7DE6C3',
    ...semanticColors,
  },
  dark: {
    felt: '#111317',
    feltDark: '#090A0D',
    feltLight: '#20242A',
    surface: '#181B20',
    surfaceRaised: '#24282F',
    border: '#353B44',
    borderStrong: '#747F8D',
    gold: '#E4C46F',
    goldDark: '#A98C3F',
    cream: '#F5F1E8',
    textPrimary: '#F5F1E8',
    textSecondary: '#BBC1C8',
    textOnAccent: '#171307',
    danger: '#FF9D94',
    success: '#83DDA7',
    ...semanticColors,
  },
} as const satisfies Record<ColorScheme, ColorPalette>;

export const colors = colorPalettes.green;

export type ColorToken = keyof ColorPalette;

export function isColorScheme(value: unknown): value is ColorScheme {
  return COLOR_SCHEMES.some((scheme) => scheme.id === value);
}
