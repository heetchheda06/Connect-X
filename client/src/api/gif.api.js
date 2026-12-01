import api from './axios.js';

export const getGifCategoriesApi = async (lang = 'en') => {
  const response = await api.get('/gifs/categories', { params: { lang } });
  return response.data;
};

export const getCategoryGifsApi = async (categoryId, { cursor = 0, limit = 24, lang = 'en', signal } = {}) => {
  const response = await api.get(`/gifs/category/${encodeURIComponent(categoryId)}`, {
    params: { cursor, limit, lang },
    signal,
  });
  return response.data;
};

export const getTrendingGifsV2Api = async ({ cursor = 0, limit = 24, lang = 'en', signal } = {}) => {
  const response = await api.get('/gifs/trending', {
    params: { cursor, limit, lang },
    signal,
  });
  return response.data;
};

export const searchGifsV2Api = async ({ q, cursor = 0, limit = 24, lang = 'en', signal } = {}) => {
  const response = await api.get('/gifs/search', {
    params: { q, cursor, limit, lang },
    signal,
  });
  return response.data;
};

export const suggestGifsApi = async ({ q, lang = 'en', signal } = {}) => {
  const response = await api.get('/gifs/suggest', {
    params: { q, lang },
    signal,
  });
  return response.data;
};

export const getGifRecentsApi = async () => {
  const response = await api.get('/gifs/recents');
  return response.data;
};

export const addGifRecentApi = async (gif) => {
  const response = await api.post('/gifs/recents', {
    providerId: gif.id || gif.providerId,
    title: gif.title,
    previewUrl: gif.previewUrl,
    sendUrl: gif.sendUrl || gif.url,
    stillUrl: gif.stillUrl || '',
    width: gif.width,
    height: gif.height,
    provider: gif.provider || 'giphy',
  });
  return response.data;
};

export const getGifFavoritesApi = async () => {
  const response = await api.get('/gifs/favorites');
  return response.data;
};

export const addGifFavoriteApi = async (gif) => {
  const response = await api.post('/gifs/favorites', {
    providerId: gif.id || gif.providerId,
    title: gif.title,
    previewUrl: gif.previewUrl,
    sendUrl: gif.sendUrl || gif.url,
    stillUrl: gif.stillUrl || '',
    width: gif.width,
    height: gif.height,
    provider: gif.provider || 'giphy',
  });
  return response.data;
};

export const removeGifFavoriteApi = async (providerId) => {
  const response = await api.delete(`/gifs/favorites/${encodeURIComponent(providerId)}`);
  return response.data;
};
