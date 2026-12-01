import { SubjectType } from '@tomato/constants';
import { createCompositeSubject, createContextSubject, createSubject } from './subject';
import { SubjectsRepository } from './subjects.repository';
import { SubjectsService } from './subjects.service';

describe('SubjectsService', () => {
  let subjectsRepository: jest.Mocked<Pick<SubjectsRepository, 'createMany' | 'findByMetric' | 'findByAnalysisResult'>>;
  let subjectsService: SubjectsService;

  const cart = createSubject(SubjectType.API, 'GET /api/cart');
  const orders = createSubject(SubjectType.API, 'GET /api/orders');

  beforeEach(() => {
    subjectsRepository = {
      createMany: jest.fn().mockImplementation((items: unknown[]) => items.length),
      findByMetric: jest.fn(),
      findByAnalysisResult: jest.fn(),
    };
    subjectsService = new SubjectsService(subjectsRepository as unknown as SubjectsRepository);
  });

  it('saves each subject once', async () => {
    await expect(subjectsService.createMany([cart, orders, cart])).resolves.toBe(2);
    expect(subjectsRepository.createMany).toHaveBeenCalledWith([cart, orders]);
  });

  it('saves the parts of a composite subject before it, once', async () => {
    const tenant = createContextSubject('tid', 't-1');
    const composite = createCompositeSubject([tenant, cart]);

    await subjectsService.createMany([composite, cart]);
    expect(subjectsRepository.createMany).toHaveBeenCalledWith([tenant, cart, composite]);
  });

  it('lists a composite subject with its parts', async () => {
    const tenant = createContextSubject('tid', 't-1');
    const composite = createCompositeSubject([tenant, cart]);
    subjectsRepository.findByMetric.mockResolvedValue([{ ...composite, parts: [{ part: tenant }, { part: cart }] }]);

    const [view] = await subjectsService.findByMetric('m-1');
    expect(view.parts?.map(({ uuid }) => uuid)).toEqual([tenant.uuid, cart.uuid]);
  });

  it('skips the database when there is nothing to create', async () => {
    await expect(subjectsService.createMany([])).resolves.toBe(0);
    expect(subjectsRepository.createMany).not.toHaveBeenCalled();
  });

  it('lists the subjects of a metric as views', async () => {
    subjectsRepository.findByMetric.mockResolvedValue([{ ...cart, parts: undefined }]);

    await expect(subjectsService.findByMetric('m-1')).resolves.toEqual([cart]);
    expect(subjectsRepository.findByMetric).toHaveBeenCalledWith('m-1');
  });

  it('lists the subjects of an analysis result as views', async () => {
    subjectsRepository.findByAnalysisResult.mockResolvedValue([{ ...cart, parts: undefined }]);

    await expect(subjectsService.findByAnalysisResult('res-1')).resolves.toEqual([cart]);
    expect(subjectsRepository.findByAnalysisResult).toHaveBeenCalledWith('res-1');
  });
});
