import express from 'express';
import rateLimit from 'express-rate-limit';
import { authenticate } from '../middleware/auth.middleware.js';
import {
  getCategories,
  getCategoryGifs,
  getTrending,
  search,
  suggest,
  getRecents,
  addRecent,
  getFavorites,
  addFavorite,
  removeFavorite,
} from '../controllers/gif.controller.js';

const router = express.Router();

const gifLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 60, // 60 requests per minute per user/IP
  keyGenerator: (req) => req.user?._id?.toString() || req.ip,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    code: 'RATE_LIMIT_EXCEEDED',
    message: "You're doing that too quickly. Please wait a moment and try again.",
    data: null,
  },
});

router.use(authenticate);
router.use(gifLimiter);

router.get('/categories', getCategories);
router.get('/category/:id', getCategoryGifs);
router.get('/trending', getTrending);
router.get('/search', search);
router.get('/suggest', suggest);
router.get('/recents', getRecents);
router.post('/recents', addRecent);
router.get('/favorites', getFavorites);
router.post('/favorites', addFavorite);
router.delete('/favorites/:providerId', removeFavorite);

export default router;
