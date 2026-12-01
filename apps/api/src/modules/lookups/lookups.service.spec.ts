import { DimensionType, ErrorCode, LookupSortField, SortOrder } from '@tomato/constants';
import { type Lookup, Prisma } from '../../generated/client';
import { LookupsRepository } from './lookups.repository';
import { LookupsService } from './lookups.service';

describe('LookupsService', () => {
  const createdAt = new Date('2026-12-01T00:00:00.000Z');
  const record: Lookup = { id: 'lookup-1', type: 'tid', value: '33c1bde5-2fab-4c17-9689-8556bf4058e7', display: 'Acme', createdAt, updatedAt: createdAt };
  const prismaError = (code: string) => new Prisma.PrismaClientKnownRequestError('failed', { code, clientVersion: 'test' });
  const responseOf = async (promise: Promise<unknown>) => ((await promise.catch((e: Error) => e)) as { getResponse: () => unknown }).getResponse();

  let lookupsRepository: jest.Mocked<Pick<LookupsRepository, 'findAll' | 'findById' | 'create' | 'update' | 'delete'>>;
  let lookupsService: LookupsService;

  beforeEach(() => {
    lookupsRepository = {
      findAll: jest.fn().mockResolvedValue([record]),
      findById: jest.fn().mockResolvedValue(record),
      create: jest.fn().mockResolvedValue(record),
      update: jest.fn().mockResolvedValue(record),
      delete: jest.fn(),
    };
    lookupsService = new LookupsService(lookupsRepository as unknown as LookupsRepository);
  });

  it('passes the ordering and returns ISO dates', async () => {
    const ordering = [{ field: LookupSortField.DISPLAY, order: SortOrder.DESC }];

    await expect(lookupsService.findAll(ordering)).resolves.toEqual([{ ...record, createdAt: createdAt.toISOString(), updatedAt: createdAt.toISOString() }]);
    expect(lookupsRepository.findAll).toHaveBeenCalledWith(ordering);
  });

  it('maps a duplicated type and value to LOOKUP_ALREADY_EXISTS', async () => {
    lookupsRepository.create.mockRejectedValue(prismaError('P2002'));

    await expect(responseOf(lookupsService.create({ type: DimensionType.TENANT, value: record.value, display: 'Acme' }))).resolves.toEqual({ code: ErrorCode.LOOKUP_ALREADY_EXISTS });
  });

  it('throws LOOKUP_NOT_FOUND for a missing lookup', async () => {
    lookupsRepository.findById.mockResolvedValue(null);
    lookupsRepository.update.mockRejectedValue(prismaError('P2025'));
    lookupsRepository.delete.mockRejectedValue(prismaError('P2025'));

    await expect(responseOf(lookupsService.findOne('missing'))).resolves.toEqual({ code: ErrorCode.LOOKUP_NOT_FOUND });
    await expect(responseOf(lookupsService.update('missing', { display: 'Acme' }))).resolves.toEqual({ code: ErrorCode.LOOKUP_NOT_FOUND });
    await expect(responseOf(lookupsService.remove('missing'))).resolves.toEqual({ code: ErrorCode.LOOKUP_NOT_FOUND });
  });
});
