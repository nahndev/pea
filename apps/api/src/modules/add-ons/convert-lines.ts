import type { Readable } from 'node:stream';
import { createInterface } from 'node:readline';
import type { ConvertCounts, LineConverter, LogConverterFactory } from './add-ons.types';

/** Converter without state, one record per line */
export const perLine =
  (convertLine: LineConverter): LogConverterFactory =>
  () => ({
    convert: (line) => {
      const record = convertLine(line);
      return record ? [record] : null;
    },
    flush: () => [],
  });

function* write(records: object[], counts: ConvertCounts): Generator<string> {
  for (const record of records) {
    counts.converted += 1;
    yield `${JSON.stringify(record)}\n`;
  }
}

/** Streams `input` line by line through a new converter as NDJSON, counting written records and skipped lines into `counts` */
export async function* convertLines(createConverter: LogConverterFactory, input: Readable, counts: ConvertCounts): AsyncGenerator<string> {
  const converter = createConverter();
  for await (const line of createInterface({ input, crlfDelay: Infinity })) {
    if (!line.trim()) continue;
    let records: object[] | null;
    try {
      records = converter.convert(line);
    } catch {
      records = null;
    }
    if (!records) {
      counts.skipped += 1;
      continue;
    }
    yield* write(records, counts);
  }
  yield* write(converter.flush(), counts);
}
