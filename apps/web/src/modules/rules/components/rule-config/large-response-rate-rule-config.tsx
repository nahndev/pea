'use client';

import type { RuleConfigProps } from '../../rules.types';
import { RuleConfigForm } from './rule-config-form';

const FIELDS = ['maxKb', 'maxPercent'] as const;

export function LargeResponseRateRuleConfig({ rule }: RuleConfigProps) {
  return (
    <RuleConfigForm
      rule={rule}
      fields={FIELDS}
      hint="An issue is created when the share of responses larger than the max size is above the max share. Needs response sizes in the log."
    />
  );
}
