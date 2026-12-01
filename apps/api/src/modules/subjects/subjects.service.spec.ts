import { SubjectType } from '@tomato/constants';
import { createCompositeSubject, createDimensionSubject, createSubject, type SubjectSource } from './subject';
import { DimensionsService } from '../dimensions/dimensions.service';
import { SubjectsRepository } from './subjects.repository';
import { SubjectsService } from './subjects.service';

describe('SubjectsService', () => {
  let subjectsRepository: jest.Mocked<Pick<SubjectsRepository, 'createMany' | 'findByMetric' | 'findByAnalysisResult'>>;
  let dimensionsService: jest.Mocked<Pick<DimensionsService, 'save'>>;
  let subjectsService: SubjectsService;

  const cart = createSubject(SubjectType.API, 'GET /api/cart');
  const record = ({ uuid, type, description, name, qualifier }: SubjectSource) => ({ uuid, type, description, name, qualifier });
  const orders = createSubject(SubjectType.API, 'GET /api/orders');

  beforeEach(() => {
    subjectsRepository = {
      createMany: jest.fn().mockImplementation((items: unknown[]) => items.length),
      findByMetric: jest.fn(),
      findByAnalysisResult: jest.fn(),
    };
    dimensionsService = { save: jest.fn().mockResolvedValue(new Map()) };
    subjectsService = new SubjectsService(subjectsRepository as unknown as SubjectsRepository, dimensionsService as unknown as DimensionsService);
  });

  it('saves each subject once', async () => {
    await expect(subjectsService.createMany([cart, orders, cart])).resolves.toBe(2);
    expect(subjectsRepository.createMany).toHaveBeenCalledWith([cart, orders]);
  });

  it('saves the parts of a composite subject before it, once', async () => {
    const tenant = createSubject(SubjectType.QUERY, 'SELECT 1');
    const composite = createCompositeSubject([tenant, cart]);

    await subjectsService.createMany([composite, cart]);
    expect(subjectsRepository.createMany).toHaveBeenCalledWith([tenant, cart, composite]);
  });

  it('lists a composite subject with its parts', async () => {
    const tenant = createSubject(SubjectType.QUERY, 'SELECT 1');
    const composite = createCompositeSubject([tenant, cart]);
    subjectsRepository.findByMetric.mockResolvedValue([{ ...record(composite), parts: [{ part: record(tenant) }, { part: record(cart) }] }]);

    const [view] = await subjectsService.findByMetric('m-1');
    expect(view.parts?.map(({ uuid }) => uuid)).toEqual([tenant.uuid, cart.uuid]);
  });

  it('links a dimension subject to its saved dimension and shows its alias', async () => {
    const tenant = createDimensionSubject({ type: 'tid', value: '42' });
    dimensionsService.save.mockResolvedValue(new Map([['tid:42', 'd-1']]));

    await subjectsService.createMany([tenant]);
    expect(dimensionsService.save).toHaveBeenCalledWith([{ type: 'tid', value: '42' }]);
    expect(subjectsRepository.createMany).toHaveBeenCalledWith([{ ...tenant, dimensionId: 'd-1' }]);

    subjectsRepository.findByMetric.mockResolvedValue([{ ...record(tenant), dimension: { alias: 'Acme' } }]);
    await expect(subjectsService.findByMetric('m-1')).resolves.toEqual([{ ...record(tenant), alias: 'Acme' }]);
  });

  it('skips the database when there is nothing to create', async () => {
    await expect(subjectsService.createMany([])).resolves.toBe(0);
    expect(subjectsRepository.createMany).not.toHaveBeenCalled();
  });

  it('lists the subjects of a metric as views', async () => {
    subjectsRepository.findByMetric.mockResolvedValue([record(cart)]);

    await expect(subjectsService.findByMetric('m-1')).resolves.toEqual([cart]);
    expect(subjectsRepository.findByMetric).toHaveBeenCalledWith('m-1');
  });

  it('lists the subjects of an analysis result as views', async () => {
    subjectsRepository.findByAnalysisResult.mockResolvedValue([record(cart)]);

    await expect(subjectsService.findByAnalysisResult('res-1')).resolves.toEqual([cart]);
    expect(subjectsRepository.findByAnalysisResult).toHaveBeenCalledWith('res-1');
  });
});
