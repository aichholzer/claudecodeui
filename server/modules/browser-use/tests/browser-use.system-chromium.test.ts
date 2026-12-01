import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { browserUseService } from '@/modules/browser-use/browser-use.service.js';

const EXECUTABLE_PATH_ENV = 'CLOUDCLI_BROWSER_USE_EXECUTABLE_PATH';
// The service caches its readiness probe for 30 seconds. The clock moves past that between cases.
const PAST_PROBE_CACHE_MS = 31_000;

test('a configured Chromium path decides whether Chromium is reported installed', async (t) => {
  const previous = process.env[EXECUTABLE_PATH_ENV];
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'browser-chromium-'));
  const binary = path.join(dir, 'chromium');
  fs.writeFileSync(binary, '');
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() });
  t.after(() => {
    if (previous === undefined) {
      delete process.env[EXECUTABLE_PATH_ENV];
    } else {
      process.env[EXECUTABLE_PATH_ENV] = previous;
    }
    fs.rmSync(dir, { recursive: true, force: true });
  });

  process.env[EXECUTABLE_PATH_ENV] = binary;
  assert.equal((await browserUseService.getStatus()).chromiumInstalled, true);

  t.mock.timers.tick(PAST_PROBE_CACHE_MS);
  process.env[EXECUTABLE_PATH_ENV] = path.join(dir, 'missing');
  assert.equal((await browserUseService.getStatus()).chromiumInstalled, false);
});
