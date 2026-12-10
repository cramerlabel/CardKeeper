import {
  computeHandResults,
  getConfig,
  type HandInput,
  type HandRecord,
} from '@/games/spades/engine';

import { buildSpadesHistory } from './history';

const PLAYERS = ['Alice', 'Bob', 'Cara', 'Dee'] as const;
const ctx = { firstDealer: 3 as const, config: getConfig(500, true) };

function record(number: number, input: HandInput): HandRecord {
  return { id: `hand-${number}`, number, input };
}

const madeWithNil: HandInput = [
  { kind: 'bid', bid: 6, tricks: 6 },
  { kind: 'bid', bid: 3, tricks: 4 },
  { kind: 'nil', bid: 0, tricks: 0 },
  { kind: 'bid', bid: 4, tricks: 3 },
];

const missedNil: HandInput = [
  { kind: 'bid', bid: 4, tricks: 3 },
  { kind: 'bid', bid: 4, tricks: 4 },
  { kind: 'nil', bid: 0, tricks: 1 },
  { kind: 'blindNil', bid: 0, tricks: 5 },
];

const bagPenalty: HandInput = [
  { kind: 'bid', bid: 1, tricks: 11 },
  { kind: 'bid', bid: 5, tricks: 1 },
  { kind: 'bid', bid: 1, tricks: 0 },
  { kind: 'bid', bid: 5, tricks: 1 },
];

describe('buildSpadesHistory', () => {
  it('returns no rows for an empty game', () => {
    expect(buildSpadesHistory([], PLAYERS)).toEqual([]);
  });

  it('builds newest-first team contract, score, total and bag data', () => {
    const results = computeHandResults([record(1, madeWithNil), record(2, bagPenalty)], ctx);
    const rows = buildSpadesHistory(results, PLAYERS);

    expect(rows.map(({ id, handNumber }) => ({ id, handNumber }))).toEqual([
      { id: 'hand-2', handNumber: 2 },
      { id: 'hand-1', handNumber: 1 },
    ]);
    expect(rows[1]).toMatchObject({
      dealer: 3,
      dealerName: 'Dee',
      teams: [
        {
          team: 0,
          label: 'Alice & Cara',
          bidLabel: '6+Nil',
          tricks: 6,
          points: 160,
          runningTotal: 160,
          bags: 0,
          missedContract: false,
        },
        {
          team: 1,
          label: 'Bob & Dee',
          bidLabel: '7',
          tricks: 7,
          points: 70,
          runningTotal: 70,
          bags: 0,
          missedContract: false,
        },
      ],
      missedContract: false,
      bagPenalty: false,
    });
    expect(rows[0].teams.map(({ runningTotal }) => runningTotal)).toEqual([189, -30]);
  });

  it('marks made and failed Nil and Blind Nil by player', () => {
    const rows = buildSpadesHistory(
      computeHandResults([record(1, madeWithNil), record(2, missedNil)], ctx),
      PLAYERS,
    );

    expect(rows[0].nilBadges).toEqual([
      {
        player: 2,
        playerName: 'Cara',
        team: 0,
        kind: 'nil',
        label: 'Nil',
        made: false,
        status: 'failed',
      },
      {
        player: 3,
        playerName: 'Dee',
        team: 1,
        kind: 'blindNil',
        label: 'Blind Nil',
        made: false,
        status: 'failed',
      },
    ]);
    expect(rows[1].nilBadges).toEqual([
      {
        player: 2,
        playerName: 'Cara',
        team: 0,
        kind: 'nil',
        label: 'Nil',
        made: true,
        status: 'made',
      },
    ]);

    const blindInput: HandInput = [
      { kind: 'bid', bid: 6, tricks: 6 },
      { kind: 'bid', bid: 7, tricks: 7 },
      { kind: 'nil', bid: 0, tricks: 0 },
      { kind: 'blindNil', bid: 0, tricks: 0 },
    ];
    expect(
      buildSpadesHistory(computeHandResults([record(3, blindInput)], ctx), PLAYERS)[0].nilBadges,
    ).toEqual([
      {
        player: 2,
        playerName: 'Cara',
        team: 0,
        kind: 'nil',
        label: 'Nil',
        made: true,
        status: 'made',
      },
      {
        player: 3,
        playerName: 'Dee',
        team: 1,
        kind: 'blindNil',
        label: 'Blind Nil',
        made: true,
        status: 'made',
      },
    ]);
  });

  it('flags missed contracts and a penalty while retaining signed points', () => {
    const setup: HandInput = [
      { kind: 'bid', bid: 1, tricks: 5 },
      { kind: 'bid', bid: 1, tricks: 4 },
      { kind: 'bid', bid: 1, tricks: 0 },
      { kind: 'bid', bid: 1, tricks: 4 },
    ];
    const results = computeHandResults([record(1, setup), record(2, bagPenalty)], ctx);
    const [row] = buildSpadesHistory(results, PLAYERS);

    expect(row.missedContract).toBe(true);
    expect(row.bagPenalty).toBe(true);
    expect(row.teams[0]).toMatchObject({
      bagPenalty: 100,
      points: -71,
      runningTotal: -48,
      bags: 2,
    });
    expect(row.teams[1]).toMatchObject({ missedContract: true });
  });
});
