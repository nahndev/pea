import { ConfigService } from '@nestjs/config';
import { mkdtemp, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { UploadStorageService } from './upload-storage.service';

const multerFile = (originalname: string, content = 'x') =>
  ({ originalname, buffer: Buffer.from(content) }) as Express.Multer.File;

describe('UploadStorageService', () => {
  let dir: string;
  let uploadStorageService: UploadStorageService;

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'pea-uploads-'));
    uploadStorageService = new UploadStorageService({ get: () => dir } as unknown as ConfigService<never, true>);
  });

  afterEach(() => rm(dir, { recursive: true, force: true }));

  it('saves the file and returns its name with the stored path', async () => {
    const stored = await uploadStorageService.save(multerFile('b.jsonl', 'select 1'));

    expect(stored.file).toBe('b.jsonl');
    await expect(readFile(uploadStorageService.resolve(stored.path), 'utf8')).resolves.toBe('select 1');
  });

  it('saves an upload kept on disk', async () => {
    const path = join(dir, 'upload.tmp');
    await writeFile(path, 'on disk');

    const stored = await uploadStorageService.save({ originalname: 'a.log', path } as Express.Multer.File);

    await expect(readFile(uploadStorageService.resolve(stored.path), 'utf8')).resolves.toBe('on disk');
  });

  it('saves a stream and reads an upload back', async () => {
    const stored = await uploadStorageService.saveStream('a.log', Readable.from(['a\n', 'b\n']));
    const upload = { path: uploadStorageService.resolve(stored.path) } as Express.Multer.File;

    const chunks: Buffer[] = [];
    for await (const chunk of uploadStorageService.open(upload)) chunks.push(chunk as Buffer);

    expect(stored.file).toBe('a.log');
    expect(Buffer.concat(chunks).toString()).toBe('a\nb\n');
  });

  it('removes a partly written stream that fails', async () => {
    const source = new Readable({ read() { this.destroy(new Error('broken')); } });

    await expect(uploadStorageService.saveStream('a.log', source)).rejects.toThrow('broken');
    await expect(readdir(dir)).resolves.toEqual([]);
  });

  it('never uses the uploaded name as the stored path', async () => {
    const evil = await uploadStorageService.save(multerFile('../evil.log'));
    expect(evil.path).not.toContain('evil');
    await expect(stat(join(dir, '..', 'evil.log'))).rejects.toThrow();
  });

  it('saves many files', async () => {
    const stored = await uploadStorageService.saveMany([multerFile('a.jsonl', 'a'), multerFile('b.jsonl', 'b')]);

    expect(stored.map(({ file }) => file)).toEqual(['a.jsonl', 'b.jsonl']);
    await expect(readFile(uploadStorageService.resolve(stored[1].path), 'utf8')).resolves.toBe('b');
  });

  it('removes the files already stored when one of many fails', async () => {
    const original = uploadStorageService.save.bind(uploadStorageService);
    jest
      .spyOn(uploadStorageService, 'save')
      .mockImplementationOnce(original)
      .mockRejectedValueOnce(new Error('disk full'));

    await expect(uploadStorageService.saveMany([multerFile('a.jsonl'), multerFile('b.jsonl')])).rejects.toThrow('disk full');
    await expect(readdir(dir)).resolves.toEqual([]);
  });

  it('removes the stored files', async () => {
    const files = [
      await uploadStorageService.save(multerFile('a.jsonl')),
      await uploadStorageService.save(multerFile('b.jsonl')),
    ];
    await uploadStorageService.remove(files);
    await expect(stat(uploadStorageService.resolve(files[0].path))).rejects.toThrow();
    await expect(stat(uploadStorageService.resolve(files[1].path))).rejects.toThrow();
  });

  it('does not fail when removing a missing file', async () => {
    await expect(uploadStorageService.remove([{ path: 'missing' }])).resolves.toBeUndefined();
  });
});
