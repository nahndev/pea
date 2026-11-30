import { formatPhpDate } from './php-date';

describe('formatPhpDate', () => {
  const date = new Date(2026, 0, 3, 9, 7, 5, 42);

  it.each([
    ['Y-m-d', '2026-01-03'],
    ['H-i-s', '09-07-05'],
    ['Ymd_His', '20260103_090705'],
    ['y.n.j', '26.1.3'],
    ['D-l-N-w', 'Sat-Saturday-6-6'],
    ['jS', '3rd'],
    ['F-M', 'January-Jan'],
    ['z-t-L', '2-31-0'],
    ['W-o', '01-2026'],
    ['g-G-h-a-A', '9-9-09-am-AM'],
    ['v-u', '042-042000'],
    ['x', '2026'],
    ['X', '+2026'],
  ])('formats %s', (format, expected) => {
    expect(formatPhpDate(date, format)).toBe(expected);
  });

  it('uses the ISO year of the week', () => {
    expect(formatPhpDate(new Date(2027, 0, 1), 'o-W')).toBe('2026-53');
  });

  it.each([
    [11, 'th'],
    [21, 'st'],
    [22, 'nd'],
    [30, 'th'],
  ])('suffixes day %i with %s', (day, suffix) => {
    expect(formatPhpDate(new Date(2026, 2, day), 'S')).toBe(suffix);
  });

  it('formats the server time zone offset', () => {
    const minutes = -date.getTimezoneOffset();
    const sign = minutes < 0 ? '-' : '+';
    const hours = String(Math.trunc(Math.abs(minutes) / 60)).padStart(2, '0');
    const rest = String(Math.abs(minutes) % 60).padStart(2, '0');

    expect(formatPhpDate(date, 'O|P')).toBe(`${sign}${hours}${rest}|${sign}${hours}:${rest}`);
  });

  it('formats the unix timestamp', () => {
    expect(formatPhpDate(date, 'U')).toBe(String(Math.floor(date.getTime() / 1000)));
  });
});
