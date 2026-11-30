'use client';

import type { AnalysisSchema } from '@tomato/constants';
import { cn, Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@tomato/ui';
import { ANALYSIS_SCHEMA_LABEL, analysisSchemaValues } from '../lib/analysis-schema.constants';
import { FieldError } from './field-error';

interface AnalysisSchemaSelectProps<S extends AnalysisSchema> {
  id: string;
  value: S;
  onChange: (schema: S) => void;
  /** Defaults to every schema */
  schemas?: readonly S[];
  error?: string;
  disabled?: boolean;
  className?: string;
}

export function AnalysisSchemaSelect<S extends AnalysisSchema = AnalysisSchema>({
  id,
  value,
  onChange,
  schemas = analysisSchemaValues as readonly AnalysisSchema[] as readonly S[],
  error,
  disabled,
  className,
}: AnalysisSchemaSelectProps<S>) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>Schema</Label>
      <Select value={value} onValueChange={(next) => onChange(next as S)} disabled={disabled}>
        <SelectTrigger id={id} className={cn('w-full', className)} aria-invalid={Boolean(error)} aria-describedby={`${id}-error`}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {schemas.map((schema) => (
            <SelectItem key={schema} value={schema}>
              {ANALYSIS_SCHEMA_LABEL[schema]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
}
