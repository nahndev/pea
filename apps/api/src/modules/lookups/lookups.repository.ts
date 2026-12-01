import { Injectable } from '@nestjs/common';
import type { LookupSortField, SortOrder } from '@tomato/constants';
import type { Lookup, Prisma } from '../../generated/client';
import { type Ordering, toPrismaOrderBy } from '../../common/sort/sort';
import { PrismaService } from '../../prisma/prisma.service';

const ORDER_BY: Record<LookupSortField, (order: SortOrder) => Prisma.LookupOrderByWithRelationInput> = {
  type: (order) => ({ type: order }),
  value: (order) => ({ value: order }),
  display: (order) => ({ display: order }),
  updatedAt: (order) => ({ updatedAt: order }),
};

@Injectable()
export class LookupsRepository {
  constructor(private readonly prismaService: PrismaService) {}

  findAll(ordering: Ordering<LookupSortField>): Promise<Lookup[]> {
    return this.prismaService.lookup.findMany({ orderBy: [...toPrismaOrderBy(ordering, ORDER_BY), { type: 'asc' }, { display: 'asc' }, { id: 'asc' }] });
  }

  findById(id: string): Promise<Lookup | null> {
    return this.prismaService.lookup.findUnique({ where: { id } });
  }

  create(data: Prisma.LookupCreateInput): Promise<Lookup> {
    return this.prismaService.lookup.create({ data });
  }

  update(id: string, data: Prisma.LookupUpdateInput): Promise<Lookup> {
    return this.prismaService.lookup.update({ where: { id }, data });
  }

  async delete(id: string): Promise<void> {
    await this.prismaService.lookup.delete({ where: { id } });
  }
}
