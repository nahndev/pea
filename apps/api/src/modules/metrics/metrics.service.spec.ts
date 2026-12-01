import { BadRequestException, NotFoundException } from "@nestjs/common";
import { AnalysisSchema, ErrorCode, SortOrder, SubjectType } from "@tomato/constants";
import { MetricHandlerFactory } from "./handlers/metric-handler.factory";
import type { MetricHandler } from "./handlers/metric-handler.types";
import { createSubject } from "../subjects/subject";
import { MetricResultsRepository } from "./metric-results.repository";
import { MetricsRepository } from "./metrics.repository";
import { MetricsService } from "./metrics.service";
import { DimensionsService } from "../dimensions/dimensions.service";
import { SubjectsService } from "../subjects/subjects.service";

describe("MetricsService", () => {
  let metricsRepository: jest.Mocked<
    Pick<
      MetricsRepository,
      "findAll" | "findById" | "update" | "findTypesByAnalysisResult"
    >
  >;
  let metricResultsRepository: jest.Mocked<
    Pick<
      MetricResultsRepository,
      | "createMany"
      | "findByAnalysisResult"
      | "sumDimensions"
      | "findDetailedPage"
      | "findCardSources"
      | "findHistoryByMetric"
    >
  >;
  let subjectsService: jest.Mocked<
    Pick<
      SubjectsService,
      "createMany" | "findByMetric" | "findByAnalysisResult"
    >
  >;
  let metricHandlerFactory: jest.Mocked<
    Pick<MetricHandlerFactory, "supports" | "create">
  >;
  let handler: jest.Mocked<MetricHandler>;
  let dimensionsService: jest.Mocked<Pick<DimensionsService, 'link' | 'toOptions'>>;
  let metricsService: MetricsService;

  const context = {
    schema: AnalysisSchema.API,
    logPath: "/uploads/p-1",
  } as const;
  const metricList = [
    { id: "m-1", type: "P90" },
    { id: "m-2", type: "UNKNOWN" },
  ];

  beforeEach(() => {
    metricsRepository = {
      findAll: jest.fn().mockResolvedValue(metricList),
      findById: jest.fn(),
      update: jest.fn(),
      findTypesByAnalysisResult: jest.fn(),
    };
    metricResultsRepository = {
      createMany: jest
        .fn()
        .mockImplementation((_, items: unknown[]) => items.length),
      findByAnalysisResult: jest.fn(),
      findDetailedPage: jest.fn(),
      findCardSources: jest.fn(),
      sumDimensions: jest.fn().mockResolvedValue([{ dimensionId: 'd-1', count: 3 }]),
      findHistoryByMetric: jest.fn(),
    };
    subjectsService = {
      createMany: jest.fn().mockResolvedValue(0),
      findByMetric: jest.fn(),
      findByAnalysisResult: jest.fn(),
    };
    handler = { handle: jest.fn().mockResolvedValue([{ value: 10 }]) };
    metricHandlerFactory = {
      supports: jest.fn().mockImplementation((type: string) => type === "P90"),
      create: jest.fn().mockReturnValue(handler),
    };
    dimensionsService = {
      link: jest.fn().mockImplementation(async (facts: unknown[]) => facts.map(() => [])),
      toOptions: jest.fn(),
    };
    metricsService = new MetricsService(
      metricsRepository as unknown as MetricsRepository,
      metricResultsRepository as unknown as MetricResultsRepository,
      subjectsService as unknown as SubjectsService,
      metricHandlerFactory as unknown as MetricHandlerFactory,
      dimensionsService as unknown as DimensionsService,
    );
  });

  it("only measures active metrics of the analysis schema", async () => {
    await metricsService.measure("res-1", context);
    expect(metricsRepository.findAll).toHaveBeenCalledWith({
      isActive: true,
      schema: AnalysisSchema.API,
    });
  });

  it("stores a result for every supported metric", async () => {
    await expect(metricsService.measure("res-1", context)).resolves.toBe(1);
    expect(metricResultsRepository.createMany).toHaveBeenCalledWith("res-1", [
      { metricId: "m-1", subjectUuid: null, value: 10, dimensions: [] },
    ]);
  });

  it("stores one result per measurement when a handler returns several", async () => {
    const cart = createSubject(SubjectType.API, "GET /api/cart");
    const checkout = createSubject(SubjectType.API, "POST /api/checkout");
    handler.handle.mockResolvedValueOnce([
      { subject: cart, value: 30 },
      { subject: checkout, value: 20 },
    ]);

    await expect(metricsService.measure("res-1", context)).resolves.toBe(2);
    expect(metricResultsRepository.createMany).toHaveBeenCalledWith("res-1", [
      { metricId: "m-1", subjectUuid: cart.uuid, value: 30, dimensions: [] },
      { metricId: "m-1", subjectUuid: checkout.uuid, value: 20, dimensions: [] },
    ]);
  });

  it("saves the subjects before storing the results", async () => {
    const cart = createSubject(SubjectType.API, "GET /api/cart");
    metricsRepository.findAll.mockResolvedValue([
      metricList[0],
      { id: "m-3", type: "P90" },
    ] as never);
    handler.handle.mockResolvedValue([{ subject: cart, value: 30 }]);

    await metricsService.measure("res-1", context);

    expect(subjectsService.createMany).toHaveBeenCalledWith([cart, cart]);
    expect(subjectsService.createMany.mock.invocationCallOrder[0]).toBeLessThan(
      metricResultsRepository.createMany.mock.invocationCallOrder[0],
    );
  });

  it("only stores the subjects a metric includes and does not exclude", async () => {
    const [cart, health, orders] = [
      "GET /api/cart",
      "GET /api/health",
      "GET /api/orders",
    ].map((description) => createSubject(SubjectType.API, description));
    metricsRepository.findAll.mockResolvedValue([
      {
        id: "m-1",
        type: "P90",
        config: { include: [cart.uuid, health.uuid], exclude: [health.uuid] },
      },
    ] as never);
    handler.handle.mockResolvedValueOnce([
      { subject: cart, value: 1 },
      { subject: health, value: 2 },
      { subject: orders, value: 3 },
    ]);

    await expect(metricsService.measure("res-1", context)).resolves.toBe(1);
    expect(subjectsService.createMany).toHaveBeenCalledWith([cart]);
    expect(metricResultsRepository.createMany).toHaveBeenCalledWith("res-1", [
      { metricId: "m-1", subjectUuid: cart.uuid, value: 1, dimensions: [] },
    ]);
  });

  it("passes the analysis result to the handler", async () => {
    await metricsService.measure("res-1", context);
    expect(handler.handle).toHaveBeenCalledWith(
      metricList[0],
      context,
      "res-1",
    );
  });

  it("skips metrics whose type has no handler", async () => {
    await metricsService.measure("res-1", context);
    expect(metricHandlerFactory.create).not.toHaveBeenCalledWith("UNKNOWN");
  });

  it("skips metrics the handler did not measure", async () => {
    handler.handle.mockResolvedValueOnce([]);
    await metricsService.measure("res-1", context);
    expect(metricResultsRepository.createMany).toHaveBeenCalledWith(
      "res-1",
      [],
    );
  });

  it("returns the results of an analysis result", async () => {
    metricResultsRepository.findByAnalysisResult.mockResolvedValue([
      { id: "mr-1" },
    ] as never);
    await expect(metricsService.findResults("res-1")).resolves.toEqual([
      { id: "mr-1" },
    ]);
  });

  it("exposes the unit and the subject of each result in a page", async () => {
    metricResultsRepository.findDetailedPage.mockResolvedValue({
      total: 12,
      items: [
        {
          id: "mr-1",
          value: 3,
          subject: {
            uuid: "su-1",
            type: "API",
            description: "GET /api/cart",
            name: "GET /api/cart",
            qualifier: "",
            createdAt: new Date(),
          },
          metric: {
            id: "m-9",
            type: "HIGH_ISSUE_COUNT",
            unit: "COUNT",
            description: "High issues",
          },
          evaluations: [],
        },
        {
          id: "mr-2",
          value: 4,
          subject: null,
          metric: {
            id: "m-9",
            type: "P50",
            unit: "MILLISECOND",
            description: "P50",
          },
          evaluations: [],
        },
      ],
    } as never);

    await expect(
      metricsService.findResultPage("res-1", {}, 20, 40),
    ).resolves.toEqual({
      total: 12,
      items: [
        {
          id: "mr-1",
          value: 3,
          subject: { uuid: "su-1", type: "API", description: "GET /api/cart", name: "GET /api/cart", qualifier: "" },
          dimensions: [],
          metric: {
            id: "m-9",
            type: "HIGH_ISSUE_COUNT",
            unit: "COUNT",
            description: "High issues",
          },
          evaluations: [],
        },
        {
          id: "mr-2",
          value: 4,
          subject: null,
          dimensions: [],
          metric: {
            id: "m-9",
            type: "P50",
            unit: "MILLISECOND",
            description: "P50",
          },
          evaluations: [],
        },
      ],
    });
    expect(metricResultsRepository.findDetailedPage).toHaveBeenCalledWith(
      "res-1",
      {},
      20,
      40,
      [],
    );
  });

  it("passes the metric type and subject filters to the page", async () => {
    metricResultsRepository.findDetailedPage.mockResolvedValue({
      total: 0,
      items: [],
    });
    const filters = { metricType: "ENDPOINT_P95", subjectUuid: "su-1" } as const;

    await metricsService.findResultPage("res-1", filters, 20, 0, [{ field: "value", order: SortOrder.DESC }]);

    expect(metricResultsRepository.findDetailedPage).toHaveBeenCalledWith(
      "res-1",
      filters,
      20,
      0,
      [{ field: "value", order: SortOrder.DESC }],
    );
  });

  it("lists the metric types and subjects measured in an analysis result", async () => {
    const option = { id: "d-1", type: "tid", value: "42", alias: null, count: 3 };
    dimensionsService.toOptions.mockResolvedValue([option] as never);
    const subject = { uuid: "su-1", type: "API", description: "GET /api/cart", name: "GET /api/cart", qualifier: "" };
    metricsRepository.findTypesByAnalysisResult.mockResolvedValue([
      "ENDPOINT_P95",
      "P50",
    ]);
    subjectsService.findByAnalysisResult.mockResolvedValue([subject] as never);

    await expect(
      metricsService.findResultFilterOptions("res-1"),
    ).resolves.toEqual({ metricTypes: ["ENDPOINT_P95", "P50"], subjects: [subject], dimensions: [option] });
    expect(dimensionsService.toOptions).toHaveBeenCalledWith([{ dimensionId: "d-1", count: 3 }]);
    expect(metricsRepository.findTypesByAnalysisResult).toHaveBeenCalledWith(
      "res-1",
    );
    expect(subjectsService.findByAnalysisResult).toHaveBeenCalledWith("res-1");
  });

  it("summarizes the card metrics of an analysis result", async () => {
    metricResultsRepository.findCardSources.mockResolvedValue([
      {
        value: 300,
        metric: { id: "m-1", type: "P90", unit: "MILLISECOND" },
        evaluations: [
          {
            status: "FAILED",
            aggregate: "NONE",
            operator: "GT",
            threshold: 200,
          },
        ],
      },
    ] as never);

    await expect(metricsService.findSummaries("res-1")).resolves.toEqual([
      {
        type: "P90",
        unit: "MILLISECOND",
        worstValue: 300,
        gateStatus: "FAILED",
        limit: { operator: "GT", threshold: 200 },
      },
    ]);
    expect(metricResultsRepository.findCardSources).toHaveBeenCalledWith("res-1");
  });

  it("lists the metrics with their unit", async () => {
    metricsRepository.findAll.mockResolvedValue([
      {
        id: "m-1",
        schema: "API",
        type: "P90",
        unit: "MILLISECOND",
        description: "P90 duration",
        isActive: false,
        isCard: true,
        isTrend: null,
        config: {},
      },
    ] as never);

    await expect(
      metricsService.findAll({ isActive: false, schema: AnalysisSchema.API }),
    ).resolves.toEqual([
      {
        id: "m-1",
        schema: "API",
        type: "P90",
        unit: "MILLISECOND",
        description: "P90 duration",
        isActive: false,
        isCard: true,
        isTrend: false,
        include: [],
        exclude: [],
      },
    ]);
    expect(metricsRepository.findAll).toHaveBeenCalledWith({
      isActive: false,
      schema: AnalysisSchema.API,
    });
  });

  it("returns one metric, or null when it does not exist", async () => {
    metricsRepository.findById.mockResolvedValueOnce({
      id: "m-1",
      type: "P90",
      unit: "MILLISECOND",
      description: "d",
      isActive: true,
    } as never);
    metricsRepository.findById.mockResolvedValueOnce(null);

    await expect(metricsService.findOne("m-1")).resolves.toEqual({
      id: "m-1",
      type: "P90",
      unit: "MILLISECOND",
      description: "d",
      isActive: true,
      isCard: false,
      isTrend: false,
      include: [],
      exclude: [],
    });
    await expect(metricsService.findOne("missing")).resolves.toBeNull();
  });

  describe("findSubjects", () => {
    it("lists the subjects that have results for the metric", async () => {
      metricsRepository.findById.mockResolvedValue({
        id: "m-1",
        type: "ENDPOINT_P95",
      } as never);
      subjectsService.findByMetric.mockResolvedValue([
        { uuid: "su-1", type: SubjectType.API, description: "GET /api/cart", name: "GET /api/cart", qualifier: "" },
      ]);

      await expect(metricsService.findSubjects("m-1")).resolves.toEqual([
        { uuid: "su-1", type: "API", description: "GET /api/cart", name: "GET /api/cart", qualifier: "" },
      ]);
      expect(subjectsService.findByMetric).toHaveBeenCalledWith("m-1");
    });

    it("throws METRIC_NOT_FOUND for an unknown metric", async () => {
      metricsRepository.findById.mockResolvedValue(null);

      await expect(
        metricsService.findSubjects("missing"),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(subjectsService.findByMetric).not.toHaveBeenCalled();
    });
  });

  describe("findHistory", () => {
    it("returns a page of results with their analysis and repo", async () => {
      metricsRepository.findById.mockResolvedValue({
        id: "m-1",
        type: "P90",
      } as never);
      metricResultsRepository.findHistoryByMetric.mockResolvedValue({
        total: 7,
        items: [
          {
            id: "mr-1",
            value: 12,
            createdAt: new Date("2026-01-02T03:04:05.000Z"),
            subject: null,
            evaluations: [
              {
                status: "FAILED",
                aggregate: "NONE",
                baseline: null,
                operator: "GT",
                threshold: 10,
              },
            ],
            analysisResult: {
              analysis: {
                id: "a-1",
                title: "Run 1",
                repo: { id: "b-1", name: "main" },
              },
            },
          },
        ],
      } as never);

      await expect(metricsService.findHistory("m-1", 20, 40, [{ field: "createdAt", order: SortOrder.ASC }])).resolves.toEqual({
        total: 7,
        items: [
          {
            id: "mr-1",
            value: 12,
            createdAt: "2026-01-02T03:04:05.000Z",
            subject: null,
            dimensions: [],
            analysis: {
              id: "a-1",
              title: "Run 1",
              repo: { id: "b-1", name: "main" },
            },
            evaluations: [
              {
                status: "FAILED",
                aggregate: "NONE",
                baseline: null,
                operator: "GT",
                threshold: 10,
              },
            ],
          },
        ],
      });
      expect(metricResultsRepository.findHistoryByMetric).toHaveBeenCalledWith(
        "m-1",
        20,
        40,
        [{ field: "createdAt", order: SortOrder.ASC }],
      );
    });

    it("throws METRIC_NOT_FOUND for an unknown metric", async () => {
      metricsRepository.findById.mockResolvedValue(null);

      await expect(
        metricsService.findHistory("missing", 20, 0),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(
        metricResultsRepository.findHistoryByMetric,
      ).not.toHaveBeenCalled();
    });
  });

  describe("update", () => {
    const row = {
      id: "m-1",
      type: "P90",
      unit: "MILLISECOND",
      description: "P90 duration",
      isActive: true,
      config: {},
    };

    it("updates the description and the active flag", async () => {
      metricsRepository.findById.mockResolvedValue(row as never);
      metricsRepository.update.mockResolvedValue({
        ...row,
        description: "New",
        isActive: false,
      } as never);

      await expect(
        metricsService.update("m-1", { description: "New", isActive: false }),
      ).resolves.toMatchObject({
        description: "New",
        isActive: false,
      });
      expect(metricsRepository.update).toHaveBeenCalledWith("m-1", {
        description: "New",
        isActive: false,
      });
    });

    it("shows a metric as a card and a trend line", async () => {
      metricsRepository.findById.mockResolvedValue(row as never);
      metricsRepository.update.mockResolvedValue({ ...row, isCard: true, isTrend: true } as never);

      await expect(metricsService.update("m-1", { isCard: true, isTrend: true })).resolves.toMatchObject({
        isCard: true,
        isTrend: true,
      });
      expect(metricsRepository.update).toHaveBeenCalledWith("m-1", { isCard: true, isTrend: true });
    });

    it("rejects a trend line for a metric measured per subject", async () => {
      metricsRepository.findById.mockResolvedValue({ ...row, type: "ENDPOINT_P95" } as never);

      const error = await metricsService.update("m-1", { isTrend: true }).catch((e: BadRequestException) => e);

      expect((error as BadRequestException).getResponse()).toEqual({ code: ErrorCode.METRIC_TREND_UNSUPPORTED });
      expect(metricsRepository.update).not.toHaveBeenCalled();
    });

    it("stores include and exclude in the config and keeps the other keys", async () => {
      metricsRepository.findById.mockResolvedValue({
        ...row,
        config: { other: 1, exclude: ["x"] },
      } as never);
      metricsRepository.update.mockResolvedValue({
        ...row,
        config: { other: 1, include: ["a"], exclude: ["x"] },
      } as never);

      await expect(
        metricsService.update("m-1", { include: ["a"] }),
      ).resolves.toMatchObject({ include: ["a"], exclude: ["x"] });
      expect(metricsRepository.update).toHaveBeenCalledWith("m-1", {
        description: undefined,
        isActive: undefined,
        config: { other: 1, include: ["a"], exclude: ["x"] },
      });
    });

    it("leaves the config alone when only the description changes", async () => {
      metricsRepository.findById.mockResolvedValue(row as never);
      metricsRepository.update.mockResolvedValue(row as never);

      await metricsService.update("m-1", { description: "New" });
      expect(metricsRepository.update).toHaveBeenCalledWith("m-1", {
        description: "New",
        isActive: undefined,
        config: undefined,
      });
    });

    it("keeps the metric unchanged when nothing is sent", async () => {
      metricsRepository.findById.mockResolvedValue(row as never);

      await expect(metricsService.update("m-1", {})).resolves.toMatchObject({
        id: "m-1",
        isActive: true,
      });
      expect(metricsRepository.update).not.toHaveBeenCalled();
    });

    it("throws METRIC_NOT_FOUND for an unknown id", async () => {
      metricsRepository.findById.mockResolvedValue(null);

      const error = await metricsService
        .update("missing", { isActive: false })
        .catch((e: NotFoundException) => e);

      expect((error as NotFoundException).getResponse()).toEqual({
        code: ErrorCode.METRIC_NOT_FOUND,
      });
      expect(metricsRepository.update).not.toHaveBeenCalled();
    });
  });
});
