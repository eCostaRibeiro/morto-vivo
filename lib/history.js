// Histórico por URL em chrome.storage.local — permite ver "era VIVO, agora MORTO" (takedown confirmado).
// Erros do Chrome Storage são propagados para a interface decidir se deve avisar ou interromper a ação.

import { normalizeCustomRules } from './customRules.js';

const KEY = 'mv_history';
const MAX_ENTRIES = 3000;
export const MANUAL_CLASSIFICATIONS_KEY = 'mv_manual_classifications';
const MANUAL_STATUSES = new Set(['vivo', 'zumbi', 'morto', 'indeterminado']);

/** Carrega o histórico completo local; falhas de storage são propagadas. */
export async function loadHistory() {
  return (await chrome.storage.local.get(KEY))[KEY] || {};
}

/** Atualiza `res` com a comparação anterior e altera `hist` no lugar. */
export function applyHistory(hist, res) {
  const status = res.automaticStatus || res.status;
  const reason = res.automaticReason || res.reason;
  const prev = hist[res.url];
  const entry = prev || { first: { status, at: res.checkedAt }, changes: [] };
  res.previous = prev ? { status: prev.last.status, reason: prev.last.reason, at: prev.last.at } : null;
  res.changed = !!(prev && prev.last.status !== status);
  if (res.changed) entry.changes.push({ from: prev.last.status, to: status, at: res.checkedAt });
  entry.changes = entry.changes.slice(-20);
  entry.last = { status, reason, at: res.checkedAt };
  hist[res.url] = entry;
}

async function writeHistory(hist) {
  // Mantém as alterações recentes por URL e limita o histórico total para controlar o uso do storage.
  const keys = Object.keys(hist);
  if (keys.length > MAX_ENTRIES) {
    keys.sort((a, b) => hist[a].last.at.localeCompare(hist[b].last.at));
    keys.slice(0, keys.length - MAX_ENTRIES).forEach((k) => delete hist[k]);
  }
  await chrome.storage.local.set({ [KEY]: hist });
}

export async function saveHistory(results) {
  if (!results?.length) return;
  await navigator.locks.request(KEY, async () => {
    const hist = await loadHistory();
    for (const result of results) {
      if (hist[result.url]?.last.at > result.checkedAt) continue;
      applyHistory(hist, result);
    }
    await writeHistory(hist);
  });
}

export async function clearHistory() {
  await navigator.locks.request(KEY, async () => {
    await chrome.storage.local.remove(KEY);
  });
}

/** Carrega classificações manuais válidas, indexadas pela URL original. */
export async function loadManualClassifications() {
  const stored = (await chrome.storage.local.get(MANUAL_CLASSIFICATIONS_KEY))[MANUAL_CLASSIFICATIONS_KEY] || {};
  return Object.fromEntries(
    Object.entries(stored).filter(([url, status]) => url && MANUAL_STATUSES.has(status)),
  );
}

/** Atualiza as classificações manuais das URLs informadas sem sobrescrever outras janelas. */
export async function updateManualClassifications(urls, status) {
  if (status !== '' && !MANUAL_STATUSES.has(status)) {
    throw new TypeError(`Status manual inválido: ${status}`);
  }

  return navigator.locks.request(MANUAL_CLASSIFICATIONS_KEY, async () => {
    const classifications = await loadManualClassifications();
    for (const url of urls) {
      if (!url) continue;
      if (status) classifications[url] = status;
      else delete classifications[url];
    }

    const entries = Object.entries(classifications);
    const limited = Object.fromEntries(entries.slice(-MAX_ENTRIES));
    await chrome.storage.local.set({ [MANUAL_CLASSIFICATIONS_KEY]: limited });
    return limited;
  });
}

export const SETTINGS_KEY = 'mv_settings';
export const DEFAULT_SETTINGS = {
  tabMode: false, completionNotification: false, markCheckedUrls: false, contentSize: 'normal', customRules: [],
};

/** Lê preferências e aplica defaults/validação de tipo aos dados persistidos. */
export async function loadSettings() {
  const stored = (await chrome.storage.local.get(SETTINGS_KEY))[SETTINGS_KEY] || {};
  return {
    ...DEFAULT_SETTINGS,
    tabMode: !!stored.tabMode,
    completionNotification: !!stored.completionNotification,
    markCheckedUrls: !!stored.markCheckedUrls,
    contentSize: ['compact', 'normal', 'large'].includes(stored.contentSize) ? stored.contentSize : 'normal',
    customRules: normalizeCustomRules(stored.customRules),
  };
}

/** Persiste apenas as opções reconhecidas; erros de storage são propagados. */
export async function saveSettings(s) {
  await chrome.storage.local.set({
    [SETTINGS_KEY]: {
      tabMode: !!s.tabMode,
      completionNotification: !!s.completionNotification,
      markCheckedUrls: !!s.markCheckedUrls,
      contentSize: ['compact', 'normal', 'large'].includes(s.contentSize) ? s.contentSize : 'normal',
      customRules: normalizeCustomRules(s.customRules),
    },
  });
}
