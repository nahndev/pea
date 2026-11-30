import { validateCronExpression } from 'cron';
import { ValidateBy } from 'class-validator';

export function IsCronExpression() {
  return ValidateBy({
    name: 'isCronExpression',
    validator: { validate: (value: unknown) => typeof value === 'string' && validateCronExpression(value).valid },
  });
}
