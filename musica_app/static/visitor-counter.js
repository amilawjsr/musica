/**
 * MUSICA 3.0 | Global Website Visitor Counter
 * Uses zero-config public counter APIs with automatic fallback,
 * session deduplication, and offline local cache.
 */

const SESSION_KEY = 'musica_visit_counted_v1';
const CACHE_KEY = 'musica_cached_visits_v1';

export const COUNTER_PROVIDERS = [
  {
    name: 'countapi',
    buildUrl: (action) =>
      `https://countapi.mileshilliard.com/api/v1/${action}/amilawjsr_musica_studio_visits`,
    parseCount: (data) => {
      const val = Number(data?.value ?? data?.count);
      return Number.isFinite(val) && val >= 0 ? Math.floor(val) : null;
    },
  },
  {
    name: 'abacus',
    buildUrl: (action) =>
      `https://abacus.jasoncameron.dev/${action}/amilawjsr.github.io/musica-visits`,
    parseCount: (data) => {
      const val = Number(data?.value ?? data?.count);
      return Number.isFinite(val) && val >= 0 ? Math.floor(val) : null;
    },
  },
];

export function formatVisitCount(value) {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return '--';
  return new Intl.NumberFormat('en-US').format(Math.floor(num));
}

async function fetchJsonWithTimeout(url, fetchImpl, timeoutMs) {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    const res = await fetchImpl(url, {
      method: 'GET',
      cache: 'no-store',
      signal: controller ? controller.signal : undefined,
    });
    if (!res.ok) return null;
    return await res.json();
  } catch (_) {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function fetchGlobalVisitCount({
  shouldIncrement = true,
  fetchImpl = globalThis.fetch,
  timeoutMs = 5000,
} = {}) {
  if (typeof fetchImpl !== 'function') return null;
  const action = shouldIncrement ? 'hit' : 'get';

  for (const provider of COUNTER_PROVIDERS) {
    const data = await fetchJsonWithTimeout(provider.buildUrl(action), fetchImpl, timeoutMs);
    const count = provider.parseCount(data);
    if (count !== null) {
      return { count, source: provider.name };
    }
  }
  return null;
}

function animateCount(el, fromVal, toVal, durationMs = 520) {
  if (!el) return;
  if (!Number.isFinite(fromVal) || fromVal === toVal || typeof requestAnimationFrame !== 'function') {
    el.textContent = formatVisitCount(toVal);
    return;
  }
  const start = performance.now();
  const delta = toVal - fromVal;

  function step(now) {
    const t = Math.min(1, (now - start) / durationMs);
    const eased = 1 - Math.pow(1 - t, 3);
    el.textContent = formatVisitCount(Math.round(fromVal + delta * eased));
    if (t < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

export async function initVisitorCounter(countEl, pillEl) {
  if (!countEl) return;

  let cached = 0;
  try {
    cached = Number(localStorage.getItem(CACHE_KEY)) || 0;
  } catch (_) {
    cached = 0;
  }

  let alreadyCounted = false;
  try {
    alreadyCounted = sessionStorage.getItem(SESSION_KEY) === '1';
  } catch (_) {
    alreadyCounted = false;
  }

  if (cached > 0) {
    countEl.textContent = formatVisitCount(cached);
  }

  const result = await fetchGlobalVisitCount({ shouldIncrement: !alreadyCounted });

  if (result && result.count >= 0) {
    const displayCount = Math.max(result.count, 1);
    try {
      sessionStorage.setItem(SESSION_KEY, '1');
      localStorage.setItem(CACHE_KEY, String(displayCount));
    } catch (_) {
      // Ignore storage restrictions
    }
    animateCount(countEl, cached > 0 ? cached : 0, displayCount);
    if (pillEl) {
      pillEl.title = `${formatVisitCount(displayCount)} total visits to MUSICA Studio`;
    }
    return displayCount;
  }

  // Offline or blocked fallback using local cache
  const fallback = alreadyCounted ? Math.max(cached, 1) : Math.max(cached, 0) + 1;
  try {
    sessionStorage.setItem(SESSION_KEY, '1');
    localStorage.setItem(CACHE_KEY, String(fallback));
  } catch (_) {
    // Ignore storage restrictions
  }
  countEl.textContent = formatVisitCount(fallback);
  if (pillEl) {
    pillEl.title = `${formatVisitCount(fallback)} total visits (offline mode)`;
  }
  return fallback;
}
