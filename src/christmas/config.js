/** The whole Christmas edition hangs off this switch: set `on` to false after the holidays. */
export const CHRISTMAS = { on: true };

/** Days until 25 December in the visitor's own time zone; 0 on the day, null once it has passed. */
export function daysToChristmas(now = new Date()) {
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.round((Date.UTC(now.getFullYear(), 11, 25) - today) / 864e5);
  return days < 0 ? null : days;
}
