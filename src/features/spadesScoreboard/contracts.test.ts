import type { DraftBid } from '@/games/spades/store';

import { describeBidTotalHint, describeContract } from './contracts';

const numeric = (bid: number): DraftBid => ({ kind: 'bid', bid });
const nil = (): DraftBid => ({ kind: 'nil', bid: 0 });
const blindNil = (): DraftBid => ({ kind: 'blindNil', bid: 0 });

describe('describeContract', () => {
  it('returns a plain combined bid for two numeric bidders', () => {
    expect(describeContract([numeric(3), numeric(4), numeric(4), numeric(2)], 0)).toEqual({
      text: 'Bid 7',
      teamBidTotal: 7,
      complete: true,
    });
  });

  it('puts Nil labels beside the partner bid total', () => {
    expect(describeContract([numeric(6), numeric(3), nil(), numeric(4)], 0)).toEqual({
      text: 'Nil + 6',
      teamBidTotal: 6,
      complete: true,
    });
    expect(describeContract([nil(), numeric(4), numeric(4), blindNil()], 0)).toEqual({
      text: 'Nil + 4',
      teamBidTotal: 4,
      complete: true,
    });
  });

  it('describes one or two Nil contracts and excludes Nil from the total', () => {
    expect(describeContract([blindNil(), numeric(4), numeric(4), nil()], 1)).toEqual({
      text: 'Nil + 4',
      teamBidTotal: 4,
      complete: true,
    });
    expect(describeContract([nil(), nil(), blindNil(), numeric(3)], 0)).toEqual({
      text: 'Nil + Blind Nil',
      teamBidTotal: 0,
      complete: true,
    });
  });

  it('waits when the team is missing either bid', () => {
    expect(describeContract([numeric(3), numeric(4), null, numeric(2)], 0)).toEqual({
      text: 'Waiting for bids',
      teamBidTotal: null,
      complete: false,
    });
    expect(describeContract(null, 1).text).toBe('Waiting for bids');
  });
});

describe('describeBidTotalHint', () => {
  it.each([
    [[numeric(3), numeric(3), numeric(3), numeric(2)], 11, 'underbid', 'Underbid by 2'],
    [[numeric(4), numeric(3), numeric(3), numeric(3)], 13, 'exact', 'Exact bid'],
    [[numeric(4), numeric(4), numeric(3), numeric(3)], 14, 'overbid', 'Overbid by 1'],
  ] as const)('describes %s as %s total bids', (bids, total, status, text) => {
    const hint = describeBidTotalHint(bids);
    expect(hint).toMatchObject({ total, status });
    expect(hint.text).toContain(text);
    expect(hint.text).toContain('13');
  });

  it('waits until every player has a saved bid', () => {
    expect(describeBidTotalHint([numeric(4), null, numeric(3), numeric(3)])).toEqual({
      total: null,
      text: 'Waiting for all bids',
      status: 'waiting',
    });
  });
});
