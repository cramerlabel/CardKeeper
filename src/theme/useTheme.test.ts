import { StyleSheet } from 'react-native';

import { colorPalettes, colors } from './colors';
import { createThemedStyles } from './useTheme';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

describe('createThemedStyles', () => {
  const baseStyles = StyleSheet.create({
    card: {
      backgroundColor: colors.surface,
      borderColor: colors.gold,
      shadowColor: '#000',
    },
  });

  it.each(['ocean', 'dark'] as const)('maps green tokens to the %s palette', (scheme) => {
    const themed = createThemedStyles(baseStyles, colorPalettes[scheme]);

    expect(StyleSheet.flatten(themed.card)).toMatchObject({
      backgroundColor: colorPalettes[scheme].surface,
      borderColor: colorPalettes[scheme].gold,
      shadowColor: '#000',
    });
  });
});
