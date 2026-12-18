export const TimeWord = {
  TODAY: 'today',
  TOMORROW: 'tomorrow',
  YESTERDAY: 'yesterday',
  NOW: 'now',
} as const;

export type TimeWord = (typeof TimeWord)[keyof typeof TimeWord];

export const DAY_OFFSET = {
  [TimeWord.TODAY]: 0,
  [TimeWord.TOMORROW]: 1,
  [TimeWord.YESTERDAY]: -1,
  [TimeWord.NOW]: 0,
} as const satisfies Record<TimeWord, number>;

export const Weekday = {
  SUNDAY: 'sunday',
  MONDAY: 'monday',
  TUESDAY: 'tuesday',
  WEDNESDAY: 'wednesday',
  THURSDAY: 'thursday',
  FRIDAY: 'friday',
  SATURDAY: 'saturday',
} as const;

export type Weekday = (typeof Weekday)[keyof typeof Weekday];

/** Same order as `Date.getDay()` */
export const WEEKDAY_INDEX = {
  [Weekday.SUNDAY]: 0,
  [Weekday.MONDAY]: 1,
  [Weekday.TUESDAY]: 2,
  [Weekday.WEDNESDAY]: 3,
  [Weekday.THURSDAY]: 4,
  [Weekday.FRIDAY]: 5,
  [Weekday.SATURDAY]: 6,
} as const satisfies Record<Weekday, number>;

export const Meridiem = {
  AM: 'am',
  PM: 'pm',
} as const;

export type Meridiem = (typeof Meridiem)[keyof typeof Meridiem];

export const CONNECTORS = ['at', 'on', 'by'] as const;

export const OffsetUnit = {
  MINUTE: 'minute',
  HOUR: 'hour',
  DAY: 'day',
  WEEK: 'week',
} as const;

export type OffsetUnit = (typeof OffsetUnit)[keyof typeof OffsetUnit];

export const OFFSET_UNIT_WORDS = {
  [OffsetUnit.MINUTE]: ['minutes', 'minute', 'mins', 'min', 'm'],
  [OffsetUnit.HOUR]: ['hours', 'hour', 'hrs', 'hr', 'h'],
  [OffsetUnit.DAY]: ['days', 'day', 'd'],
  [OffsetUnit.WEEK]: ['weeks', 'week', 'w'],
} as const satisfies Record<OffsetUnit, readonly string[]>;
