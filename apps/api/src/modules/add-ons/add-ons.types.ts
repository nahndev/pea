import type { AnalysisSchema } from '@tomato/constants';
import type { AddOnManifest } from '@tomato/types';

export type LogAnalysisSchema = Exclude<AnalysisSchema, typeof AnalysisSchema.DATABASE>;

/** One input line → one output record, `null` to skip the line */
export type LineConverter = (line: string) => object | null;

/** Converts the lines of one upload, may hold records back to merge them with later lines */
export interface LogConverter {
  /** Records to write after `line`, held ones included; `null` to skip the line */
  convert(line: string): object[] | null;
  /** Records still held once every line is read */
  flush(): object[];
}

/** Called once per upload, so held records never leak between uploads */
export type LogConverterFactory = () => LogConverter;

/** Default export of `plugins/<id>/index.ts` */
export interface AddOnPlugin {
  manifest: AddOnManifest;
  /** Implementation of each `manifest.converters[].id` */
  converters: Record<string, LogConverterFactory>;
}

export interface ConvertCounts {
  converted: number;
  skipped: number;
}
