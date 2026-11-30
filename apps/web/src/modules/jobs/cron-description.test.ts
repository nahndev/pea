import { describe, expect, it } from 'vitest';
import { describeCron } from './cron-description';

describe('describeCron', () => {
  it.each([
    ['0 1 * * *', 'Every day at 01:00'],
    ['30 9 * * 1-5', 'Monday to Friday at 09:30'],
    ['0 6 * * 0', 'Every Sunday at 06:00'],
    ['0 6 * * 7', 'Every Sunday at 06:00'],
    ['15 3 1 * *', 'Every month on day 1 at 03:15'],
    ['5 * * * *', 'Every hour at minute 5'],
    ['*/15 * * * *', 'Every 15 minutes'],
    ['*/1 * * * *', 'Every minute'],
  ])('describes %s', (expression, description) => {
    expect(describeCron(expression)).toBe(description);
  });

  it.each(['0 1 * 6 *', '0 1,13 * * *', '0 0 1 * 1', '0 0 0 1 * *', '61 1 * * *', '0 1 * * 1,3'])('leaves %s undescribed', (expression) => {
    expect(describeCron(expression)).toBeNull();
  });
});
