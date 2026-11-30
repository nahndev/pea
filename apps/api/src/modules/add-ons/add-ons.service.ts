import { BadRequestException, Injectable } from '@nestjs/common';
import { ErrorCode } from '@tomato/constants';
import type { AddOnManifest } from '@tomato/types';
import { Readable } from 'node:stream';
import { UploadStorageService, type SourceFile, type StoredFile } from '../files/upload-storage.service';
import { AddOnRegistry } from './add-on.registry';
import type { ConvertCounts, LogAnalysisSchema } from './add-ons.types';
import { convertLines } from './convert-lines';

@Injectable()
export class AddOnsService {
  constructor(
    private readonly addOnRegistry: AddOnRegistry,
    private readonly uploadStorageService: UploadStorageService,
  ) {}

  list(): AddOnManifest[] {
    return this.addOnRegistry.list();
  }

  /** Throws ADD_ON_NOT_FOUND unless the add-on converts logs for the schema */
  verify(addOnId: string, schema: LogAnalysisSchema): void {
    this.addOnRegistry.converterFor(addOnId, schema);
  }

  /** Converts a log to the format the schema reads and stores it */
  async convert(addOnId: string, schema: LogAnalysisSchema, upload: SourceFile): Promise<StoredFile> {
    const converter = this.addOnRegistry.converterFor(addOnId, schema);
    const counts: ConvertCounts = { converted: 0, skipped: 0 };
    const output = Readable.from(convertLines(converter, this.uploadStorageService.open(upload), counts));
    const stored = await this.uploadStorageService.saveStream(upload.originalname, output);
    if (counts.converted === 0) {
      await this.uploadStorageService.remove([stored]);
      throw new BadRequestException({ code: ErrorCode.LOG_FILE_INVALID });
    }
    return stored;
  }
}
