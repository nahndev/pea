import { convertWith } from './add-ons.testing';
import { perLine } from './convert-lines';

describe('convertLines', () => {
  it('writes one NDJSON line per converted line and counts skipped ones', async () => {
    const result = await convertWith(perLine((line) => (line === 'bad' ? null : { line })), 'a\r\n\nbad\n  \nb');

    expect(result).toEqual({ converted: 2, skipped: 1, content: '{"line":"a"}\n{"line":"b"}\n' });
  });

  it('skips a line the converter throws on', async () => {
    const result = await convertWith(perLine(() => {
      throw new Error('boom');
    }), 'a');

    expect(result).toEqual({ converted: 0, skipped: 1, content: '' });
  });

  it('writes the records a converter holds back, merged or flushed, and creates one converter per run', async () => {
    const createConverter = jest.fn(() => {
      let held: string | undefined;
      return {
        convert: (line: string) => {
          if (line === 'hold') {
            held = line;
            return [];
          }
          const records = [held ? { line, held } : { line }];
          held = undefined;
          return records;
        },
        flush: () => (held ? [{ held }] : []),
      };
    });

    await expect(convertWith(createConverter, 'hold\na\nhold')).resolves.toEqual({
      converted: 2,
      skipped: 0,
      content: '{"line":"a","held":"hold"}\n{"held":"hold"}\n',
    });
    await convertWith(createConverter, 'a');
    expect(createConverter).toHaveBeenCalledTimes(2);
  });
});
