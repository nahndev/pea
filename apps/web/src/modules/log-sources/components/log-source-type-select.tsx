'use client';

import { LogSourceType } from '@tomato/constants';
import { Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@tomato/ui';
import { FieldError } from '@/shared/components/field-error';
import { LOG_SOURCE_TYPE_LABEL } from '../log-sources.constants';

interface LogSourceTypeSelectProps {
  value: LogSourceType;
  onChange: (type: LogSourceType) => void;
  error?: string;
  disabled?: boolean;
}

export function LogSourceTypeSelect({ value, onChange, error, disabled }: LogSourceTypeSelectProps) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor="type">How to load the file?</Label>
      <Select value={value} onValueChange={(next) => onChange(next as LogSourceType)} disabled={disabled}>
        <SelectTrigger id="type" className="w-56" aria-invalid={Boolean(error)} aria-describedby="type-error">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {Object.values(LogSourceType).map((type) => (
            <SelectItem key={type} value={type}>
              {LOG_SOURCE_TYPE_LABEL[type]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <FieldError id="type-error" message={error} />
    </div>
  );
}
