import { Injectable } from '@nestjs/common';
import type { IssueSubject, IssueSubjectLink, Prisma } from '../../generated/client';
import { PrismaService } from '../../prisma/prisma.service';

export interface IssueSubjectKey {
  ruleId: string;
  subjectUuid: string;
}

export type IssueSubjectWithLinks = IssueSubject & { links: IssueSubjectLink[] };

@Injectable()
export class IssueSubjectsRepository {
  constructor(private readonly prismaService: PrismaService) {}

  async createMany(keys: IssueSubjectKey[]): Promise<number> {
    const { count } = await this.prismaService.issueSubject.createMany({ data: keys, skipDuplicates: true });
    return count;
  }

  findById(id: string): Promise<IssueSubject | null> {
    return this.prismaService.issueSubject.findUnique({ where: { id } });
  }

  update(id: string, data: { status: string }): Promise<IssueSubjectWithLinks> {
    return this.prismaService.issueSubject.update({ where: { id }, data, include: { links: true } });
  }

  createLink(data: Prisma.IssueSubjectLinkUncheckedCreateInput): Promise<IssueSubjectLink> {
    return this.prismaService.issueSubjectLink.create({ data });
  }
}
