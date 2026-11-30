const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const NUMBER = /^\d+$/;

const toNumber = (value: string, max: number) => (NUMBER.test(value) && Number(value) <= max ? Number(value) : null);

const pad = (value: number) => String(value).padStart(2, '0');

const weekdayOf = (value: string) => {
  const day = toNumber(value, 7);
  return day === null ? null : WEEKDAYS[day % 7]!;
};

const describeDays = (dayOfWeek: string) => {
  if (dayOfWeek === '*') return 'Every day';
  const [from, to, ...rest] = dayOfWeek.split('-');
  if (rest.length || !from) return null;
  const start = weekdayOf(from);
  if (to === undefined) return start && `Every ${start}`;
  const end = weekdayOf(to);
  return start && end && `${start} to ${end}`;
};

/** Plain words for common 5-field schedules, `null` for anything else */
export function describeCron(expression: string): string | null {
  const fields = expression.trim().split(/\s+/);
  if (fields.length !== 5) return null;
  const [minute, hour, dayOfMonth, month, dayOfWeek] = fields as [string, string, string, string, string];

  const everyMinutes = /^\*\/(\d+)$/.exec(minute);
  if (everyMinutes && [hour, dayOfMonth, month, dayOfWeek].every((field) => field === '*')) {
    return everyMinutes[1] === '1' ? 'Every minute' : `Every ${Number(everyMinutes[1])} minutes`;
  }

  const minuteValue = toNumber(minute, 59);
  if (minuteValue === null || month !== '*') return null;
  if (hour === '*') return dayOfMonth === '*' && dayOfWeek === '*' ? `Every hour at minute ${minuteValue}` : null;

  const hourValue = toNumber(hour, 23);
  if (hourValue === null) return null;
  const time = `${pad(hourValue)}:${pad(minuteValue)}`;

  if (dayOfMonth !== '*') {
    const day = toNumber(dayOfMonth, 31);
    return day && dayOfWeek === '*' ? `Every month on day ${day} at ${time}` : null;
  }
  const days = describeDays(dayOfWeek);
  return days && `${days} at ${time}`;
}
