import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Search,
  X,
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
  WifiOff,
  Clock,
  Sparkles,
  LayoutGrid,
} from 'lucide-react';
import GifMasonryGrid from './GifMasonryGrid.jsx';
import {
  getGifCategoriesApi,
  getCategoryGifsApi,
  getTrendingGifsV2Api,
  searchGifsV2Api,
  suggestGifsApi,
  getGifRecentsApi,
  addGifRecentApi,
  getGifFavoritesApi,
  addGifFavoriteApi,
  removeGifFavoriteApi,
} from '../../api/gif.api.js';
import { useAuthStore } from '../../store/authStore.js';

const RECENT_SEARCHES_KEY = 'connectx_gif_recent_searches';
const SYNC_CHANNEL = 'connectx_gif_sync';
const MAX_RECENT_SEARCHES = 8;

function loadRecentSearches() {
  try {
    const raw = localStorage.getItem(RECENT_SEARCHES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.slice(0, MAX_RECENT_SEARCHES) : [];
  } catch {
    return [];
  }
}

function saveRecentSearch(term) {
  const clean = (term || '').trim();
  if (!clean) return loadRecentSearches();
  const next = [clean, ...loadRecentSearches().filter((t) => t.toLowerCase() !== clean.toLowerCase())].slice(
    0,
    MAX_RECENT_SEARCHES
  );
  try {
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

export default function GifTab({ isVisible, onSelectGif, onClose }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'hi' ? 'hi' : 'en';
  const user = useAuthStore((s) => s.user);

  // Respect user gifAutoPlay setting and prefers-reduced-motion
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handler = (e) => setPrefersReducedMotion(e.matches);
    mq.addEventListener?.('change', handler);
    return () => mq.removeEventListener?.('change', handler);
  }, []);

  const autoPlay = user?.gifAutoPlay !== false && !prefersReducedMotion;

  // Navigation & chip state
  const [selectedChip, setSelectedChip] = useState('trending'); // 'trending' | 'recent' | 'favorites' | categoryId
  const [showAllCategories, setShowAllCategories] = useState(false);

  // Favorites state
  const [favoriteIds, setFavoriteIds] = useState(() => new Set());

  // Search state
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [recentSearches, setRecentSearches] = useState(loadRecentSearches);
  const [remoteSuggestions, setRemoteSuggestions] = useState([]);

  // Categories & GIFs state
  const [groups, setGroups] = useState([]);
  const [categories, setCategories] = useState([]);
  const [gifs, setGifs] = useState([]);
  const [failedGifIds, setFailedGifIds] = useState(() => new Set());
  const [cursor, setCursor] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  const chipsRowRef = useRef(null);
  const scrollContainerRef = useRef(null);
  const sentinelRef = useRef(null);
  const abortControllerRef = useRef(null);
  const suggestAbortRef = useRef(null);
  const savedScrollTopRef = useRef(0);

  // Track browser online/offline state
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Restore scroll position when panel re-opens
  useEffect(() => {
    if (isVisible && scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = savedScrollTopRef.current;
    }
  }, [isVisible]);

  // Fetch favorites once and sync across tabs
  const refreshFavorites = useCallback(() => {
    getGifFavoritesApi()
      .then((res) => {
        if (res.success && Array.isArray(res.data?.favorites)) {
          setFavoriteIds(new Set(res.data.favorites.map((f) => f.providerId)));
          if (selectedChip === 'favorites') {
            setGifs(res.data.favorites.map((f) => ({ ...f, id: f.providerId })));
          }
        }
      })
      .catch(() => {});
  }, [selectedChip]);

  useEffect(() => {
    if (!isVisible) return;
    refreshFavorites();
  }, [isVisible, refreshFavorites]);

  useEffect(() => {
    let channel = null;
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel(SYNC_CHANNEL);
      channel.onmessage = () => refreshFavorites();
    }
    const onStorage = (e) => {
      if (e.key === SYNC_CHANNEL) refreshFavorites();
    };
    window.addEventListener('storage', onStorage);
    return () => {
      channel?.close();
      window.removeEventListener('storage', onStorage);
    };
  }, [refreshFavorites]);

  const broadcastSync = () => {
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        const ch = new BroadcastChannel(SYNC_CHANNEL);
        ch.postMessage({ type: 'gif_sync', at: Date.now() });
        ch.close();
      }
      localStorage.setItem(SYNC_CHANNEL, String(Date.now()));
    } catch {
      // ignore storage errors
    }
  };

  // Fetch curated categories once
  useEffect(() => {
    if (!isVisible || categories.length > 0) return;
    getGifCategoriesApi(lang)
      .then((res) => {
        if (res.success && res.data) {
          setGroups(res.data.groups || []);
          setCategories(res.data.categories || []);
        }
      })
      .catch(() => {});
  }, [isVisible, lang, categories.length]);

  // Debounce search input (300ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Fetch autocomplete suggestions while typing
  useEffect(() => {
    const q = searchInput.trim();
    if (!q || !isVisible || !isOnline) {
      setRemoteSuggestions([]);
      return;
    }
    suggestAbortRef.current?.abort();
    const controller = new AbortController();
    suggestAbortRef.current = controller;

    suggestGifsApi({ q, lang, signal: controller.signal })
      .then((res) => {
        if (res.success && Array.isArray(res.data?.suggestions)) {
          setRemoteSuggestions(res.data.suggestions);
        }
      })
      .catch(() => {});

    return () => controller.abort();
  }, [searchInput, isVisible, isOnline, lang]);

  const loadGifs = useCallback(
    async ({ nextCursor = 0, append = false } = {}) => {
      if (!isOnline) return;

      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        if (append) {
          setLoadingMore(true);
        } else {
          setLoading(true);
          setError('');
          setNotice('');
        }

        let res;
        if (debouncedQuery) {
          res = await searchGifsV2Api({
            q: debouncedQuery,
            cursor: nextCursor,
            limit: 24,
            lang,
            signal: controller.signal,
          });
          if (!append && res.success) {
            setRecentSearches(saveRecentSearch(debouncedQuery));
          }
        } else if (selectedChip === 'recent') {
          const recentsRes = await getGifRecentsApi();
          const list = (recentsRes.data?.recents || []).map((r) => ({
            ...r,
            id: r.providerId,
          }));
          res = { success: true, data: { gifs: list, nextCursor: null, hasMore: false } };
        } else if (selectedChip === 'favorites') {
          const favRes = await getGifFavoritesApi();
          const list = (favRes.data?.favorites || []).map((f) => ({
            ...f,
            id: f.providerId,
          }));
          res = { success: true, data: { gifs: list, nextCursor: null, hasMore: false } };
        } else if (selectedChip === 'trending') {
          res = await getTrendingGifsV2Api({
            cursor: nextCursor,
            limit: 24,
            lang,
            signal: controller.signal,
          });
        } else {
          res = await getCategoryGifsApi(selectedChip, {
            cursor: nextCursor,
            limit: 24,
            lang,
            signal: controller.signal,
          });
        }

        if (res?.success && res.data) {
          const incoming = res.data.gifs || [];
          setGifs((prev) => {
            if (!append) return incoming;
            const seen = new Set(prev.map((item) => item.id));
            return [...prev, ...incoming.filter((item) => !seen.has(item.id))];
          });
          setCursor(res.data.nextCursor ?? null);
          setHasMore(Boolean(res.data.hasMore && res.data.nextCursor !== null));
          setNotice(res.data.notice || '');
        }
      } catch (err) {
        if (err.name === 'CanceledError' || err.name === 'AbortError') return;
        const msg = err.response?.data?.message || t('gifs.loadError');
        if (!append) setError(msg);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [debouncedQuery, selectedChip, lang, isOnline, t]
  );

  // Reload whenever active chip, search query, or visibility changes
  useEffect(() => {
    if (!isVisible || showAllCategories) return;
    loadGifs({ nextCursor: 0, append: false });
    return () => abortControllerRef.current?.abort();
  }, [isVisible, showAllCategories, selectedChip, debouncedQuery, loadGifs]);

  // Infinite scroll via IntersectionObserver
  useEffect(() => {
    const sentinel = sentinelRef.current;
    const root = scrollContainerRef.current;
    if (!sentinel || !root || !hasMore || loading || loadingMore || showAllCategories) {
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && hasMore && cursor !== null && !loadingMore) {
          loadGifs({ nextCursor: cursor, append: true });
        }
      },
      { root, rootMargin: '120px' }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, cursor, loading, loadingMore, showAllCategories, loadGifs]);

  const visibleGifs = useMemo(
    () => gifs.filter((g) => !failedGifIds.has(g.id)),
    [gifs, failedGifIds]
  );

  const handleTileError = (gifId) => {
    setFailedGifIds((prev) => {
      if (prev.has(gifId)) return prev;
      const next = new Set(prev);
      next.add(gifId);
      return next;
    });
    if (favoriteIds.has(gifId)) {
      removeGifFavoriteApi(gifId)
        .then(() => {
          setFavoriteIds((prev) => {
            const next = new Set(prev);
            next.delete(gifId);
            return next;
          });
          broadcastSync();
        })
        .catch(() => {});
    }
  };

  const handleToggleFavorite = async (gif) => {
    const id = gif.id || gif.providerId;
    if (!id) return;
    const currentlyFav = favoriteIds.has(id);

    setFavoriteIds((prev) => {
      const next = new Set(prev);
      if (currentlyFav) next.delete(id);
      else next.add(id);
      return next;
    });

    if (currentlyFav && selectedChip === 'favorites') {
      setGifs((prev) => prev.filter((item) => item.id !== id));
    }

    try {
      if (currentlyFav) {
        await removeGifFavoriteApi(id);
      } else {
        await addGifFavoriteApi(gif);
      }
      broadcastSync();
    } catch {
      refreshFavorites();
    }
  };

  const handleSelectGifAndTrack = (gif) => {
    addGifRecentApi(gif)
      .then(() => broadcastSync())
      .catch(() => {});
    onSelectGif(gif);
  };

  const matchingCategories = useMemo(() => {
    const q = searchInput.trim().toLowerCase();
    if (!q) return [];
    return categories
      .filter((c) => t(c.labelKey).toLowerCase().includes(q) || c.id.includes(q))
      .slice(0, 4);
  }, [searchInput, categories, t]);

  const scrollChips = (dir) => {
    if (!chipsRowRef.current) return;
    chipsRowRef.current.scrollBy({ left: dir * 160, behavior: 'smooth' });
  };

  const handleClearSearch = () => {
    setSearchInput('');
    setDebouncedQuery('');
    setSearchFocused(false);
  };

  const handleSelectSuggestion = (term) => {
    setSearchInput(term);
    setDebouncedQuery(term);
    setShowAllCategories(false);
    setSearchFocused(false);
  };

  const showSuggestionsDropdown =
    searchFocused &&
    (matchingCategories.length > 0 ||
      remoteSuggestions.length > 0 ||
      (!searchInput.trim() && recentSearches.length > 0));

  const emptyMessage = debouncedQuery
    ? t('gifs.noGifsFound')
    : selectedChip === 'recent'
    ? t('gifs.noRecents')
    : selectedChip === 'favorites'
    ? t('gifs.noFavorites')
    : t('gifs.noGifsFound');

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Search Bar */}
      <div className="px-2 pt-2 pb-1.5 relative">
        <div className="relative">
          <input
            type="text"
            value={searchInput}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setTimeout(() => setSearchFocused(false), 150)}
            onChange={(e) => {
              setSearchInput(e.target.value);
              if (showAllCategories) setShowAllCategories(false);
            }}
            placeholder={t('gifs.searchPlaceholder')}
            aria-label={t('gifs.searchPlaceholder')}
            className="w-full pl-8 pr-14 py-2 text-xs bg-surface-alt border border-border-main rounded-button text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-brand-400"
          />
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-text-muted pointer-events-none" />
          {searchInput && (
            <button
              type="button"
              onClick={handleClearSearch}
              aria-label={t('gifs.clearSearch')}
              className="absolute right-2 top-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium text-text-secondary hover:text-text-primary hover:bg-surface transition-colors flex items-center gap-0.5"
            >
              <X className="w-3 h-3" />
              <span>{t('gifs.clearSearch')}</span>
            </button>
          )}
        </div>

        {/* Search Suggestions & Recent Searches */}
        {showSuggestionsDropdown && (
          <div className="absolute left-2 right-2 top-11 z-30 bg-surface border border-border-main rounded-2xl shadow-lg p-2 max-h-52 overflow-y-auto space-y-2">
            {matchingCategories.length > 0 && (
              <div>
                <p className="text-[10px] font-semibold text-text-muted px-2 mb-1">
                  {t('gifs.matchingCategories')}
                </p>
                <div className="flex flex-wrap gap-1 px-1">
                  {matchingCategories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onMouseDown={() => {
                        setSearchInput('');
                        setDebouncedQuery('');
                        setSelectedChip(cat.id);
                        setShowAllCategories(false);
                        setSearchFocused(false);
                      }}
                      className="px-2.5 py-1 rounded-full bg-surface-alt hover:bg-brand-50 text-xs text-text-primary flex items-center gap-1"
                    >
                      <span>{cat.icon}</span>
                      <span>{t(cat.labelKey)}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {remoteSuggestions.length > 0 && (
              <div>
                <p className="text-[10px] font-semibold text-text-muted px-2 mb-1">
                  {t('gifs.suggestions')}
                </p>
                <div className="space-y-0.5">
                  {remoteSuggestions.map((term) => (
                    <button
                      key={term}
                      type="button"
                      onMouseDown={() => handleSelectSuggestion(term)}
                      className="w-full text-left px-2 py-1.5 rounded-lg text-xs text-text-primary hover:bg-surface-alt flex items-center gap-2"
                    >
                      <Sparkles className="w-3 h-3 text-brand-500" />
                      <span>{term}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {!searchInput.trim() && recentSearches.length > 0 && (
              <div>
                <div className="flex items-center justify-between px-2 mb-1">
                  <p className="text-[10px] font-semibold text-text-muted">
                    {t('gifs.recentSearches')}
                  </p>
                  <button
                    type="button"
                    onMouseDown={() => {
                      localStorage.removeItem(RECENT_SEARCHES_KEY);
                      setRecentSearches([]);
                    }}
                    className="text-[10px] text-brand-600 hover:underline"
                  >
                    {t('gifs.clearHistory')}
                  </button>
                </div>
                <div className="space-y-0.5">
                  {recentSearches.map((term) => (
                    <button
                      key={term}
                      type="button"
                      onMouseDown={() => handleSelectSuggestion(term)}
                      className="w-full text-left px-2 py-1.5 rounded-lg text-xs text-text-primary hover:bg-surface-alt flex items-center gap-2"
                    >
                      <Clock className="w-3 h-3 text-text-muted" />
                      <span>{term}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Category Chips Row */}
      {!showAllCategories && (
        <div className="relative flex items-center px-2 pb-1.5 border-b border-border-main/50">
          <button
            type="button"
            onClick={() => scrollChips(-1)}
            aria-label="Scroll categories left"
            className="hidden sm:flex items-center justify-center w-6 h-6 rounded-full bg-surface-alt/80 hover:bg-surface-alt text-text-secondary shrink-0 mr-1"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>

          <div
            ref={chipsRowRef}
            role="tablist"
            aria-label={t('gifs.categoriesLabel')}
            className="flex-1 flex items-center gap-1.5 overflow-x-auto no-scrollbar snap-x snap-mandatory py-0.5"
          >
            {[
              { id: 'trending', label: t('gifs.trending') },
              { id: 'recent', label: t('gifs.recent') },
              { id: 'favorites', label: t('gifs.favorites') },
            ].map((chip) => {
              const active = !debouncedQuery && selectedChip === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setSearchInput('');
                    setDebouncedQuery('');
                    setSelectedChip(chip.id);
                  }}
                  className={`snap-start shrink-0 min-h-[32px] px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-brand-500 text-white shadow-sm'
                      : 'bg-surface-alt text-text-secondary hover:text-text-primary'
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}

            {categories.map((cat) => {
              const active = !debouncedQuery && selectedChip === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setSearchInput('');
                    setDebouncedQuery('');
                    setSelectedChip(cat.id);
                  }}
                  className={`snap-start shrink-0 min-h-[32px] px-3 py-1 rounded-full text-xs font-semibold transition-colors flex items-center gap-1 ${
                    active
                      ? 'bg-brand-500 text-white shadow-sm'
                      : 'bg-surface-alt text-text-secondary hover:text-text-primary'
                  }`}
                >
                  <span>{cat.icon}</span>
                  <span>{t(cat.labelKey)}</span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setShowAllCategories(true)}
              className="snap-start shrink-0 min-h-[32px] px-3 py-1 rounded-full text-xs font-semibold bg-surface-alt text-brand-600 hover:bg-brand-50 transition-colors flex items-center gap-1"
            >
              <LayoutGrid className="w-3 h-3" />
              <span>{t('gifs.allCategories')}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => scrollChips(1)}
            aria-label="Scroll categories right"
            className="hidden sm:flex items-center justify-center w-6 h-6 rounded-full bg-surface-alt/80 hover:bg-surface-alt text-text-secondary shrink-0 ml-1"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Content Area */}
      {showAllCategories ? (
        <div className="flex-1 overflow-y-auto p-2 space-y-4 no-scrollbar">
          <div className="flex items-center gap-2 pb-1 border-b border-border-main/50">
            <button
              type="button"
              onClick={() => setShowAllCategories(false)}
              aria-label={t('gifs.backToGifs')}
              className="p-1.5 rounded-full hover:bg-surface-alt text-text-primary transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <h3 className="text-xs font-bold text-text-primary">
              {t('gifs.allCategories')}
            </h3>
          </div>

          {groups.map((group) => {
            const groupCats = categories.filter((c) => c.group === group.id);
            if (groupCats.length === 0) return null;
            return (
              <div key={group.id} className="space-y-2">
                <h4 className="text-[11px] font-bold text-text-secondary px-1">
                  {t(group.labelKey)}
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {groupCats.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setSearchInput('');
                        setDebouncedQuery('');
                        setSelectedChip(cat.id);
                        setShowAllCategories(false);
                      }}
                      className="relative h-20 rounded-xl overflow-hidden bg-surface-alt group text-left focus:outline-none focus:ring-2 focus:ring-brand-400"
                    >
                      {cat.cover?.previewUrl && (
                        <img
                          src={cat.cover.previewUrl}
                          alt={t(cat.labelKey)}
                          loading="lazy"
                          className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
                        />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent flex items-end p-2">
                        <span className="text-xs font-bold text-white leading-tight drop-shadow">
                          {t(cat.labelKey)}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div
          ref={scrollContainerRef}
          onScroll={(e) => {
            savedScrollTopRef.current = e.currentTarget.scrollTop;
          }}
          className="flex-1 overflow-y-auto px-1.5 py-1 no-scrollbar"
        >
          {notice && (
            <div className="mx-1 mb-1.5 px-2.5 py-1 rounded-lg bg-brand-50 text-brand-700 text-[11px] font-medium">
              {notice}
            </div>
          )}

          {!isOnline ? (
            <div className="py-12 px-4 text-center text-xs text-text-muted space-y-2">
              <WifiOff className="w-6 h-6 mx-auto text-text-muted" />
              <p>{t('gifs.offline')}</p>
            </div>
          ) : error ? (
            <div className="py-10 px-4 text-center text-xs text-text-muted space-y-2">
              <p>{error}</p>
              <button
                type="button"
                onClick={() => loadGifs({ nextCursor: 0, append: false })}
                className="px-3 py-1.5 rounded-full bg-brand-500 text-white font-semibold hover:bg-brand-600 transition-colors"
              >
                {t('gifs.tryAgain')}
              </button>
            </div>
          ) : loading || visibleGifs.length > 0 ? (
            <>
              <GifMasonryGrid
                gifs={visibleGifs}
                loading={loading}
                favoriteIds={favoriteIds}
                autoPlay={autoPlay}
                onSelectGif={handleSelectGifAndTrack}
                onToggleFavorite={handleToggleFavorite}
                onTileError={handleTileError}
                onClose={onClose}
              />
              {hasMore && <div ref={sentinelRef} className="h-4" />}
              {loadingMore && (
                <div className="py-2 text-center text-[11px] text-text-muted">
                  {t('common.loading')}
                </div>
              )}
              {!hasMore && !loading && visibleGifs.length > 0 && (
                <div className="py-3 text-center text-[11px] text-text-muted">
                  {t('gifs.endOfResults')}
                </div>
              )}
            </>
          ) : (
            <div className="py-10 px-4 text-center text-xs text-text-muted">
              {emptyMessage}
            </div>
          )}
        </div>
      )}

      {/* Provider Attribution Footer */}
      <div className="px-3 py-1 border-t border-border-main/50 bg-surface-alt/40 flex items-center justify-end">
        <span className="text-[10px] font-medium text-text-muted">
          {t('gifs.poweredBy')}
        </span>
      </div>
    </div>
  );
}
