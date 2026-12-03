import { nextSharedSlot } from '@gitroom/helpers/utils/next.shared.slot';

describe('next common posting slot', () => {
  const slots = (...times: number[]) => times.map((time) => ({ time }));
  const time = (iso: string) => Date.parse(iso);
  const base = time('2026-12-03T06:00:00Z'); // 07:00 CET

  it('chooses the earliest strictly later time shared by all selected channels', () => {
    expect(nextSharedSlot(base, [
      slots(360, 480, 600, 720), slots(360, 540, 600), slots(600, 660)
    ])).toBe(time('2026-12-03T10:00:00Z'));
  });

  it('wraps into the next day after the last common slot', () => {
    expect(nextSharedSlot(time('2026-12-03T20:00:00Z'), [
      slots(360, 600), slots(360, 600)
    ])).toBe(time('2026-12-04T06:00:00Z'));
  });

  it('falls back to exactly 24 hours with no shared time or missing configuration', () => {
    expect(nextSharedSlot(base, [slots(360), slots(600)])).toBe(base + 86400000);
    expect(nextSharedSlot(base, [slots(360), undefined])).toBe(base + 86400000);
    expect(nextSharedSlot(base, [])).toBe(base + 86400000);
  });

  it('handles one channel, duplicates, unordered and invalid slot values', () => {
    expect(nextSharedSlot(base, [slots(720, 600, 600, 360, -1, 1440, 480.5)]))
      .toBe(time('2026-12-03T10:00:00Z'));
  });

  it('keeps strict UTC slot ordering over a daylight-saving transition', () => {
    expect(nextSharedSlot(time('2027-03-27T23:45:00Z'), [
      slots(60, 120), slots(60, 120)
    ])).toBe(time('2027-03-28T01:00:00Z'));
  });
});
