import { ErrorCode } from '@tomato/constants';
import type { Identity } from '../../generated/client';
import { IdentitiesRepository } from './identities.repository';
import { IdentitiesService } from './identities.service';

describe('IdentitiesService', () => {
  const at = new Date('2026-12-01T00:00:00.000Z');
  const identity = (overrides: Partial<Identity> = {}): Identity => ({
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

  let identitiesRepository: jest.Mocked<Pick<IdentitiesRepository, 'findById' | 'update' | 'save'>>;
  let identitiesService: IdentitiesService;

  beforeEach(() => {
    identitiesRepository = {
      findById: jest.fn().mockResolvedValue(identity()),
      update: jest.fn().mockImplementation(async (id: string, data: Partial<Identity>) => identity({ id, ...data })),
      save: jest.fn(),
    };
    identitiesService = new IdentitiesService(identitiesRepository as unknown as IdentitiesRepository);
  });

  it('saves each value once and gives its id by type and value', async () => {
    identitiesRepository.save.mockResolvedValue([identity(), identity({ id: 'd-2', type: 'aid', value: '7' })]);

    const ids = await identitiesService.save([{ type: 'tid', value: '42' }, { type: 'aid', value: '7' }, { type: 'tid', value: '42' }]);

    expect(identitiesRepository.save).toHaveBeenCalledWith([{ type: 'tid', value: '42' }, { type: 'aid', value: '7' }], expect.any(Date));
    expect(ids).toEqual(new Map([['tid:42', 'd-1'], ['aid:7', 'd-2']]));
  });

  it('skips the database without values', async () => {
    await expect(identitiesService.save([])).resolves.toEqual(new Map());
    expect(identitiesRepository.save).not.toHaveBeenCalled();
  });

  it('sets or clears an alias', async () => {
    await expect(identitiesService.updateAlias('d-1', 'Acme')).resolves.toMatchObject({ id: 'd-1', alias: 'Acme' });
    expect(identitiesRepository.update).toHaveBeenCalledWith('d-1', { alias: 'Acme' });
  });

  it('throws IDENTITY_NOT_FOUND for a missing identity', async () => {
    identitiesRepository.findById.mockResolvedValue(null);
    await expect(responseOf(identitiesService.updateAlias('missing', null))).resolves.toEqual({ code: ErrorCode.IDENTITY_NOT_FOUND });
  });
});
