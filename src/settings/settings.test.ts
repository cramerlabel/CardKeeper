import { DEFAULT_SETTINGS, sanitizeSettings } from './settings';

describe('sanitizeSettings', () => {
  it('keeps valid values', () => {
    expect(sanitizeSettings({ hapticsEnabled: false, colorScheme: 'ocean' })).toEqual({
      hapticsEnabled: false,
      colorScheme: 'ocean',
    });
    expect(sanitizeSettings({ hapticsEnabled: true, colorScheme: 'dark' })).toEqual({
      hapticsEnabled: true,
      colorScheme: 'dark',
    });
  });

  it.each([undefined, null, 'x', 7, [], {}, { hapticsEnabled: 'no', colorScheme: 'sepia' }])(
    'falls back to defaults for %p',
    (raw) => {
      expect(sanitizeSettings(raw)).toEqual(DEFAULT_SETTINGS);
    },
  );
});
