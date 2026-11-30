import { Injectable, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '@tomato/config';
import { ErrorCode } from '@tomato/constants';
import { realpath, stat } from 'node:fs/promises';
import { isAbsolute, relative, resolve, sep } from 'node:path';

export const isInside = (root: string, path: string) => {
  const rest = relative(root, path);
  return rest !== '' && rest.split(sep)[0] !== '..' && !isAbsolute(rest);
};

/** The `storage/` folder shared with Docker (`./storage:/storage`) */
@Injectable()
export class ShareStorageService {
  private readonly rootDir: string;

  constructor(configService: ConfigService<Env, true>) {
    this.rootDir = resolve(configService.get('SHARE_STORAGE_DIR', { infer: true }));
  }

  /** Absolute path; a relative one starts at the shared folder */
  resolve(path: string): string {
    return resolve(this.rootDir, path);
  }

  /** Throws unless `path` is a file inside the shared folder, symlinks resolved */
  async verifyFile(path: string): Promise<void> {
    const outside = new UnprocessableEntityException({ code: ErrorCode.LOG_FILE_OUTSIDE_ROOT });
    if (!isInside(this.rootDir, path)) throw outside;
    let realRoot: string;
    let realPath: string;
    try {
      [realRoot, realPath] = await Promise.all([realpath(this.rootDir), realpath(path)]);
    } catch {
      throw new NotFoundException({ code: ErrorCode.LOG_FILE_NOT_FOUND });
    }
    if (!isInside(realRoot, realPath)) throw outside;
    if (!(await stat(realPath)).isFile()) throw new NotFoundException({ code: ErrorCode.LOG_FILE_NOT_FOUND });
  }
}
