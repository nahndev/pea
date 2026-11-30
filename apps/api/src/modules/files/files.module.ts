import { Module } from '@nestjs/common';
import { ShareStorageService } from './share-storage.service';
import { UploadStorageService } from './upload-storage.service';

@Module({
  providers: [UploadStorageService, ShareStorageService],
  exports: [UploadStorageService, ShareStorageService],
})
export class FilesModule {}
