import assert from 'node:assert/strict';
import test from 'node:test';

import {
  clearHistory, loadHistory, loadManualClassifications, loadSettings, saveHistory,
  updateManualClassifications, saveSettings, applyHistory,
} from '../lib/history.js';

async function withChromeStorage(methods, run) {
  const originalChrome = globalThis.chrome;
  const originalNavigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  const lockQueues = new Map();
  const navigatorMock = {
    locks: {
      async request(name, callback) {
        const previous = lockQueues.get(name) || Promise.resolve();
        let release;
        const current = new Promise((resolve) => { release = resolve; });
        lockQueues.set(name, current);
        await previous;
        try {
          return await callback();
        } finally {
          release();
          if (lockQueues.get(name) === current) lockQueues.delete(name);
        }
      },
    },
  };
  globalThis.chrome = { storage: { local: methods } };
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true, enumerable: true, writable: true, value: navigatorMock,
  });
  try {
    await run();
  } finally {
    if (originalChrome === undefined) delete globalThis.chrome;
    else globalThis.chrome = originalChrome;
    if (originalNavigator) Object.defineProperty(globalThis, 'navigator', originalNavigator);
    else delete globalThis.navigator;
  }
}

test('storage operations propagate Chrome Storage failures', async () => {
  const failure = new Error('storage unavailable');
  await withChromeStorage({
    get: async () => { throw failure; },
    set: async () => { throw failure; },
    remove: async () => { throw failure; },
  }, async () => {
    await assert.rejects(loadHistory(), failure);
    await assert.rejects(loadManualClassifications(), failure);
    await assert.rejects(loadSettings(), failure);
    await assert.rejects(saveHistory([{
      url: 'https://example.com/', status: 'vivo', reason: '', checkedAt: '2026-10-25T00:00:00.000Z',
    }]), failure);
    await assert.rejects(updateManualClassifications(['https://example.com/'], 'vivo'), failure);
    await assert.rejects(saveSettings({}), failure);
    await assert.rejects(clearHistory(), failure);
  });
});

test('dois lotes sobrepostos preservam URLs distintas e a observação mais recente', async () => {
  let stored = {
    'https://example.com/shared': {
      first: { status: 'vivo', at: '2026-10-25T00:00:00.000Z' },
      last: { status: 'vivo', reason: '', at: '2026-10-25T02:00:00.000Z' },
      changes: [],
    },
  };
  await withChromeStorage({
    get: async () => ({ mv_history: stored }),
    set: async (values) => { stored = values.mv_history; },
    remove: async () => {},
  }, async () => {
    const later = {
      url: 'https://example.com/shared', status: 'morto', reason: 'mais recente',
      checkedAt: '2026-10-25T03:00:00.000Z',
    };
    const first = {
      url: 'https://example.com/shared', status: 'zumbi', reason: 'mais antiga',
      checkedAt: '2026-10-25T01:00:00.000Z',
    };
    const other = {
      url: 'https://other.example/', status: 'vivo', reason: 'observação distinta',
      checkedAt: '2026-10-25T01:30:00.000Z',
    };

    await Promise.all([saveHistory([later]), saveHistory([first, other])]);

    assert.equal(stored[later.url].last.status, 'morto');
    assert.equal(stored[later.url].last.at, later.checkedAt);
    assert.equal(stored[other.url].last.status, 'vivo');
  });
});

test('missing stored values still use empty history and default settings', async () => {
  await withChromeStorage({
    get: async () => ({}),
    set: async () => {},
    remove: async () => {},
  }, async () => {
    assert.deepEqual(await loadHistory(), {});
    assert.deepEqual(await loadSettings(), {
      tabMode: false, completionNotification: false, markCheckedUrls: false, contentSize: 'normal', customRules: [],
    });
  });
});

test('loads only supported manual classifications and updates selected URLs', async () => {
  let stored = {
    'https://alive.example/': 'vivo',
    'https://dead.example/': 'morto',
    'https://invalid.example/': 'unknown',
    '': 'zumbi',
  };
  await withChromeStorage({
    get: async () => ({ mv_manual_classifications: stored }),
    set: async (values) => { stored = values.mv_manual_classifications; },
    remove: async () => {},
  }, async () => {
    assert.deepEqual(await loadManualClassifications(), {
      'https://alive.example/': 'vivo',
      'https://dead.example/': 'morto',
    });
    const updated = await updateManualClassifications(
      ['https://alive.example/', 'https://invalid.example/'],
      'indeterminado',
    );
    assert.deepEqual(updated, {
      'https://alive.example/': 'indeterminado',
      'https://dead.example/': 'morto',
      'https://invalid.example/': 'indeterminado',
    });
    assert.deepEqual(stored, updated);
  });
});

test('simultaneous manual updates preserve different URLs', async () => {
  let stored = {};
  await withChromeStorage({
    get: async () => ({ mv_manual_classifications: stored }),
    set: async (values) => { stored = values.mv_manual_classifications; },
    remove: async () => {},
  }, async () => {
    await Promise.all([
      updateManualClassifications(['https://alive.example/'], 'vivo'),
      updateManualClassifications(['https://dead.example/'], 'morto'),
    ]);

    assert.deepEqual(stored, {
      'https://alive.example/': 'vivo',
      'https://dead.example/': 'morto',
    });
  });
});

test('manual updates remove URLs for an empty status and reject invalid statuses', async () => {
  let stored = { 'https://alive.example/': 'vivo' };
  await withChromeStorage({
    get: async () => ({ mv_manual_classifications: stored }),
    set: async (values) => { stored = values.mv_manual_classifications; },
    remove: async () => {},
  }, async () => {
    assert.deepEqual(
      await updateManualClassifications(['https://alive.example/'], ''),
      {},
    );
    await assert.rejects(
      updateManualClassifications(['https://invalid.example/'], 'unknown'),
      TypeError,
    );
    assert.deepEqual(stored, {});
  });
});

test('keeps manual presentation overrides out of automatic status history', () => {
  const history = {};
  const result = {
    url: 'https://example.com/',
    status: 'vivo',
    reason: 'Classificação manual: Vivo',
    automaticStatus: 'indeterminado',
    automaticReason: 'Sem resposta (timeout)',
    checkedAt: '2026-10-25T00:00:00.000Z',
  };
  applyHistory(history, result);
  assert.equal(history[result.url].last.status, 'indeterminado');
  assert.equal(history[result.url].last.reason, 'Sem resposta (timeout)');
  assert.equal(result.changed, false);
});

test('ignores and removes legacy settings', async () => {
  let storedSettings = {
    tabMode: true,
    completionNotification: true,
    screenshots: true,
    safeShots: false,
    brands: 'Legacy=legacy.example',
  };
  await withChromeStorage({
    get: async () => ({ mv_settings: storedSettings }),
    set: async (values) => { storedSettings = values.mv_settings; },
    remove: async () => {},
  }, async () => {
    assert.deepEqual(await loadSettings(), {
      tabMode: true, completionNotification: true, markCheckedUrls: false, contentSize: 'normal', customRules: [],
    });
    await saveSettings(await loadSettings());
    assert.deepEqual(storedSettings, {
      tabMode: true, completionNotification: true, markCheckedUrls: false, contentSize: 'normal', customRules: [],
    });
  });
});

test('persists the page URL marker preference', async () => {
  let storedSettings;
  await withChromeStorage({
    get: async () => ({ mv_settings: storedSettings }),
    set: async (values) => { storedSettings = values.mv_settings; },
    remove: async () => {},
  }, async () => {
    await saveSettings({
      tabMode: false,
      completionNotification: false,
      markCheckedUrls: true,
      customRules: [],
    });
    assert.equal((await loadSettings()).markCheckedUrls, true);
    assert.equal(storedSettings.markCheckedUrls, true);
  });
});

test('persists supported content sizes and defaults invalid values to normal', async () => {
  let storedSettings;
  await withChromeStorage({
    get: async () => ({ mv_settings: storedSettings }),
    set: async (values) => { storedSettings = values.mv_settings; },
    remove: async () => {},
  }, async () => {
    await saveSettings({
      tabMode: false,
      completionNotification: false,
      contentSize: 'large',
      customRules: [],
    });
    assert.equal((await loadSettings()).contentSize, 'large');
    assert.equal(storedSettings.contentSize, 'large');

    storedSettings.contentSize = 'huge';
    assert.equal((await loadSettings()).contentSize, 'normal');
  });
});

test('persists only valid custom classification rules', async () => {
  let storedSettings;
  await withChromeStorage({
    get: async () => ({ mv_settings: storedSettings }),
    set: async (values) => { storedSettings = values.mv_settings; },
    remove: async () => {},
  }, async () => {
    await saveSettings({
      tabMode: false,
      completionNotification: false,
      customRules: [
        { status: 'morto', term: ' anúncio removido ' },
        { status: 'unknown', term: 'invalid' },
        { status: 'vivo', term: '' },
      ],
    });
    assert.deepEqual(await loadSettings(), {
      tabMode: false,
      completionNotification: false,
      markCheckedUrls: false,
      contentSize: 'normal',
      customRules: [{ status: 'morto', term: 'anúncio removido' }],
    });
  });
});
