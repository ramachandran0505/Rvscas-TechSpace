// A legacy date is a campus calendar day, not a midnight appointment.
export const day = e => String(e.date || '').slice(0, 10);
export const timed = e => !!(e.startTime && e.endTime && e.endTime > e.startTime);
export const start = e => Date.parse(day(e) + 'T' + (timed(e) ? e.startTime : '00:00') + ':00+05:30');
export const finish = e => timed(e) ? Date.parse(day(e) + 'T' + e.endTime + ':00+05:30') : start(e) + 86400000;
export function calendarRange(e) {
  const stamp = ms => new Date(ms).toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  if (timed(e)) return stamp(start(e)) + '/' + stamp(finish(e));
  const date = day(e).replaceAll('-', '');
  return date + '/' + stamp(Date.parse(day(e)) + 86400000).slice(0, 8);
}
