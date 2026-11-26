import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { bugLogEvents } from '../../../files/bug-log-events';
import { queryRows } from '../../../files/duckdb-query';
import { convertWith } from '../../add-ons.testing';
import { createExceptionConverter } from './exceptions.converter';

const DATETIME = '2026-11-02T20:17:09.844689+00:00';
const LATER = '2026-11-02T20:17:11.000000+00:00';

const entry = (message: string, context: Record<string, unknown> = {}, overrides: Record<string, unknown> = {}) =>
  JSON.stringify({ message, context, level: 400, level_name: 'ERROR', channel: 'request', datetime: DATETIME, extra: {}, ...overrides });

const uncaught = (className: string, message: string, file: string, trace: string[] = [], code = 0, overrides: Record<string, unknown> = {}) =>
  entry(`Uncaught PHP Exception ${className}: "${message}" at ${file}`, { exception: { class: className, message, code, file, trace } }, overrides);

const apiException = (api: string, overrides: Record<string, unknown> = {}) =>
  entry('API exception', { api, IP: ['172.68.229.98'], email: null, slug: null }, { level_name: 'CRITICAL', channel: 'app', ...overrides });

const mobile = (step: string, details: Record<string, unknown>) =>
  entry(`[startup-1793594602872][anonymous] ${step}`, {
    event: { step, level: 'error', username: 'someone@example.com', details },
    batch: { username: 'someone@example.com', device: { platform: 'ios' }, clientIp: '172.69.166.112' },
  }, { channel: 'mobile_diagnostic' });

const convert = (lines: string[]) => convertWith(createExceptionConverter, lines.join('\n'));

const lineOf = (content: string, index = 0) => JSON.parse(content.trim().split('\n')[index]);

describe('convertExceptionLine', () => {
  it('converts an uncaught exception to a bug_log line', async () => {
    const { content, converted, skipped } = await convert([
        uncaught(
          'Symfony\\Component\\HttpKernel\\Exception\\NotFoundHttpException',
          'Not Found',
          '/srv/websites/leaneo/vendor/symfony/framework-bundle/Controller/AbstractController.php:331',
          ['/srv/websites/leaneo/src/Controller/Shared/Tenant/TenantAuthPageController.php:29', '/srv/websites/leaneo/vendor/symfony/http-kernel/HttpKernel.php:183'],
        ),
      ]);

    expect({ converted, skipped }).toEqual({ converted: 1, skipped: 0 });
    expect(lineOf(content)).toEqual({
      '@timestamp': '2026-11-02T20:17:09.844Z',
      'log.level': 'error',
      message: 'Uncaught PHP Exception Symfony\\Component\\HttpKernel\\Exception\\NotFoundHttpException: "Not Found" at /srv/websites/leaneo/vendor/symfony/framework-bundle/Controller/AbstractController.php:{n}',
      'http.response.status_code': 404,
      'error.type': 'NotFoundHttpException',
      'error.message': 'Not Found',
      'error.stack_trace': [
        'vendor/symfony/framework-bundle/Controller/AbstractController.php:331',
        'src/Controller/Shared/Tenant/TenantAuthPageController.php:29',
        'vendor/symfony/http-kernel/HttpKernel.php:183',
      ].join('\n'),
    });
  });

  it('reads the endpoint of a missing route and of an API exception', async () => {
    const { content } = await convert([
        uncaught(
          'Symfony\\Component\\HttpKernel\\Exception\\NotFoundHttpException',
          'No route found for "GET https://www.leaneo.com/api/system/fileView/12"',
          '/srv/websites/leaneo/vendor/symfony/http-kernel/EventListener/RouterListener.php:127',
        ),
        apiException('/api/v2/conversation?processId=87633'),
      ]);

    expect(lineOf(content, 0)).toMatchObject({
      'http.request.method': 'GET',
      'url.path': '/api/system/fileView/{id}',
      'http.response.status_code': 404,
    });
    expect(lineOf(content, 1)).toEqual({
      '@timestamp': '2026-11-02T20:17:09.844Z',
      'log.level': 'critical',
      message: 'API exception',
      'url.path': '/api/v2/conversation',
    });
  });

  it.each([
    ['an HTTP exception', 'Symfony\\Component\\HttpKernel\\Exception\\TooManyRequestsHttpException', 0, 429],
    ['any other uncaught exception', 'Doctrine\\DBAL\\Exception\\DeadlockException', 7, 500],
    ['an uncaught client exception', 'Symfony\\Component\\HttpClient\\Exception\\ClientException', 403, 500],
  ])('derives the status of %s', async (_, className, code, status) => {
    const { content } = await convert([uncaught(className, 'x', '/srv/websites/leaneo/src/A.php:1', [], code)]);
    expect(lineOf(content)['http.response.status_code']).toBe(status);
  });

  it('keeps an HTTP code of a handled exception and no status otherwise', async () => {
    const handled = (code: number) =>
      entry('Connexion refusée', { exception: { class: 'App\\Models\\Exception\\Auth\\ValidationCompanyException', message: 'Connexion refusée', code } });
    const { content } = await convert([handled(403), handled(1129)]);
    expect([0, 1].map((index) => lineOf(content, index)['http.response.status_code'])).toEqual([403, undefined]);
  });

  it('normalises the message of a log without exception, without ids, emails, ips or numbers', async () => {
    const { content } = await convert([
        entry('[0a553adb-b537-4a14-b40a-8b158f5b9887][someone@example.com] forced_logout_4', { event: 'forced_logout_4', batch: [] }),
        entry('[06 87 62 60 07] SMS sending blocked by guarder: Invalid SMS request'),
        entry('FIREBASE - Execution time0.0081970691680908'),
        entry('Too many requests from 104.23.168.78 for user 0a553adb-b537-4a14-b40a-8b158f5b9887 (someone@example.com) 1793700546'),
      ]);

    expect([0, 1, 2, 3].map((index) => lineOf(content, index))).toEqual([
      { '@timestamp': '2026-11-02T20:17:09.844Z', 'log.level': 'error', message: 'forced_logout_4' },
      expect.objectContaining({ message: 'SMS sending blocked by guarder: Invalid SMS request' }),
      expect.objectContaining({ message: 'FIREBASE - Execution time{n}' }),
      expect.objectContaining({ message: 'Too many requests from {ip} for user {id} ({email}) {n}' }),
    ]);
  });

  it('does not leak the request, the user or ip addresses', async () => {
    const { content } = await convert([
        entry('Captcha debug', { request: { name: 'Someone', email: 'someone@example.com', phoneNumber: '284433118494' }, query: [] }),
        entry('API exception', { api: '/contact-email-sent', IP: ['172.68.229.98'], email: 'someone@example.com', body: 'secret' }),
        uncaught('Exception', 'Too many concurrent requests for ip: 104.23.168.78', '/srv/websites/leaneo/src/Handler/A.php:1'),
      ]);

    for (const leak of ['someone@example.com', 'Someone', '284433118494', '172.68.229.98', '104.23.168.78', 'secret'])
      expect(content).not.toContain(leak);
  });

  it('gives the path of the API exception line of a request to its exception, without writing that line', async () => {
    const notFound = uncaught('Symfony\\Component\\HttpKernel\\Exception\\NotFoundHttpException', 'Not Found', '/srv/websites/leaneo/src/A.php:1');
    const captcha = uncaught('Exception', 'Missing captcha', '/srv/websites/leaneo/src/B.php:2', [], 0, { level_name: 'CRITICAL' });
    const login = entry('Identifiant ou mot de passe incorrect.', {
      exception: { class: 'App\\Models\\Exception\\Auth\\ValidationException', message: 'Identifiant ou mot de passe incorrect.', code: 1030, file: '/srv/websites/leaneo/src/C.php:3' },
    }, { channel: 'app' });
    const failedMessage = uncaught('Exception', 'Handler failed', '/srv/websites/leaneo/src/D.php:4', [], 0, { channel: 'messenger' });
    const { content, converted, skipped } = await convert([
      notFound,
      captcha,
      apiException('/.env'),
      apiException('/contact-email-sent'),
      login,
      failedMessage,
      apiException('/iam/basic'),
      apiException('/favicon.ico'),
    ]);

    expect({ converted, skipped }).toEqual({ converted: 5, skipped: 0 });
    expect([0, 1, 2, 3, 4].map((index) => lineOf(content, index))).toEqual([
      expect.objectContaining({ 'error.type': 'NotFoundHttpException', 'log.level': 'error', 'url.path': '/.env', 'http.response.status_code': 404 }),
      expect.objectContaining({ 'error.type': 'Exception', 'log.level': 'critical', 'url.path': '/contact-email-sent', 'http.response.status_code': 500 }),
      expect.objectContaining({ 'error.message': 'Handler failed' }),
      expect.objectContaining({ 'error.type': 'ValidationException', 'url.path': '/iam/basic' }),
      expect.objectContaining({ message: 'API exception', 'url.path': '/favicon.ico' }),
    ]);
    expect(lineOf(content, 2)).not.toHaveProperty('url.path');
  });

  it('writes an uncaught exception without path once no API exception line follows it in time, or at the end', async () => {
    const held = (message: string) => uncaught('Exception', message, '/srv/websites/leaneo/src/A.php:1');
    const { content } = await convert([held('first'), apiException('/late', { datetime: LATER }), held('last')]);

    expect([0, 1, 2].map((index) => lineOf(content, index))).toEqual([
      expect.not.objectContaining({ 'url.path': expect.anything() }),
      expect.objectContaining({ message: 'API exception', 'url.path': '/late' }),
      expect.objectContaining({ 'error.message': 'last' }),
    ]);
    expect(lineOf(content, 0)['error.message']).toBe('first');
  });

  it('adds the previous exceptions to the message', async () => {
    const { content } = await convert([
      entry('Uncaught PHP Exception Doctrine\\DBAL\\Exception\\DeadlockException: "An exception occurred" at A.php', {
        exception: {
          class: 'Doctrine\\DBAL\\Exception\\DeadlockException',
          message: 'An exception occurred',
          file: '/srv/websites/leaneo/src/A.php:1',
          previous: { class: 'Doctrine\\DBAL\\Driver\\PDO\\Exception', message: 'SQLSTATE[40001]: Deadlock found', previous: { class: 'PDOException', message: 'Deadlock' } },
        },
      }),
    ]);

    expect(lineOf(content)['error.message']).toBe('An exception occurred ← caused by Exception: SQLSTATE : Deadlock found ← caused by PDOException: Deadlock');
  });

  it('reads the cause of a log without exception from its context', async () => {
    const { content } = await convert([
      entry('PDF Generate Api Convert', { message: 'Error message: Idle timeout reached for "http://localhost:8091/convert/".' }),
      entry('PDF Api Convert Duration', { message: '3.0016250610351562' }),
      entry('Message failed permanently after retries', { message_class: 'App\\Message\\ProcessMessage', error: 'Redelivered message from AMQP detected' }),
      entry('Import job finished', { jobId: 70, report: { status: 'failed', failure: { type: 'other', message: 'Aucune ligne importée' } } }),
    ]);

    expect([0, 1, 2, 3].map((index) => lineOf(content, index)['error.message'])).toEqual([
      'Error message: Idle timeout reached for "http://localhost:{n}/convert/".',
      undefined,
      'Redelivered message from AMQP detected',
      'Aucune ligne importée',
    ]);
  });

  it('reads the error, endpoint and Dart stack trace of a mobile diagnostic', async () => {
    const { content } = await convert([
      mobile('main:uncaught', {
        errorType: 'PlatformException',
        message: 'PlatformException(no_active_sessions, Session is not active., null, null)',
        stackTrace: '#0      _extractReplyValueOrThrow (package:nfc_manager/src/pigeon.g.dart:23)#1      HostApiPigeon.tagSessionInvalidate (package:nfc_manager/src/pigeon.g.dart:1674)<asynchronous suspension>\n#2      main (package:app/main.dart:12)',
      }),
      mobile('validate_failed', { errorType: 'DioException', message: 'status 401', path: '/iam/basic?x=1', statusCode: 401 }),
      mobile('forced_logout_401', { path: '/api/mc/etat_manoeuvre_modele/get/16', method: 'put' }),
    ]);

    expect([0, 1, 2].map((index) => lineOf(content, index))).toEqual([
      {
        '@timestamp': '2026-11-02T20:17:09.844Z',
        'log.level': 'error',
        message: 'main:uncaught',
        'error.type': 'PlatformException',
        'error.message': 'PlatformException(no_active_sessions, Session is not active., null, null)',
        'error.stack_trace': [
          '_extractReplyValueOrThrow (package:nfc_manager/src/pigeon.g.dart:23)',
          'HostApiPigeon.tagSessionInvalidate (package:nfc_manager/src/pigeon.g.dart:1674)',
          'main (package:app/main.dart:12)',
        ].join('\n'),
      },
      expect.objectContaining({ 'error.type': 'DioException', 'url.path': '/iam/basic', 'http.response.status_code': 401 }),
      expect.objectContaining({ message: 'forced_logout_{n}', 'http.request.method': 'PUT', 'url.path': '/api/mc/etat_manoeuvre_modele/get/{id}' }),
    ]);
    expect(content).not.toContain('someone@example.com');
  });

  it('reads a stack trace logged as the context', async () => {
    const { content } = await convert([
      entry('[android_sms|0672958855]  Error sending SMS via : Device SMS sending failed.', [
        { file: '/srv/websites/leaneo/src/Services/MMS/Provider/AndroidSMSProvider.php', line: 68, function: 'assertResponse' },
        { file: '/srv/websites/leaneo/src/Services/MMS/SMSService.php', line: 97, function: 'sendByMainFlow' },
        { function: 'closure' },
      ] as unknown as Record<string, unknown>),
    ]);

    expect(lineOf(content)).toMatchObject({
      message: 'Error sending SMS via : Device SMS sending failed.',
      'error.stack_trace': 'src/Services/MMS/Provider/AndroidSMSProvider.php:68\nsrc/Services/MMS/SMSService.php:97',
    });
    expect(content).not.toContain('0672958855');
  });

  it('skips blank, malformed and untyped lines and counts them', async () => {
    const { content, converted, skipped } = await convert([entry('API exception'), '', 'not json', '42', JSON.stringify({ context: {} }), entry('  '), entry('[only an id]')]);
    expect({ converted, skipped }).toEqual({ converted: 1, skipped: 5 });
    expect(content.trim().split('\n')).toHaveLength(1);
  });

  it('accepts windows line endings and ends the output with a newline', async () => {
    const { content, converted } = await convertWith(createExceptionConverter, `${entry('a')}\r\n${entry('b')}\r\n`);
    expect(converted).toBe(2);
    expect(content.endsWith('\n')).toBe(true);
  });



  describe('analysis reader', () => {
    let dir: string;
    beforeEach(async () => {
      dir = await mkdtemp(join(tmpdir(), 'exceptions-'));
    });
    afterEach(() => rm(dir, { recursive: true, force: true }));

    it('reads the converted file as bug_log events', async () => {
      const { content } = await convert([
          uncaught('Doctrine\\DBAL\\Exception\\DeadlockException', 'Deadlock', '/srv/websites/leaneo/src/Repository/A.php:9'),
          apiException('/favicon.ico'),
          apiException('/.env'),
        ]);
      const path = join(dir, 'bug_log.log');
      await writeFile(path, content);

      const events = await queryRows(`SELECT error_group, is_critical, endpoint, status FROM ${bugLogEvents(path)} ORDER BY error_group`);

      expect(events).toEqual([
        { error_group: 'API exception', is_critical: true, endpoint: '/.env', status: null },
        { error_group: 'DeadlockException at src/Repository/A.php:9', is_critical: false, endpoint: '/favicon.ico', status: 500 },
      ]);
    });
  });
});
