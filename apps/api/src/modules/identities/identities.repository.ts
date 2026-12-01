import { Injectable } from '@nestjs/common';
import type { IdentitySortField, SortOrder } from '@tomato/constants';
import type { Identity, Prisma } from '../../generated/client';
import { type Ordering, toPrismaOrderBy } from '../../common/sort/sort';
import { PrismaService } from '../../prisma/prisma.service';
import type { IdentityKey } from './identities.types';

const ORDER_BY: Record<IdentitySortField, (order: SortOrder) => Prisma.IdentityOrderByWithRelationInput> = {
  type: (order) => ({ type: order }),
  value: (order) => ({ value: order }),
  alias: (order) => ({ alias: { sort: order, nulls: 'last' } }),
  lastSeenAt: (order) => ({ lastSeenAt: order }),
};

@Injectable()
export class IdentitiesRepository {
  constructor(private readonly prismaService: PrismaService) {}

  async findPage(
    filters: { type?: string },
    limit: number,
    offset: number,
    ordering: Ordering<IdentitySortField>,
  ): Promise<{ items: Identity[]; total: number }> {
    const where: Prisma.IdentityWhereInput = { type: filters.type };
    const [items, total] = await this.prismaService.$transaction([
      this.prismaService.identity.findMany({
        where,
        orderBy: [...toPrismaOrderBy(ordering, ORDER_BY), { lastSeenAt: 'desc' }, { id: 'asc' }],
        take: limit,
        skip: offset,
      }),
      this.prismaService.identity.count({ where }),
    ]);
    return { items, total };
  }

  findById(id: string): Promise<Identity | null> {
    return this.prismaService.identity.findUnique({ where: { id } });
  }


  update(id: string, data: Prisma.IdentityUpdateInput): Promise<Identity> {
    return this.prismaService.identity.update({ where: { id }, data });
  }

  /** Creates the new values, marks all of them seen at `seenAt`, and returns them */
  async save(keys: IdentityKey[], seenAt: Date): Promise<Identity[]> {
    const where: Prisma.IdentityWhereInput = { OR: keys.map(({ type, value }) => ({ type, value })) };
    return this.prismaService.$transaction(async (transaction) => {
      await transaction.identity.createMany({ data: keys.map(({ type, value }) => ({ type, value, firstSeenAt: seenAt, lastSeenAt: seenAt })), skipDuplicates: true });
      await transaction.identity.updateMany({ where: { ...where, lastSeenAt: { lt: seenAt } }, data: { lastSeenAt: seenAt } });
      return transaction.identity.findMany({ where });
    });
  }
}
