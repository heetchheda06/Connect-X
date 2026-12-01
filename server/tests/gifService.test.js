import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatGiphyItem,
  sanitizeAndVerifyGifs,
  getTrendingGifs,
  clearGifCaches,
} from '../src/services/gifService.js';

test('formatGiphyItem prefers small preview rendition and skips incomplete items', () => {
  const valid = formatGiphyItem({
    id: 'abc123',
    title: 'Happy Wave',
    images: {
      fixed_width_small: {
        webp: 'https://media.giphy.com/media/abc123/100w.webp',
        width: '100',
        height: '80',
      },
      downsized_medium: {
        url: 'https://media.giphy.com/media/abc123/giphy.gif',
      },
      fixed_width_small_still: {
        url: 'https://media.giphy.com/media/abc123/100w_s.gif',
      },
    },
  });

  assert.equal(valid.id, 'abc123');
  assert.equal(valid.previewUrl, 'https://media.giphy.com/media/abc123/100w.webp');
  assert.equal(valid.sendUrl, 'https://media.giphy.com/media/abc123/giphy.gif');
  assert.equal(valid.width, 100);
  assert.equal(valid.height, 80);

  const missingRendition = formatGiphyItem({
    id: 'broken1',
    title: 'Broken',
    images: {
      original: { width: '0', height: '0' },
    },
  });
  assert.equal(missingRendition, null);
});

test('sanitizeAndVerifyGifs deduplicates and drops 404 unavailable GIFs', async () => {
  clearGifCaches();
  const mockFetch = async (url) => ({
    ok: !url.includes('unavailable'),
    status: url.includes('unavailable') ? 404 : 200,
  });

  const items = [
    {
      id: 'g1',
      title: 'Good GIF',
      previewUrl: 'https://media.giphy.com/media/g1/100w.webp',
      sendUrl: 'https://media.giphy.com/media/g1/giphy.gif',
      width: 200,
      height: 150,
      provider: 'giphy',
    },
    {
      id: 'g1',
      title: 'Duplicate GIF',
      previewUrl: 'https://media.giphy.com/media/g1/100w.webp',
      sendUrl: 'https://media.giphy.com/media/g1/giphy.gif',
      width: 200,
      height: 150,
      provider: 'giphy',
    },
    {
      id: 'g2',
      title: 'Removed GIF',
      previewUrl: 'https://media.giphy.com/media/unavailable/100w.webp',
      sendUrl: 'https://media.giphy.com/media/unavailable/giphy.gif',
      width: 200,
      height: 150,
      provider: 'giphy',
    },
  ];

  const result = await sanitizeAndVerifyGifs(items, { fetchImpl: mockFetch, verifyUrls: true });
  assert.equal(result.length, 1);
  assert.equal(result[0].id, 'g1');
});

test('getTrendingGifs sends rating=g, caches results, and falls back on 429', async () => {
  clearGifCaches();
  let calls = 0;
  let force429 = false;
  let lastRequestedUrl = '';

  const mockFetch = async (url, init) => {
    if (init?.method === 'HEAD') {
      return { ok: true, status: 200 };
    }
    calls += 1;
    lastRequestedUrl = url;
    if (force429) {
      return { ok: false, status: 429 };
    }
    return {
      ok: true,
      status: 200,
      json: async () => ({
        data: [
          {
            id: 'trend1',
            title: 'Trending 1',
            images: {
              fixed_width_small: {
                webp: 'https://media.giphy.com/media/trend1/100w.webp',
                width: '100',
                height: '100',
              },
              downsized_medium: {
                url: 'https://media.giphy.com/media/trend1/giphy.gif',
              },
            },
          },
        ],
      }),
    };
  };

  const first = await getTrendingGifs(10, 0, { apiKey: 'test_key', fetchImpl: mockFetch });
  assert.equal(first.length, 1);
  assert.equal(calls, 1);
  assert.match(lastRequestedUrl, /rating=g/);

  // Second call hits cache without calling fetch
  const second = await getTrendingGifs(10, 0, { apiKey: 'test_key', fetchImpl: mockFetch });
  assert.equal(second.length, 1);
  assert.equal(calls, 1);

  // Even on 429 for a fresh offset, does not throw
  force429 = true;
  const rateLimited = await getTrendingGifs(10, 10, { apiKey: 'test_key', fetchImpl: mockFetch });
  assert.deepEqual(rateLimited, []);
});
