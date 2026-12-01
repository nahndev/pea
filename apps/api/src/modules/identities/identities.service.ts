import { Injectable, NotFoundException } from '@nestjs/common';
import { type IdentitySortField, type IdentityType, ErrorCode } from '@tomato/constants';
import type { IdentityView, Paginated } from '@tomato/types';
import type { Identity } from '../../generated/client';
import type { Ordering } from '../../common/sort/sort';
import { IdentitiesRepository } from './identities.repository';
import type { IdentityKey } from './identities.types';

export const identityKey = ({ type, value }: IdentityKey): string => `${type}:${value}`;

export const toIdentityView = ({ id, type, value, alias, firstSeenAt, lastSeenAt }: Identity): IdentityView => ({
  id,
  type: type as IdentityType,
  value,
  alias,
  firstSeenAt: firstSeenAt.toISOString(),
  lastSeenAt: lastSeenAt.toISOString(),
});

@Injectable()
export class IdentitiesService {
  constructor(private readonly identitiesRepository: IdentitiesRepository) {}

  async findPage(filters: { type?: IdentityType }, limit: number, offset: number, ordering: Ordering<IdentitySortField> = []): Promise<Paginated<IdentityView>> {
    const { items, total } = await this.identitiesRepository.findPage(filters, limit, offset, ordering);
    return { items: items.map(toIdentityView), total };
  }

  async findOne(id: string): Promise<IdentityView> {
    const identity = await this.identitiesRepository.findById(id);
    if (!identity) throw new NotFoundException({ code: ErrorCode.IDENTITY_NOT_FOUND });
    return toIdentityView(identity);
  }

  async updateAlias(id: string, alias: string | null): Promise<IdentityView> {
    await this.findOne(id);
    return toIdentityView(await this.identitiesRepository.update(id, { alias }));
  }

  /** Saves the values seen now; id of each, by `type:value` */
  async save(keys: IdentityKey[]): Promise<Map<string, string>> {
    const unique = [...new Map(keys.map(({ type, value }) => [identityKey({ type, value }), { type, value }])).values()];
    if (!unique.length) return new Map();
    const identities = await this.identitiesRepository.save(unique, new Date());
    return new Map(identities.map((identity) => [identityKey(identity), identity.id]));
  }
}
