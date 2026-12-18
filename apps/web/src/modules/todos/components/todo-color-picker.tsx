'use client';

import { cn, Input, Popover, PopoverContent, PopoverTrigger } from '@tomato/ui';
import { normalizeHexColor } from '../todo-title';
import { TODO_TAG_COLOR_PRESETS } from '../todos.constants';

const NATIVE_INPUT_FALLBACK = '#000000';

interface TodoColorPickerProps {
  value: string;
  onChange: (color: string) => void;
  isInvalid?: boolean;
}

/** Presets, the native picker and a hex input */
export function TodoColorPicker({ value, onChange, isInvalid }: TodoColorPickerProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="Pick a color"
          aria-invalid={isInvalid}
          className={cn('focus-ring size-5 shrink-0 cursor-pointer rounded-full border border-input', isInvalid && 'border-danger')}
          style={{ backgroundColor: value }}
        />
      </PopoverTrigger>
      <PopoverContent align="start" className="grid w-auto gap-2 p-2">
        <div className="grid grid-cols-6 gap-2">
          {TODO_TAG_COLOR_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              aria-label={preset}
              aria-pressed={value.toLowerCase() === preset}
              onClick={() => onChange(preset)}
              className="focus-ring size-6 cursor-pointer rounded-md border border-input motion-base hover:scale-110 aria-pressed:ring-2 aria-pressed:ring-primary aria-pressed:ring-offset-1"
              style={{ backgroundColor: preset }}
            />
          ))}
        </div>
        <div className="flex items-center gap-2">
          <input
            type="color"
            value={normalizeHexColor(value) ?? NATIVE_INPUT_FALLBACK}
            onChange={(event) => onChange(event.target.value)}
            aria-label="Custom color"
            className="size-9 shrink-0 cursor-pointer rounded-md border border-input bg-transparent p-0.5"
          />
          <Input value={value} onChange={(event) => onChange(event.target.value)} aria-label="Hex color" className="h-9 w-full" />
        </div>
      </PopoverContent>
    </Popover>
  );
}
