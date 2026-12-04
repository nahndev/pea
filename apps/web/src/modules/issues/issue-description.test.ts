import { describe, expect, it } from 'vitest';
import { tokenizeDescription } from './issue-description';
import { DescriptionTokenType } from './issues.constants';

const formatted = (text: string) =>
  tokenizeDescription(text)
    .filter(({ type }) => type !== DescriptionTokenType.TEXT)
    .map(({ type, text: part }) => [type, part]);

describe('tokenizeDescription', () => {
  it('keeps every character in order', () => {
    const text = 'Ran 105 times in one request of POST /api/platform/clients, above 100';
    expect(
      tokenizeDescription(text)
        .map(({ text: part }) => part)
        .join(''),
    ).toBe(text);
  });

  it('finds numbers', () => {
    expect(formatted('Ran 105 times, above 1,500')).toEqual([
      [DescriptionTokenType.NUMBER, '105'],
      [DescriptionTokenType.NUMBER, '1,500'],
    ]);
  });

  it('finds a method with its URL, without the trailing punctuation', () => {
    const [token] = tokenizeDescription('POST /api/platform/clients, above 100');
    expect(token).toEqual({ type: DescriptionTokenType.ENDPOINT, text: 'POST /api/platform/clients', head: 'POST', tail: ' /api/platform/clients' });
  });

  it('finds paths', () => {
    expect(formatted('Slow page /admin/users/{id}. See config/packages/doctrine.yaml')).toEqual([
      [DescriptionTokenType.PATH, '/admin/users/{id}'],
      [DescriptionTokenType.PATH, 'config/packages/doctrine.yaml'],
    ]);
  });

  it('finds class paths and splits off the class name', () => {
    const token = tokenizeDescription('Thrown by App\\Message\\ProcessMessage').at(-1);
    expect(token).toEqual({ type: DescriptionTokenType.CLASS, text: 'App\\Message\\ProcessMessage', head: 'App\\Message\\', tail: 'ProcessMessage' });
  });

  it('finds numbers with a unit', () => {
    expect(formatted('P95 is 5000ms, above 1.5 s and 12%')).toEqual([
      [DescriptionTokenType.MEASURE, '5000ms'],
      [DescriptionTokenType.MEASURE, '1.5 s'],
      [DescriptionTokenType.MEASURE, '12%'],
    ]);
    expect(tokenizeDescription('5000ms')[0]).toMatchObject({ head: '5000', tail: 'ms' });
  });

  it('finds code lines and splits off the line', () => {
    const [token] = tokenizeDescription('src/Repository/MetriqueRepository.php:380 raised it');
    expect(token).toEqual({
      type: DescriptionTokenType.CODE_LINE,
      text: 'src/Repository/MetriqueRepository.php:380',
      head: 'src/Repository/MetriqueRepository.php',
      tail: ':380',
    });
  });

  it('leaves digits inside words alone', () => {
    expect(formatted('P95 failure on id_1 for v2')).toEqual([]);
  });
});
