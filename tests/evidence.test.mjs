import assert from 'node:assert/strict';
import test from 'node:test';

import { embedFavicon } from '../lib/evidence.js';

const resolveHost = async () => ({
  hasAddress: true,
  addresses: ['93.184.216.34'],
});

test('cancels a favicon stream that exceeds the limit without Content-Length', async () => {
  let cancelCalled = false;
  const faviconData = await embedFavicon(
    ['https://stream-limit.example.com/favicon.ico'],
    async () => ({
      ok: true,
      headers: { get: (name) => (name === 'content-type' ? 'image/png' : null) },
      body: new ReadableStream({
        start(controller) {
          controller.enqueue(new Uint8Array(150001));
        },
        cancel() { cancelCalled = true; },
      }),
    }),
    resolveHost,
  );

  assert.equal(faviconData, '');
  assert.equal(cancelCalled, true);
});

test('preserves all bytes of a favicon exactly at the size limit', async () => {
  const bytes = new Uint8Array(150000).fill(0x5a);
  const faviconData = await embedFavicon(
    ['https://exact-limit.example.com/favicon.ico'],
    async () => ({
      ok: true,
      headers: {
        get: (name) => {
          if (name === 'content-type') return 'image/png';
          if (name === 'content-length') return String(bytes.byteLength);
          return null;
        },
      },
      body: new ReadableStream({
        start(controller) {
          controller.enqueue(bytes);
          controller.close();
        },
      }),
    }),
    resolveHost,
  );

  assert.ok(faviconData.startsWith('data:image/png;base64,'));
  const decoded = Buffer.from(faviconData.slice(faviconData.indexOf(',') + 1), 'base64');
  assert.equal(decoded.byteLength, bytes.byteLength);
  assert.deepEqual(decoded, Buffer.from(bytes));
});
