import { Injectable, NotFoundException } from '@nestjs/common';
import { type DimensionSortField, DimensionType, ErrorCode } from '@tomato/constants';
import type { DimensionValue, DimensionView, Paginated } from '@tomato/types';
import type { Dimension } from '../../generated/client';
import type { Ordering } from '../../common/sort/sort';
import { DimensionsRepository } from './dimensions.repository';
import type { DimensionCount, DimensionKey, DimensionLink, DimensionLinkWithDimension } from './dimensions.types';

/** Values offered per type in a filter, most frequent first */
const MAX_DIMENSION_OPTIONS = 100;

const TYPES: readonly string[] = Object.values(DimensionType);

export const dimensionKey = ({ type, value }: DimensionKey): string => `${type}:${value}`;

export const toDimensionView = ({ id, type, value, alias, firstSeenAt, lastSeenAt }: Dimension): DimensionView => ({
  id,
  type: type as DimensionType,
  value,
  alias,
  firstSeenAt: firstSeenAt.toISOString(),
  lastSeenAt: lastSeenAt.toISOString(),
});

/** Join rows of a fact as views, by type then most frequent first */
export const toDimensionValues = (links: DimensionLinkWithDimension[] = []): DimensionValue[] =>
  links
    .map(({ count, measure, dimension: { id, type, value, alias } }): DimensionValue => ({
      id,
      type: type as DimensionType,
      value,
      alias,
      count,
      ...(measure === null || measure === undefined ? {} : { measure }),
    }))
    .sort((a, b) => TYPES.indexOf(a.type) - TYPES.indexOf(b.type) || b.count - a.count);

@Injectable()
export class DimensionsService {
  constructor(private readonly dimensionsRepository: DimensionsRepository) {}

  async findPage(filters: { type?: DimensionType }, limit: number, offset: number, ordering: Ordering<DimensionSortField> = []): Promise<Paginated<DimensionView>> {
    const { items, total } = await this.dimensionsRepository.findPage(filters, limit, offset, ordering);
    return { items: items.map(toDimensionView), total };
  }

  async findOne(id: string): Promise<DimensionView> {
    const dimension = await this.dimensionsRepository.findById(id);
    if (!dimension) throw new NotFoundException({ code: ErrorCode.DIMENSION_NOT_FOUND });
    return toDimensionView(dimension);
  }

  async updateAlias(id: string, alias: string | null): Promise<DimensionView> {
    await this.findOne(id);
    return toDimensionView(await this.dimensionsRepository.update(id, { alias }));
  }

  /** Saves the values seen now; id of each, by `type:value` */
  async save(keys: DimensionKey[]): Promise<Map<string, string>> {
    const unique = [...new Map(keys.map(({ type, value }) => [dimensionKey({ type, value }), { type, value }])).values()];
    if (!unique.length) return new Map();
    const dimensions = await this.dimensionsRepository.save(unique, new Date());
    return new Map(dimensions.map((dimension) => [dimensionKey(dimension), dimension.id]));
  }

  /** Join rows of each fact, the values saved first */
  async link(factCounts: (DimensionCount[] | undefined)[]): Promise<DimensionLink[][]> {
    const ids = await this.save(factCounts.flatMap((counts) => counts ?? []));
    return factCounts.map((counts = []) =>
      counts.flatMap((count) => {
        const dimensionId = ids.get(dimensionKey(count));
        return dimensionId ? [{ dimensionId, count: count.count, measure: count.measure ?? null }] : [];
      }),
    );
  }

  /** Filter options from summed counts per dimension, at most `MAX_DIMENSION_OPTIONS` per type */
  async toOptions(sums: { dimensionId: string; count: number }[]): Promise<DimensionValue[]> {
    const dimensions = new Map((await this.dimensionsRepository.findByIds(sums.map(({ dimensionId }) => dimensionId))).map((dimension) => [dimension.id, dimension]));
    const values = toDimensionValues(sums.flatMap(({ dimensionId, count }) => {
      const dimension = dimensions.get(dimensionId);
      return dimension ? [{ count, dimension }] : [];
    }));
    const perType = new Map<string, number>();
    return values.filter(({ type }) => {
      const seen = perType.get(type) ?? 0;
      perType.set(type, seen + 1);
      return seen < MAX_DIMENSION_OPTIONS;
    });
  }
}
