import type { HttpException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { Env } from '@tomato/config';
import { ErrorCode } from '@tomato/constants';
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { isInside, ShareStorageService } from './share-storage.service';

const configOf = (root: string) => ({ get: () => root }) as unknown as ConfigService<Env, true>;

describe('isInside', () => {
  it.each([
    ['/storage', '/storage/a.log', true],
    ['/storage', '/storage/logs/a.log', true],
    ['/storage', '/storage/..a.log', true],
    ['/storage', '/storage', false],
    ['/storage', '/storage-other/a.log', false],
    ['/storage', '/var/log/a.log', false],
    ['/storage', '/storage/../etc/passwd', false],
  ])('%s contains %s: %s', (root, path, expected) => {
    expect(isInside(root, path)).toBe(expected);
  });
});

describe('ShareStorageService', () => {
  const responseOf = async (promise: Promise<unknown>) => ((await promise.catch((e: Error) => e)) as HttpException).getResponse();
  let dir: string;
  let shareStorageService: ShareStorageService;

  beforeAll(async () => {
    dir = await mkdtemp(join(tmpdir(), 'pea-share-storage-'));
    await mkdir(join(dir, 'root', 'logs'), { recursive: true });
    await writeFile(join(dir, 'root', 'logs', 'a.log'), '{}');
    await writeFile(join(dir, 'secret.log'), '{}');
    await symlink(join(dir, 'secret.log'), join(dir, 'root', 'link.log'));
    shareStorageService = new ShareStorageService(configOf(join(dir, 'root')));
  });

  afterAll(() => rm(dir, { recursive: true, force: true }));

  it('resolves a relative path from the shared folder', () => {
    expect(shareStorageService.resolve('logs/a.log')).toBe(join(dir, 'root', 'logs', 'a.log'));
  });

  it('keeps an absolute path', () => {
    expect(shareStorageService.resolve('/var/log/a.log')).toBe('/var/log/a.log');
  });

  it('accepts a file inside the shared folder', async () => {
    await expect(shareStorageService.verifyFile(join(dir, 'root', 'logs', 'a.log'))).resolves.toBeUndefined();
  });

  it.each([
    ['a path outside the folder', () => join(dir, 'secret.log'), ErrorCode.LOG_FILE_OUTSIDE_ROOT],
    ['a symlink leaving the folder', () => join(dir, 'root', 'link.log'), ErrorCode.LOG_FILE_OUTSIDE_ROOT],
    ['a missing file', () => join(dir, 'root', 'logs', 'missing.log'), ErrorCode.LOG_FILE_NOT_FOUND],
    ['a directory', () => join(dir, 'root', 'logs'), ErrorCode.LOG_FILE_NOT_FOUND],
  ])('rejects %s', async (_, path, code) => {
    await expect(responseOf(shareStorageService.verifyFile(path()))).resolves.toEqual({ code });
  });
});
