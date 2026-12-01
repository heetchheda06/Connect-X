import logger from '../utils/logger.js';
import {
  GIF_CATEGORIES,
  GIF_CATEGORY_GROUPS,
  getCategoryById,
  getCategoryQuery,
  isBlockedGifQuery,
} from '../config/gifCategories.js';

const DEFAULT_RATING = process.env.GIF_DEFAULT_RATING || 'g';
const COVERS_CACHE_TTL_MS = (parseInt(process.env.GIF_CACHE_TTL_COVERS_SEC, 10) || 86400) * 1000; // 24 hours
const LIST_CACHE_TTL_MS = (parseInt(process.env.GIF_CACHE_TTL_LISTS_SEC, 10) || 900) * 1000; // 15 min
const SEARCH_CACHE_TTL_MS = (parseInt(process.env.GIF_CACHE_TTL_SEARCH_SEC, 10) || 300) * 1000; // 5 min
const URL_HEALTH_TTL_MS = 60 * 60 * 1000; // 1 hour
const MAX_CACHE_ENTRIES = 300;

// Curated fallback reaction GIFs when GIPHY_API_KEY is not supplied (verified HTTP 200)
const CURATED_GIFS = [
  {
    id: 'gif_thumbs_up',
    title: 'Thumbs Up',
    url: 'https://media.giphy.com/media/111ebonMs90YLu/giphy.gif',
    sendUrl: 'https://media.giphy.com/media/111ebonMs90YLu/giphy.gif',
    previewUrl: 'https://media.giphy.com/media/111ebonMs90YLu/200.gif',
    stillUrl: 'https://media.giphy.com/media/111ebonMs90YLu/200_s.gif',
    width: 300,
    height: 200,
    provider: 'giphy',
  },
  {
    id: 'gif_celebrate',
    title: 'Celebrate',
    url: 'https://media.giphy.com/media/artj92V8o75VPL7AeQ/giphy.gif',
    sendUrl: 'https://media.giphy.com/media/artj92V8o75VPL7AeQ/giphy.gif',
    previewUrl: 'https://media.giphy.com/media/artj92V8o75VPL7AeQ/200.gif',
    stillUrl: 'https://media.giphy.com/media/artj92V8o75VPL7AeQ/200_s.gif',
    width: 300,
    height: 225,
    provider: 'giphy',
  },
  {
    id: 'gif_laugh',
    title: 'Laughing',
    url: 'https://media.giphy.com/media/10JhviFuU2gWD6/giphy.gif',
    sendUrl: 'https://media.giphy.com/media/10JhviFuU2gWD6/giphy.gif',
    previewUrl: 'https://media.giphy.com/media/10JhviFuU2gWD6/200.gif',
    stillUrl: 'https://media.giphy.com/media/10JhviFuU2gWD6/200_s.gif',
    width: 300,
    height: 169,
    provider: 'giphy',
  },
  {
    id: 'gif_wave',
    title: 'Hello Wave',
    url: 'https://media.giphy.com/media/3o7TKMt1VVNkHV2PaE/giphy.gif',
    sendUrl: 'https://media.giphy.com/media/3o7TKMt1VVNkHV2PaE/giphy.gif',
    previewUrl: 'https://media.giphy.com/media/3o7TKMt1VVNkHV2PaE/200.gif',
    stillUrl: 'https://media.giphy.com/media/3o7TKMt1VVNkHV2PaE/200_s.gif',
    width: 300,
    height: 225,
    provider: 'giphy',
  },
  {
    id: 'gif_mindblown',
    title: 'Mind Blown',
    url: 'https://media.giphy.com/media/26ufdipQqU2lhNA4g/giphy.gif',
    sendUrl: 'https://media.giphy.com/media/26ufdipQqU2lhNA4g/giphy.gif',
    previewUrl: 'https://media.giphy.com/media/26ufdipQqU2lhNA4g/200.gif',
    stillUrl: 'https://media.giphy.com/media/26ufdipQqU2lhNA4g/200_s.gif',
    width: 300,
    height: 200,
    provider: 'giphy',
  },
  {
    id: 'gif_yes',
    title: 'Yes Absolutely',
    url: 'https://media.giphy.com/media/nXxOjZrbnbRxS/giphy.gif',
    sendUrl: 'https://media.giphy.com/media/nXxOjZrbnbRxS/giphy.gif',
    previewUrl: 'https://media.giphy.com/media/nXxOjZrbnbRxS/200.gif',
    stillUrl: 'https://media.giphy.com/media/nXxOjZrbnbRxS/200_s.gif',
    width: 300,
    height: 240,
    provider: 'giphy',
  },
  {
    id: 'gif_dance',
    title: 'Happy Dance',
    url: 'https://media.giphy.com/media/blSTtZehjAZ8I/giphy.gif',
    sendUrl: 'https://media.giphy.com/media/blSTtZehjAZ8I/giphy.gif',
    previewUrl: 'https://media.giphy.com/media/blSTtZehjAZ8I/200.gif',
    stillUrl: 'https://media.giphy.com/media/blSTtZehjAZ8I/200_s.gif',
    width: 300,
    height: 200,
    provider: 'giphy',
  },
];

// Bounded in-memory TTL caches
const responseCache = new Map();
const coverCache = new Map();
const urlHealthCache = new Map();
let rateLimitedUntil = 0;

function setBoundedCache(map, key, value, ttlMs) {
  if (map.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = map.keys().next().value;
    if (oldestKey !== undefined) map.delete(oldestKey);
  }
  map.set(key, {
    value,
    expiresAt: Date.now() + ttlMs,
    cachedAt: Date.now(),
  });
}

function getCached(map, key, { allowStale = false } = {}) {
  const entry = map.get(key);
  if (!entry) return null;
  if (Date.now() <= entry.expiresAt) {
    return { value: entry.value, stale: false };
  }
  if (allowStale) {
    return { value: entry.value, stale: true };
  }
  return null;
}

export function clearGifCaches() {
  responseCache.clear();
  coverCache.clear();
  urlHealthCache.clear();
  rateLimitedUntil = 0;
}

/**
 * Normalizes a raw GIPHY API item, selecting small WebP/GIF for grid preview
 * and medium GIF for sending. Returns null if required renditions or dimensions are missing.
 */
export function formatGiphyItem(item) {
  if (!item || !item.id || !item.images) return null;

  const images = item.images;
  const previewRendition =
    (images.fixed_width_small?.webp && {
      url: images.fixed_width_small.webp,
      width: images.fixed_width_small.width,
      height: images.fixed_width_small.height,
      name: 'fixed_width_small.webp',
    }) ||
    (images.fixed_width_small?.url && {
      url: images.fixed_width_small.url,
      width: images.fixed_width_small.width,
      height: images.fixed_width_small.height,
      name: 'fixed_width_small.url',
    }) ||
    (images.fixed_width?.webp && {
      url: images.fixed_width.webp,
      width: images.fixed_width.width,
      height: images.fixed_width.height,
      name: 'fixed_width.webp',
    }) ||
    (images.fixed_height?.url && {
      url: images.fixed_height.url,
      width: images.fixed_height.width,
      height: images.fixed_height.height,
      name: 'fixed_height.url',
    });

  const sendRendition =
    images.downsized_medium?.url ||
    images.fixed_height?.url ||
    images.downsized?.url ||
    images.original?.url;

  const stillUrl =
    images.fixed_width_small_still?.url ||
    images.fixed_width_still?.url ||
    images['480w_still']?.url ||
    '';

  const width = parseInt(previewRendition?.width || images.original?.width, 10);
  const height = parseInt(previewRendition?.height || images.original?.height, 10);

  if (!previewRendition?.url || !sendRendition || !width || !height || width <= 0 || height <= 0) {
    logger.warn(
      {
        gifId: item.id,
        hasPreview: Boolean(previewRendition?.url),
        hasSend: Boolean(sendRendition),
        width,
        height,
      },
      'Skipping GIF missing required rendition or dimensions'
    );
    return null;
  }

  return {
    id: String(item.id),
    title: (item.title || 'GIF').trim() || 'GIF',
    url: sendRendition,
    sendUrl: sendRendition,
    previewUrl: previewRendition.url,
    stillUrl,
    rendition: previewRendition.name,
    width,
    height,
    provider: 'giphy',
  };
}

function toPublicGifShape(gif) {
  return {
    id: gif.id,
    title: gif.title,
    width: gif.width,
    height: gif.height,
    previewUrl: gif.previewUrl,
    sendUrl: gif.sendUrl || gif.url,
    url: gif.sendUrl || gif.url,
    stillUrl: gif.stillUrl || '',
    provider: gif.provider || 'giphy',
  };
}

/**
 * Checks whether a GIF URL actually returns HTTP 200 (GIPHY returns 404 + a 158KB
 * "THIS CONTENT IS NOT AVAILABLE" GIF when an asset is removed or restricted).
 */
async function isUrlHealthy(url, { id, rendition = 'unknown', fetchImpl = fetch } = {}) {
  if (!url) return false;
  const cached = getCached(urlHealthCache, url);
  if (cached) return cached.value;

  try {
    const res = await fetchImpl(url, { method: 'HEAD' });
    const ok = res.ok;
    if (!ok) {
      logger.warn(
        { gifId: id, url, status: res.status, rendition },
        'Dropping unavailable GIF asset from provider'
      );
    }
    setBoundedCache(urlHealthCache, url, ok, URL_HEALTH_TTL_MS);
    return ok;
  } catch (err) {
    logger.warn(
      { gifId: id, url, rendition, error: err.message },
      'GIF URL health check failed'
    );
    return false;
  }
}

/**
 * Deduplicates and filters out GIFs missing renditions or returning non-200 URLs.
 */
export async function sanitizeAndVerifyGifs(items, { fetchImpl = fetch, verifyUrls = true } = {}) {
  const seen = new Set();
  const candidates = [];

  for (const raw of items || []) {
    const formatted = raw?.provider && raw?.previewUrl ? raw : formatGiphyItem(raw);
    if (!formatted || seen.has(formatted.id)) continue;
    seen.add(formatted.id);
    candidates.push(formatted);
  }

  if (!verifyUrls || candidates.length === 0) {
    return candidates.map(toPublicGifShape);
  }

  const checks = await Promise.all(
    candidates.map(async (gif) => {
      const ok = await isUrlHealthy(gif.previewUrl, {
        id: gif.id,
        rendition: gif.rendition || 'previewUrl',
        fetchImpl,
      });
      return ok ? toPublicGifShape(gif) : null;
    })
  );

  return checks.filter(Boolean);
}

/**
 * Swappable GIF provider interface (trending, search, autocomplete).
 */
const giphyProvider = {
  name: 'giphy',

  async trending({ limit = 24, cursor = 0, rating = DEFAULT_RATING, lang = 'en', apiKey, fetchImpl = fetch }) {
    const offset = Math.max(parseInt(cursor, 10) || 0, 0);
    const url = `https://api.giphy.com/v1/gifs/trending?api_key=${encodeURIComponent(
      apiKey
    )}&limit=${limit}&offset=${offset}&rating=${encodeURIComponent(rating)}&lang=${encodeURIComponent(lang)}`;
    const res = await fetchImpl(url);
    if (!res.ok) {
      return { ok: false, status: res.status, items: [], nextCursor: null, hasMore: false };
    }
    const json = await res.json();
    const totalCount = json.pagination?.total_count ?? 0;
    const count = json.pagination?.count ?? (json.data || []).length;
    const nextOffset = offset + count;
    return {
      ok: true,
      status: 200,
      items: json.data || [],
      nextCursor: nextOffset < totalCount ? String(nextOffset) : null,
      hasMore: nextOffset < totalCount && count > 0,
    };
  },

  async search({ query, limit = 24, cursor = 0, rating = DEFAULT_RATING, lang = 'en', apiKey, fetchImpl = fetch }) {
    const offset = Math.max(parseInt(cursor, 10) || 0, 0);
    const url = `https://api.giphy.com/v1/gifs/search?api_key=${encodeURIComponent(
      apiKey
    )}&q=${encodeURIComponent(query)}&limit=${limit}&offset=${offset}&rating=${encodeURIComponent(
      rating
    )}&lang=${encodeURIComponent(lang)}`;
    const res = await fetchImpl(url);
    if (!res.ok) {
      return { ok: false, status: res.status, items: [], nextCursor: null, hasMore: false };
    }
    const json = await res.json();
    const totalCount = json.pagination?.total_count ?? 0;
    const count = json.pagination?.count ?? (json.data || []).length;
    const nextOffset = offset + count;
    return {
      ok: true,
      status: 200,
      items: json.data || [],
      nextCursor: nextOffset < totalCount ? String(nextOffset) : null,
      hasMore: nextOffset < totalCount && count > 0,
    };
  },

  async autocomplete({ query, limit = 6, apiKey, fetchImpl = fetch }) {
    const url = `https://api.giphy.com/v1/gifs/search/tags?api_key=${encodeURIComponent(
      apiKey
    )}&q=${encodeURIComponent(query)}&limit=${limit}`;
    const res = await fetchImpl(url);
    if (!res.ok) return [];
    const json = await res.json();
    return (json.data || []).map((t) => t.name).filter(Boolean);
  },
};

const PROVIDERS = {
  giphy: giphyProvider,
};

export function getActiveProvider(providerName) {
  const key = (providerName || process.env.GIF_PROVIDER || 'giphy').toLowerCase();
  return PROVIDERS[key] || giphyProvider;
}

async function fetchWithCache({
  cacheKey,
  ttlMs,
  fetcher,
  fallbackItems,
  fetchImpl = fetch,
  verifyUrls = true,
  apiKey,
}) {
  const cached = getCached(responseCache, cacheKey);
  if (cached && !cached.stale) {
    return { ...cached.value, fromCache: false, notice: null };
  }

  if (!apiKey) {
    const gifs = await sanitizeAndVerifyGifs(fallbackItems, { fetchImpl, verifyUrls });
    const payload = { gifs, nextCursor: null, hasMore: false };
    setBoundedCache(responseCache, cacheKey, payload, ttlMs);
    return { ...payload, fromCache: false, notice: null };
  }

  if (Date.now() < rateLimitedUntil) {
    const stale = getCached(responseCache, cacheKey, { allowStale: true });
    if (stale) {
      return { ...stale.value, fromCache: true, notice: 'Showing saved results' };
    }
    return { gifs: [], nextCursor: null, hasMore: false, fromCache: true, notice: 'Showing saved results' };
  }

  try {
    const result = await fetcher();
    if (result.status === 429) {
      rateLimitedUntil = Date.now() + 60 * 1000;
      logger.warn({ status: 429, cacheKey }, 'GIF provider rate limit reached; serving cached results if available');
      const stale = getCached(responseCache, cacheKey, { allowStale: true });
      if (stale) {
        return { ...stale.value, fromCache: true, notice: 'Showing saved results' };
      }
      return { gifs: [], nextCursor: null, hasMore: false, fromCache: true, notice: 'Showing saved results' };
    }

    if (!result.ok) {
      logger.error({ status: result.status, cacheKey }, 'GIF provider request failed');
      const stale = getCached(responseCache, cacheKey, { allowStale: true });
      if (stale) {
        return { ...stale.value, fromCache: true, notice: 'Showing saved results' };
      }
      return { gifs: [], nextCursor: null, hasMore: false, fromCache: false, notice: null };
    }

    const gifs = await sanitizeAndVerifyGifs(result.items, { fetchImpl, verifyUrls });
    const payload = {
      gifs,
      nextCursor: result.nextCursor,
      hasMore: result.hasMore,
    };
    setBoundedCache(responseCache, cacheKey, payload, ttlMs);
    return { ...payload, fromCache: false, notice: null };
  } catch (err) {
    logger.error({ error: err.message, cacheKey }, 'GIF provider fetch error');
    const stale = getCached(responseCache, cacheKey, { allowStale: true });
    if (stale) {
      return { ...stale.value, fromCache: true, notice: 'Showing saved results' };
    }
    return { gifs: [], nextCursor: null, hasMore: false, fromCache: false, notice: null };
  }
}

/**
 * Paginated trending GIFs with metadata.
 */
export async function fetchTrendingPage(limit = 24, cursor = 0, options = {}) {
  const parsedLimit = Math.min(Math.max(parseInt(limit, 10) || 24, 1), 50);
  const parsedOffset = Math.max(parseInt(cursor, 10) || 0, 0);
  const rating = options.rating || DEFAULT_RATING;
  const lang = options.lang || 'en';
  const fetchImpl = options.fetchImpl || fetch;
  const apiKey = options.apiKey !== undefined ? options.apiKey : process.env.GIPHY_API_KEY;
  const provider = getActiveProvider(options.provider);

  return fetchWithCache({
    cacheKey: `trending:${provider.name}:${rating}:${lang}:${parsedLimit}:${parsedOffset}`,
    ttlMs: LIST_CACHE_TTL_MS,
    apiKey,
    fetchImpl,
    verifyUrls: options.verifyUrls !== false,
    fallbackItems: CURATED_GIFS.slice(parsedOffset, parsedOffset + parsedLimit),
    fetcher: () => provider.trending({ limit: parsedLimit, cursor: parsedOffset, rating, lang, apiKey, fetchImpl }),
  });
}

/**
 * Paginated search GIFs with blocked-term check and metadata.
 */
export async function fetchSearchPage(query, limit = 24, cursor = 0, options = {}) {
  const cleanQuery = (query || '').trim();
  if (!cleanQuery) {
    return fetchTrendingPage(limit, cursor, options);
  }
  if (isBlockedGifQuery(cleanQuery)) {
    return {
      gifs: [],
      nextCursor: null,
      hasMore: false,
      fromCache: false,
      blocked: true,
      notice: 'Please try a family-friendly search word.',
    };
  }

  const parsedLimit = Math.min(Math.max(parseInt(limit, 10) || 24, 1), 50);
  const parsedOffset = Math.max(parseInt(cursor, 10) || 0, 0);
  const rating = options.rating || DEFAULT_RATING;
  const lang = options.lang || 'en';
  const fetchImpl = options.fetchImpl || fetch;
  const apiKey = options.apiKey !== undefined ? options.apiKey : process.env.GIPHY_API_KEY;
  const provider = getActiveProvider(options.provider);

  const fallback = CURATED_GIFS.filter((g) =>
    g.title.toLowerCase().includes(cleanQuery.toLowerCase())
  ).slice(parsedOffset, parsedOffset + parsedLimit);

  return fetchWithCache({
    cacheKey: `search:${provider.name}:${rating}:${lang}:${cleanQuery.toLowerCase()}:${parsedLimit}:${parsedOffset}`,
    ttlMs: SEARCH_CACHE_TTL_MS,
    apiKey,
    fetchImpl,
    verifyUrls: options.verifyUrls !== false,
    fallbackItems: fallback.length > 0 ? fallback : CURATED_GIFS.slice(0, parsedLimit),
    fetcher: () =>
      provider.search({ query: cleanQuery, limit: parsedLimit, cursor: parsedOffset, rating, lang, apiKey, fetchImpl }),
  });
}

/**
 * Paginated GIFs for a curated category ID.
 */
export async function fetchCategoryPage(categoryId, limit = 24, cursor = 0, options = {}) {
  const category = getCategoryById(categoryId);
  if (!category) {
    return null;
  }
  const lang = options.lang || 'en';
  const query = getCategoryQuery(category, lang);
  const parsedLimit = Math.min(Math.max(parseInt(limit, 10) || 24, 1), 50);
  const parsedOffset = Math.max(parseInt(cursor, 10) || 0, 0);
  const rating = options.rating || DEFAULT_RATING;
  const fetchImpl = options.fetchImpl || fetch;
  const apiKey = options.apiKey !== undefined ? options.apiKey : process.env.GIPHY_API_KEY;
  const provider = getActiveProvider(options.provider);

  return fetchWithCache({
    cacheKey: `category:${provider.name}:${category.id}:${rating}:${lang}:${parsedLimit}:${parsedOffset}`,
    ttlMs: LIST_CACHE_TTL_MS,
    apiKey,
    fetchImpl,
    verifyUrls: options.verifyUrls !== false,
    fallbackItems: CURATED_GIFS.slice(parsedOffset, parsedOffset + parsedLimit),
    fetcher: () =>
      provider.search({ query, limit: parsedLimit, cursor: parsedOffset, rating, lang, apiKey, fetchImpl }),
  });
}

/**
 * Returns curated category groups and categories, each with a 24-hour cached cover GIF.
 */
export async function getCategoriesWithCovers({ rating = DEFAULT_RATING, lang = 'en', apiKey, fetchImpl = fetch } = {}) {
  const resolvedKey = apiKey !== undefined ? apiKey : process.env.GIPHY_API_KEY;
  const provider = getActiveProvider();
  const cacheKey = `covers:${provider.name}:${rating}:${lang}`;

  const cached = getCached(coverCache, cacheKey);
  if (cached && !cached.stale) {
    return cached.value;
  }

  // Fetch covers concurrently in small batches if API key is present, else use curated covers
  const categories = await Promise.all(
    GIF_CATEGORIES.map(async (cat, idx) => {
      let cover = CURATED_GIFS[idx % CURATED_GIFS.length];

      if (resolvedKey && Date.now() >= rateLimitedUntil) {
        try {
          const query = getCategoryQuery(cat, lang);
          const res = await provider.search({
            query,
            limit: 1,
            cursor: 0,
            rating,
            lang,
            apiKey: resolvedKey,
            fetchImpl,
          });
          if (res.ok && res.items.length > 0) {
            const formatted = formatGiphyItem(res.items[0]);
            if (formatted) cover = formatted;
          }
        } catch {
          // Keep curated fallback cover on individual cover failure
        }
      }

      return {
        id: cat.id,
        group: cat.group,
        labelKey: cat.labelKey,
        icon: cat.icon,
        cover: {
          previewUrl: cover.previewUrl,
          stillUrl: cover.stillUrl || '',
          width: cover.width,
          height: cover.height,
        },
      };
    })
  );

  const result = {
    groups: GIF_CATEGORY_GROUPS,
    categories,
  };
  setBoundedCache(coverCache, cacheKey, result, COVERS_CACHE_TTL_MS);
  return result;
}

/**
 * Returns search suggestions (matching categories + provider autocomplete).
 */
export async function getGifSuggestions(query, { lang = 'en', apiKey, fetchImpl = fetch } = {}) {
  const clean = (query || '').trim();
  if (!clean || isBlockedGifQuery(clean)) {
    return [];
  }

  const resolvedKey = apiKey !== undefined ? apiKey : process.env.GIPHY_API_KEY;
  const cacheKey = `suggest:${lang}:${clean.toLowerCase()}`;
  const cached = getCached(responseCache, cacheKey);
  if (cached && !cached.stale) {
    return cached.value;
  }

  let suggestions = [];
  if (resolvedKey && Date.now() >= rateLimitedUntil) {
    try {
      const provider = getActiveProvider();
      suggestions = await provider.autocomplete({
        query: clean,
        limit: 6,
        apiKey: resolvedKey,
        fetchImpl,
      });
    } catch {
      suggestions = [];
    }
  }

  setBoundedCache(responseCache, cacheKey, suggestions, SEARCH_CACHE_TTL_MS);
  return suggestions;
}

// Backward-compatible array helpers used in Step G1
export async function getTrendingGifs(limit = 24, offset = 0, options = {}) {
  const page = await fetchTrendingPage(limit, offset, options);
  return page.gifs;
}

export async function searchGifs(query, limit = 24, offset = 0, options = {}) {
  const page = await fetchSearchPage(query, limit, offset, options);
  return page.gifs;
}

export default {
  getTrendingGifs,
  searchGifs,
  fetchTrendingPage,
  fetchSearchPage,
  fetchCategoryPage,
  getCategoriesWithCovers,
  getGifSuggestions,
  formatGiphyItem,
  sanitizeAndVerifyGifs,
  clearGifCaches,
};
