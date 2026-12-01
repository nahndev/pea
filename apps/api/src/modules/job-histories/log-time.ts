import { MS_PER_HOUR } from './job-histories.constants';

/** `runAt` shifted by the job offsets: days on the calendar of the API time zone (`TZ`), then hours */
export const toLogTime = (runAt: Date, offsetDay: number, offsetTime: number): Date => {
  const at = new Date(runAt);
  at.setDate(at.getDate() + offsetDay);
  return new Date(at.getTime() + offsetTime * MS_PER_HOUR);
};
