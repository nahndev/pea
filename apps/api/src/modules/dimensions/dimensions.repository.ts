import { Injectable } from '@nestjs/common';
import type { DimensionSortField, SortOrder } from '@tomato/constants';
import type { Dimension, Prisma } from '../../generated/client';
import { type Ordering, toPrismaOrderBy } from '../../common/sort/sort';
import { PrismaService } from '../../prisma/prisma.service';
import type { DimensionKey } from './dimensions.types';

const ORDER_BY: Record<DimensionSortField, (order: SortOrder) => Prisma.DimensionOrderByWithRelationInput> = {
  type: (order) => ({ type: order }),
  value: (order) => ({ value: order }),
  alias: (order) => ({ alias: { sort: order, nulls: 'last' } }),
  lastSeenAt: (order) => ({ lastSeenAt: order }),
};

@Injectable()
export class DimensionsRepository {
  constructor(private readonly prismaService: PrismaService) {}

  async findPage(
    filters: { type?: string },
    limit: number,
    offset: number,
    ordering: Ordering<DimensionSortField>,
  ): Promise<{ items: Dimension[]; total: number }> {
    const where: Prisma.DimensionWhereInput = { type: filters.type };
    const [items, total] = await this.prismaService.$transaction([
      this.prismaService.dimension.findMany({
        where,
        orderBy: [...toPrismaOrderBy(ordering, ORDER_BY), { lastSeenAt: 'desc' }, { id: 'asc' }],
        take: limit,
        skip: offset,
      }),
      this.prismaService.dimension.count({ where }),
    ]);
    return { items, total };
  }

  findById(id: string): Promise<Dimension | null> {
    return this.prismaService.dimension.findUnique({ where: { id } });
  }

  findByIds(ids: string[]): Promise<Dimension[]> {
    return this.prismaService.dimension.findMany({ where: { id: { in: ids } } });
  }

  update(id: string, data: Prisma.DimensionUpdateInput): Promise<Dimension> {
    return this.prismaService.dimension.update({ where: { id }, data });
  }

  /** Creates the new values, marks all of them seen at `seenAt`, and returns them */
  async save(keys: DimensionKey[], seenAt: Date): Promise<Dimension[]> {
    const where: Prisma.DimensionWhereInput = { OR: keys.map(({ type, value }) => ({ type, value })) };
    return this.prismaService.$transaction(async (transaction) => {
      await transaction.dimension.createMany({ data: keys.map(({ type, value }) => ({ type, value, firstSeenAt: seenAt, lastSeenAt: seenAt })), skipDuplicates: true });
      await transaction.dimension.updateMany({ where: { ...where, lastSeenAt: { lt: seenAt } }, data: { lastSeenAt: seenAt } });
      return transaction.dimension.findMany({ where });
    });
  }
}
