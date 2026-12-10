import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import { BidPicker } from './BidPicker';

jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('@/utils/haptics', () => ({
  haptics: {
    tap: jest.fn(),
    selection: jest.fn(),
    success: jest.fn(),
    warning: jest.fn(),
  },
}));

async function renderBidPicker(blindNilEnabled: boolean): Promise<ReactTestRenderer> {
  let renderer!: ReactTestRenderer;
  await act(async () => {
    renderer = create(
      <BidPicker name="Alice" value={null} blindNilEnabled={blindNilEnabled} onChange={() => {}} />,
    );
  });
  return renderer;
}

describe('Spades hand-entry components', () => {
  it('hides Blind Nil when disabled and keeps every numeric bid tappable', async () => {
    const disabled = await renderBidPicker(false);
    const labels = disabled.root
      .findAll((node) => typeof node.props.accessibilityLabel === 'string')
      .map((button) => button.props.accessibilityLabel);

    expect(labels).toContain('Alice bid Nil');
    expect(labels).toContain('Alice bid 4');
    expect(labels).not.toContain('Alice bid Blind Nil');
    expect(new Set(labels.filter((label) => /^Alice bid \d+$/.test(label))).size).toBe(13);

    const enabled = await renderBidPicker(true);
    const enabledLabels = enabled.root
      .findAll((node) => typeof node.props.accessibilityLabel === 'string')
      .map((button) => button.props.accessibilityLabel);
    expect(enabledLabels).toContain('Alice bid Blind Nil');
  });
});
