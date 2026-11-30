'use client';

import { ResourceType } from '@tomato/constants';
import { Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@tomato/ui';
import { FieldError } from '@/shared/components/field-error';
import { RESOURCE_TYPE_LABEL } from '../resources.constants';

interface ResourceTypeSelectProps {
  value: ResourceType;
  onChange: (type: ResourceType) => void;
  error?: string;
  disabled?: boolean;
}

export function ResourceTypeSelect({ value, onChange, error, disabled }: ResourceTypeSelectProps) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor="type">How to load the file?</Label>
      <Select value={value} onValueChange={(next) => onChange(next as ResourceType)} disabled={disabled}>
        <SelectTrigger id="type" className="w-56" aria-invalid={Boolean(error)} aria-describedby="type-error">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {Object.values(ResourceType).map((type) => (
            <SelectItem key={type} value={type}>
              {RESOURCE_TYPE_LABEL[type]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <FieldError id="type-error" message={error} />
    </div>
  );
}
