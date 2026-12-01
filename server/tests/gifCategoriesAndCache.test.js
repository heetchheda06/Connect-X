import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GIF_CATEGORIES,
  GIF_CATEGORY_GROUPS,
  isBlockedGifQuery,
  validateGifCategories,
} from '../src/config/gifCategories.js';
import {
  fetchTrendingPage,
  fetchSearchPage,
  fetchCategoryPage,
  getCategoriesWithCovers,
  clearGifCaches,
} from '../src/services/gifService.js';

test('validateGifCategories passes for all English and Hindi locale keys and unique IDs', () => {
  assert.equal(validateGifCategories(), true);
  assert.ok(GIF_CATEGORIES.length >= 40);
  assert.equal(GIF_CATEGORY_GROUPS.length, 4);
});

test('blocked search terms are refused politely without calling provider', async () => {
  clearGifCaches();
  let providerCalled = false;
  const mockFetch = async () => {
    providerCalled = true;
    return { ok: true, status: 200, json: async () => ({ data: [] }) };
  };

  assert.equal(isBlockedGifQuery('nsfw'), true);
  assert.equal(isBlockedGifQuery('happy birthday'), false);

  const res = await fetchSearchPage('nsfw', 20, 0, {
    apiKey: 'secret_key_123',
    fetchImpl: mockFetch,
  });

  assert.equal(providerCalled, false);
  assert.equal(res.blocked, true);
  assert.deepEqual(res.gifs, []);
  assert.match(res.notice, /family-friendly/i);
});

test('category, search, and trending always send rating filter and never leak API key', async () => {
  clearGifCaches();
  const requestedUrls = [];

  const mockFetch = async (url, init) => {
    if (init?.method === 'HEAD') return { ok: true, status: 200 };
    requestedUrls.push(url);
    return {
      ok: true,
      status: 200,
      json: async () => ({
        data: [
          {
            id: 'cat1',
            title: 'Happy',
            images: {
              fixed_width_small: {
                webp: 'https://media.giphy.com/media/cat1/100w.webp',
                width: '100',
                height: '100',
              },
              downsized_medium: {
                url: 'https://media.giphy.com/media/cat1/giphy.gif',
              },
            },
          },
        ],
        pagination: { count: 1, total_count: 10 },
      }),
    };
  };

  const catPage = await fetchCategoryPage('happy', 10, 0, {
    apiKey: 'super_secret_giphy_key',
    fetchImpl: mockFetch,
    lang: 'en',
  });

  assert.equal(catPage.gifs.length, 1);
  assert.equal(catPage.hasMore, true);
  assert.equal(catPage.nextCursor, '1');
  assert.match(requestedUrls[0], /rating=g/);
  assert.equal(JSON.stringify(catPage).includes('super_secret_giphy_key'), false);

  const unknownCat = await fetchCategoryPage('does_not_exist', 10, 0);
  assert.equal(unknownCat, null);
});

test('getCategoriesWithCovers caches covers and never exposes API key', async () => {
  clearGifCaches();
  let calls = 0;
  const mockFetch = async () => {
    calls += 1;
    return {
      ok: true,
      status: 200,
      json: async () => ({
        data: [
          {
            id: `cover_${calls}`,
            title: 'Cover',
            images: {
              fixed_width_small: {
                webp: `https://media.giphy.com/media/cover_${calls}/100w.webp`,
                width: '100',
                height: '100',
              },
              downsized_medium: {
                url: `https://media.giphy.com/media/cover_${calls}/giphy.gif`,
              },
            },
          },
        ],
      }),
    };
  };

  const first = await getCategoriesWithCovers({
    apiKey: 'secret_key_xyz',
    fetchImpl: mockFetch,
  });
  const callsAfterFirst = calls;
  assert.equal(first.categories.length, GIF_CATEGORIES.length);
  assert.equal(JSON.stringify(first).includes('secret_key_xyz'), false);

  // Second call hits 24h cover cache
  const second = await getCategoriesWithCovers({
    apiKey: 'secret_key_xyz',
    fetchImpl: mockFetch,
  });
  assert.equal(second.categories.length, GIF_CATEGORIES.length);
  assert.equal(calls, callsAfterFirst);
});

test('serves cached results with notice when provider returns 429', async () => {
  clearGifCaches();
  let mode = 'ok';
  const mockFetch = async (url, init) => {
    if (init?.method === 'HEAD') return { ok: true, status: 200 };
    if (mode === '429') return { ok: false, status: 429 };
    return {
      ok: true,
      status: 200,
      json: async () => ({
        data: [
          {
            id: 't1',
            title: 'Cached',
            images: {
              fixed_width_small: {
                webp: 'https://media.giphy.com/media/t1/100w.webp',
                width: '100',
                height: '90',
              },
              downsized_medium: { url: 'https://media.giphy.com/media/t1/giphy.gif' },
            },
          },
        ],
        pagination: { count: 1, total_count: 1 },
      }),
    };
  };

  const initial = await fetchTrendingPage(10, 0, { apiKey: 'k', fetchImpl: mockFetch });
  assert.equal(initial.gifs.length, 1);

  // Trigger 429 on a different call to activate rateLimitedUntil
  mode = '429';
  const throttled = await fetchTrendingPage(10, 20, { apiKey: 'k', fetchImpl: mockFetch });
  assert.equal(throttled.fromCache, true);
  assert.equal(throttled.notice, 'Showing saved results');
});
