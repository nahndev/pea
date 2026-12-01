import { Prisma } from '../../generated/client';

/** `where` of the facts linked to every dimension id, for a relation named `dimensions` */
export const linkedToDimensions = (dimensionIds: string[] = []): { AND?: { dimensions: { some: { dimensionId: string } } }[] } =>
  dimensionIds.length ? { AND: dimensionIds.map((dimensionId) => ({ dimensions: { some: { dimensionId } } })) } : {};

/** Raw SQL version of `linkedToDimensions`, each condition starting with `AND` */
export const linkedToDimensionsSql = (joinTable: 'issue_dimensions', factColumn: Prisma.Sql, dimensionIds: string[] = []): Prisma.Sql =>
  dimensionIds.length
    ? Prisma.join(
        dimensionIds.map(
          (dimensionId) => Prisma.sql`AND EXISTS (SELECT 1 FROM ${Prisma.raw(joinTable)} x WHERE x.issue_id = ${factColumn} AND x.dimension_id = ${dimensionId}::uuid)`,
        ),
        ' ',
      )
    : Prisma.empty;
