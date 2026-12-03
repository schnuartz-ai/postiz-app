// Posting times in Postiz are minutes of the UTC day, recurring daily.
// Return the first shared time strictly after the saved date, or +24 hours
// if at least one channel has no matching posting time.
const DAY = 24 * 60 * 60 * 1000;
const MINUTE = 60 * 1000;

export const nextSharedSlot = (
  after: number,
  channels: ReadonlyArray<ReadonlyArray<{ time: number }> | undefined>
): number => {
  const validTimes = (times: ReadonlyArray<{ time: number }> | undefined) =>
    new Set((times || []).map((slot) => slot.time).filter(
      (minute) => Number.isInteger(minute) && minute >= 0 && minute < 1440
    ));
  const [first, ...rest] = channels.map(validTimes);
  const shared = [...(first || [])].filter(
    (minute) => rest.every((times) => times.has(minute))
  ).sort((a, b) => a - b);
  if (!shared.length) return after + DAY;
  const start = Math.floor(after / DAY) * DAY;
  const next = shared.find((minute) => start + minute * MINUTE > after);
  return next === undefined
    ? start + DAY + shared[0] * MINUTE
    : start + next * MINUTE;
};
