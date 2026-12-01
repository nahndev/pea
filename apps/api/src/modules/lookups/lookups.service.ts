import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { type DimensionType, ErrorCode, type LookupSortField } from '@tomato/constants';
import type { LookupView } from '@tomato/types';
import { type Lookup, Prisma } from '../../generated/client';
import type { Ordering } from '../../common/sort/sort';
import { CreateLookupDto } from './dto/create-lookup.dto';
import { UpdateLookupDto } from './dto/update-lookup.dto';
import { LookupsRepository } from './lookups.repository';

const UNIQUE_VIOLATION_CODE = 'P2002';
const NOT_FOUND_CODE = 'P2025';

const hasPrismaCode = (error: unknown, code: string) => error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;

@Injectable()
export class LookupsService {
  constructor(private readonly lookupsRepository: LookupsRepository) {}

  async findAll(ordering: Ordering<LookupSortField> = []): Promise<LookupView[]> {
    return (await this.lookupsRepository.findAll(ordering)).map((lookup) => this.toView(lookup));
  }

  async findOne(id: string): Promise<LookupView> {
    const lookup = await this.lookupsRepository.findById(id);
    if (!lookup) throw new NotFoundException({ code: ErrorCode.LOOKUP_NOT_FOUND });
    return this.toView(lookup);
  }

  async create(dto: CreateLookupDto): Promise<LookupView> {
    return this.toView(await this.write(() => this.lookupsRepository.create(dto)));
  }

  async update(id: string, dto: UpdateLookupDto): Promise<LookupView> {
    return this.toView(await this.write(() => this.lookupsRepository.update(id, dto)));
  }

  async remove(id: string): Promise<void> {
    await this.write(() => this.lookupsRepository.delete(id));
  }

  private async write<T>(run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (error) {
      if (hasPrismaCode(error, UNIQUE_VIOLATION_CODE)) throw new ConflictException({ code: ErrorCode.LOOKUP_ALREADY_EXISTS });
      if (hasPrismaCode(error, NOT_FOUND_CODE)) throw new NotFoundException({ code: ErrorCode.LOOKUP_NOT_FOUND });
      throw error;
    }
  }

  private toView({ id, type, value, display, createdAt, updatedAt }: Lookup): LookupView {
    return { id, type: type as DimensionType, value, display, createdAt: createdAt.toISOString(), updatedAt: updatedAt.toISOString() };
  }
}
