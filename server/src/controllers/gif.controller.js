import UserGifState from '../models/userGifState.model.js';
import {
  fetchTrendingPage,
  fetchSearchPage,
  fetchCategoryPage,
  getCategoriesWithCovers,
  getGifSuggestions,
} from '../services/gifService.js';

const MAX_RECENTS = 30;
const MAX_FAVORITES = 200;

function resolveRating(req) {
  const familyFriendly = req.user?.settings?.gifFamilyFriendly;
  if (familyFriendly === false) {
    return 'pg-13';
  }
  return process.env.GIF_DEFAULT_RATING || 'g';
}

function resolveLang(req) {
  const lang = req.query.lang || req.user?.settings?.language || 'en';
  return lang === 'hi' ? 'hi' : 'en';
}

function normalizeSnapshot(body) {
  const providerId = String(body.providerId || body.id || '').trim();
  const previewUrl = String(body.previewUrl || '').trim();
  const sendUrl = String(body.sendUrl || body.url || '').trim();
  if (!providerId || !previewUrl || !sendUrl) return null;

  return {
    providerId,
    title: String(body.title || 'GIF').trim() || 'GIF',
    previewUrl,
    sendUrl,
    stillUrl: String(body.stillUrl || '').trim(),
    width: Number(body.width) > 0 ? Number(body.width) : 300,
    height: Number(body.height) > 0 ? Number(body.height) : 200,
    provider: String(body.provider || 'giphy').trim(),
    addedAt: new Date(),
  };
}

export const getCategories = async (req, res, next) => {
  try {
    const rating = resolveRating(req);
    const lang = resolveLang(req);
    const data = await getCategoriesWithCovers({ rating, lang });
    return res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

export const getCategoryGifs = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { cursor = 0, limit = 24 } = req.query;
    const rating = resolveRating(req);
    const lang = resolveLang(req);

    const page = await fetchCategoryPage(id, limit, cursor, { rating, lang });
    if (!page) {
      return res.status(404).json({
        success: false,
        message: "We couldn't find that GIF category.",
      });
    }

    return res.status(200).json({ success: true, data: page });
  } catch (err) {
    next(err);
  }
};

export const getTrending = async (req, res, next) => {
  try {
    const { limit = 24, cursor, offset = 0 } = req.query;
    const rating = resolveRating(req);
    const lang = resolveLang(req);
    const page = await fetchTrendingPage(limit, cursor ?? offset, { rating, lang });
    return res.status(200).json({ success: true, data: page });
  } catch (err) {
    next(err);
  }
};

export const search = async (req, res, next) => {
  try {
    const { q = '', limit = 24, cursor, offset = 0 } = req.query;
    const rating = resolveRating(req);
    const lang = resolveLang(req);
    const page = await fetchSearchPage(q, limit, cursor ?? offset, { rating, lang });

    if (page.blocked) {
      return res.status(400).json({
        success: false,
        code: 'GIF_SEARCH_BLOCKED',
        message: page.notice || 'Please try a family-friendly search word.',
        data: { gifs: [], blocked: true },
      });
    }

    return res.status(200).json({ success: true, data: page });
  } catch (err) {
    next(err);
  }
};

export const suggest = async (req, res, next) => {
  try {
    const { q = '' } = req.query;
    const lang = resolveLang(req);
    const suggestions = await getGifSuggestions(q, { lang });
    return res.status(200).json({ success: true, data: { suggestions } });
  } catch (err) {
    next(err);
  }
};

export const getRecents = async (req, res, next) => {
  try {
    const state = await UserGifState.findOne({ user: req.user._id }).lean();
    return res.status(200).json({
      success: true,
      data: { recents: state?.recents || [] },
    });
  } catch (err) {
    next(err);
  }
};

export const addRecent = async (req, res, next) => {
  try {
    const snapshot = normalizeSnapshot(req.body);
    if (!snapshot) {
      return res.status(400).json({
        success: false,
        message: 'GIF details are incomplete.',
      });
    }

    let state = await UserGifState.findOne({ user: req.user._id });
    if (!state) {
      state = new UserGifState({ user: req.user._id, recents: [], favorites: [] });
    }

    state.recents = [
      snapshot,
      ...state.recents.filter((item) => item.providerId !== snapshot.providerId),
    ].slice(0, MAX_RECENTS);

    await state.save();
    return res.status(200).json({
      success: true,
      data: { recents: state.recents },
    });
  } catch (err) {
    next(err);
  }
};

export const getFavorites = async (req, res, next) => {
  try {
    const state = await UserGifState.findOne({ user: req.user._id }).lean();
    return res.status(200).json({
      success: true,
      data: { favorites: state?.favorites || [] },
    });
  } catch (err) {
    next(err);
  }
};

export const addFavorite = async (req, res, next) => {
  try {
    const snapshot = normalizeSnapshot(req.body);
    if (!snapshot) {
      return res.status(400).json({
        success: false,
        message: 'GIF details are incomplete.',
      });
    }

    let state = await UserGifState.findOne({ user: req.user._id });
    if (!state) {
      state = new UserGifState({ user: req.user._id, recents: [], favorites: [] });
    }

    const exists = state.favorites.some((item) => item.providerId === snapshot.providerId);
    if (!exists) {
      if (state.favorites.length >= MAX_FAVORITES) {
        return res.status(400).json({
          success: false,
          message: `You can save up to ${MAX_FAVORITES} favorite GIFs. Remove one to add another.`,
        });
      }
      state.favorites.unshift(snapshot);
      await state.save();
    }

    return res.status(200).json({
      success: true,
      data: { favorites: state.favorites },
    });
  } catch (err) {
    next(err);
  }
};

export const removeFavorite = async (req, res, next) => {
  try {
    const { providerId } = req.params;
    const state = await UserGifState.findOne({ user: req.user._id });
    if (state) {
      state.favorites = state.favorites.filter((item) => item.providerId !== providerId);
      await state.save();
    }

    return res.status(200).json({
      success: true,
      data: { favorites: state?.favorites || [] },
    });
  } catch (err) {
    next(err);
  }
};
