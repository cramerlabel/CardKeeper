import { useMemo } from 'react';
import { StyleSheet, type ImageStyle, type TextStyle, type ViewStyle } from 'react-native';

import { useSettingsStore } from '@/settings';

import { colorPalettes, colors, type ColorPalette, type ColorToken } from './colors';

type ThemeStyle = ImageStyle | TextStyle | ViewStyle;
type ThemeStyles = Record<string, ThemeStyle>;

const greenTokensByValue = Object.entries(colors).reduce<Record<string, ColorToken>>(
  (values, [token, color]) => {
    values[color] = token as ColorToken;
    return values;
  },
  {},
);

// Existing shared styles are authored from the default palette; remap only centralized token values.
export function createThemedStyles<T extends ThemeStyles>(baseStyles: T, palette: ColorPalette): T {
  const themed = Object.fromEntries(
    Object.entries(baseStyles).map(([name, value]) => {
      const style = StyleSheet.flatten(value);
      if (!style) return [name, value];

      const colorsReplaced = Object.fromEntries(
        Object.entries(style).map(([property, propertyValue]) => {
          const token =
            typeof propertyValue === 'string' ? greenTokensByValue[propertyValue] : undefined;
          return [property, token ? palette[token] : propertyValue];
        }),
      );
      return [name, colorsReplaced];
    }),
  ) as T;

  return StyleSheet.create(themed);
}

export function useTheme(): { colors: ColorPalette };
export function useTheme<T extends ThemeStyles>(baseStyles: T): { colors: ColorPalette; styles: T };
export function useTheme<T extends ThemeStyles>(
  baseStyles?: T,
): { colors: ColorPalette; styles?: T } {
  const colorScheme = useSettingsStore((settings) => settings.colorScheme);
  const palette = colorPalettes[colorScheme];
  const styles = useMemo(
    () => (baseStyles ? createThemedStyles(baseStyles, palette) : undefined),
    [baseStyles, palette],
  );
  return { colors: palette, styles };
}
