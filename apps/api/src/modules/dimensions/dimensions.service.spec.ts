import { ErrorCode } from '@tomato/constants';
import type { Dimension } from '../../generated/client';
import { DimensionsRepository } from './dimensions.repository';
import { DimensionsService, toDimensionValues } from './dimensions.service';

describe('DimensionsService', () => {
  const at = new Date('2026-12-01T00:00:00.000Z');
  const dimension = (overrides: Partial<Dimension> = {}): Dimension => ({
    id: 'd-1',
    type: 'tid',
    value: '42',
    alias: null,
    firstSeenAt: at,
    lastSeenAt: at,
    createdAt: at,
    updatedAt: at,
    ...overrides,
  });
  const responseOf = async (promise: Promise<unknown>) => ((await promise.catch((e: Error) => e)) as { getResponse: () => unknown }).getResponse();

  let dimensionsRepository: jest.Mocked<Pick<DimensionsRepository, 'findById' | 'findByIds' | 'update' | 'save'>>;
  let dimensionsService: DimensionsService;

  beforeEach(() => {
    dimensionsRepository = {
      findById: jest.fn().mockResolvedValue(dimension()),
      findByIds: jest.fn(),
      update: jest.fn().mockImplementation(async (id: string, data: Partial<Dimension>) => dimension({ id, ...data })),
      save: jest.fn(),
    };
    dimensionsService = new DimensionsService(dimensionsRepository as unknown as DimensionsRepository);
  });

  it('saves each value once and links the facts to their ids', async () => {
    dimensionsRepository.save.mockResolvedValue([dimension(), dimension({ id: 'd-2', type: 'aid', value: '7' })]);

    const links = await dimensionsService.link([[{ type: 'tid', value: '42', count: 3, measure: 900 }], undefined, [{ type: 'tid', value: '42', count: 1 }, { type: 'aid', value: '7', count: 1 }]]);

    expect(dimensionsRepository.save).toHaveBeenCalledWith([{ type: 'tid', value: '42' }, { type: 'aid', value: '7' }], expect.any(Date));
    expect(links).toEqual([
      [{ dimensionId: 'd-1', count: 3, measure: 900 }],
      [],
      [{ dimensionId: 'd-1', count: 1, measure: null }, { dimensionId: 'd-2', count: 1, measure: null }],
    ]);
  });

  it('skips the database without values', async () => {
    await expect(dimensionsService.link([undefined, []])).resolves.toEqual([[], []]);
    expect(dimensionsRepository.save).not.toHaveBeenCalled();
  });

  it('sets or clears an alias', async () => {
    await expect(dimensionsService.updateAlias('d-1', 'Acme')).resolves.toMatchObject({ id: 'd-1', alias: 'Acme' });
    expect(dimensionsRepository.update).toHaveBeenCalledWith('d-1', { alias: 'Acme' });
  });

  it('throws DIMENSION_NOT_FOUND for a missing dimension', async () => {
    dimensionsRepository.findById.mockResolvedValue(null);
    await expect(responseOf(dimensionsService.updateAlias('missing', null))).resolves.toEqual({ code: ErrorCode.DIMENSION_NOT_FOUND });
  });

  it('orders the values of a fact by type, then most frequent first', () => {
    const values = toDimensionValues([
      { count: 1, measure: null, dimension: dimension({ id: 'a', type: 'aid', value: '7' }) },
      { count: 2, measure: null, dimension: dimension({ id: 't1', value: '1' }) },
      { count: 9, measure: 450, dimension: dimension({ id: 't2', value: '2', alias: 'Acme' }) },
    ]);
    expect(values).toEqual([
      { id: 't2', type: 'tid', value: '2', alias: 'Acme', count: 9, measure: 450 },
      { id: 't1', type: 'tid', value: '1', alias: null, count: 2 },
      { id: 'a', type: 'aid', value: '7', alias: null, count: 1 },
    ]);
  });
});
