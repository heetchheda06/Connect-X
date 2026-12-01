import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Star, Play } from 'lucide-react';

/**
 * Distributes GIF items into `columnCount` columns using a shortest-column
 * algorithm based on each GIF's aspect ratio (height / width).
 * Tiles inside each column sit in normal flex flow so they can never overlap.
 */
export function distributeMasonryColumns(items, columnCount = 2) {
  const count = Math.max(1, columnCount);
  const columns = Array.from({ length: count }, () => []);
  const heights = new Array(count).fill(0);

  for (const item of items || []) {
    if (!item || !item.id) continue;
    const width = Number(item.width) > 0 ? Number(item.width) : 300;
    const height = Number(item.height) > 0 ? Number(item.height) : 200;
    const normalizedHeight = height / width;

    let shortestIndex = 0;
    for (let i = 1; i < count; i += 1) {
      if (heights[i] < heights[shortestIndex]) {
        shortestIndex = i;
      }
    }

    columns[shortestIndex].push({
      ...item,
      width,
      height,
    });
    heights[shortestIndex] += normalizedHeight;
  }

  return columns;
}

function GifTile({
  gif,
  isFavorite,
  autoPlay,
  onSelectGif,
  onToggleFavorite,
  onTileError,
  onKeyDown,
  registerRef,
}) {
  const { t } = useTranslation();
  const [loaded, setLoaded] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [inView, setInView] = useState(true);
  const tileRef = useRef(null);
  const longPressTimerRef = useRef(null);
  const longPressedRef = useRef(false);

  useEffect(() => {
    const el = tileRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        setInView(Boolean(entries[0]?.isIntersecting));
      },
      { rootMargin: '80px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const shouldAnimate = inView && (autoPlay || hovered);
  const displaySrc =
    !shouldAnimate && gif.stillUrl ? gif.stillUrl : gif.previewUrl || gif.url;

  const startLongPress = () => {
    longPressedRef.current = false;
    longPressTimerRef.current = setTimeout(() => {
      longPressedRef.current = true;
      onToggleFavorite?.(gif);
    }, 500);
  };

  const cancelLongPress = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  return (
    <div
      className="group relative w-full rounded-xl overflow-hidden bg-surface-alt"
      style={{ aspectRatio: `${gif.width} / ${gif.height}` }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <button
        ref={(el) => {
          tileRef.current = el;
          registerRef?.(gif.id, el);
        }}
        type="button"
        onClick={() => {
          if (longPressedRef.current) {
            longPressedRef.current = false;
            return;
          }
          onSelectGif(gif);
        }}
        onTouchStart={startLongPress}
        onTouchEnd={cancelLongPress}
        onTouchMove={cancelLongPress}
        onKeyDown={(e) => onKeyDown?.(e, gif.id)}
        aria-label={gif.title || 'GIF'}
        className="w-full h-full block cursor-pointer hover:ring-2 hover:ring-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-400 rounded-xl overflow-hidden"
      >
        {!loaded && <div className="absolute inset-0 bg-surface-alt animate-pulse" />}
        <img
          src={displaySrc}
          alt={gif.title || 'GIF'}
          loading="lazy"
          onLoad={() => setLoaded(true)}
          onError={() => onTileError?.(gif.id)}
          className={`w-full h-full object-cover transition-transform duration-200 group-hover:scale-105 ${
            loaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
        {!autoPlay && !hovered && gif.stillUrl && (
          <span
            aria-hidden="true"
            className="absolute bottom-1.5 left-1.5 w-6 h-6 rounded-full bg-black/60 text-white flex items-center justify-center"
          >
            <Play className="w-3 h-3 fill-current" />
          </span>
        )}
      </button>

      {onToggleFavorite && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(gif);
          }}
          aria-label={isFavorite ? t('gifs.favoriteRemove') : t('gifs.favoriteAdd')}
          aria-pressed={isFavorite}
          className={`absolute top-1 right-1 min-w-[28px] min-h-[28px] p-1.5 rounded-full transition-all flex items-center justify-center ${
            isFavorite
              ? 'bg-amber-400 text-white opacity-100 shadow-sm'
              : 'bg-black/50 text-white opacity-0 group-hover:opacity-100 focus:opacity-100'
          }`}
        >
          <Star className={`w-3.5 h-3.5 ${isFavorite ? 'fill-current' : ''}`} />
        </button>
      )}
    </div>
  );
}

export default function GifMasonryGrid({
  gifs,
  loading,
  favoriteIds,
  autoPlay = true,
  onSelectGif,
  onToggleFavorite,
  onTileError,
  onClose,
}) {
  const containerRef = useRef(null);
  const tileRefs = useRef(new Map());
  const [columnCount, setColumnCount] = useState(2);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;

    const updateColumns = () => {
      const width = el.clientWidth || 360;
      setColumnCount(width >= 420 ? 3 : 2);
    };

    updateColumns();
    const observer = new ResizeObserver(updateColumns);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const columns = useMemo(
    () => distributeMasonryColumns(gifs, columnCount),
    [gifs, columnCount]
  );

  const registerRef = (id, el) => {
    if (el) {
      tileRefs.current.set(id, el);
    } else {
      tileRefs.current.delete(id);
    }
  };

  const handleTileKeyDown = (e, currentId) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose?.();
      return;
    }

    const idx = (gifs || []).findIndex((g) => g.id === currentId);
    if (idx === -1) return;

    let nextIdx = -1;
    if (e.key === 'ArrowRight') nextIdx = Math.min(gifs.length - 1, idx + 1);
    else if (e.key === 'ArrowLeft') nextIdx = Math.max(0, idx - 1);
    else if (e.key === 'ArrowDown') nextIdx = Math.min(gifs.length - 1, idx + columnCount);
    else if (e.key === 'ArrowUp') nextIdx = Math.max(0, idx - columnCount);

    if (nextIdx !== -1 && nextIdx !== idx) {
      e.preventDefault();
      const target = gifs[nextIdx];
      tileRefs.current.get(target?.id)?.focus();
    }
  };

  if (loading && (!gifs || gifs.length === 0)) {
    const skeletonHeights = [110, 145, 130, 95, 140, 115];
    return (
      <div ref={containerRef} className="flex gap-2 p-1" aria-label="Loading GIFs">
        {Array.from({ length: columnCount }).map((_, colIdx) => (
          <div key={colIdx} className="flex-1 flex flex-col gap-2">
            {skeletonHeights
              .filter((__, idx) => idx % columnCount === colIdx)
              .map((h, i) => (
                <div
                  key={i}
                  style={{ height: `${h}px` }}
                  className="w-full rounded-xl bg-surface-alt animate-pulse"
                />
              ))}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div ref={containerRef} className="flex gap-2 p-1 items-start">
      {columns.map((colItems, colIdx) => (
        <div key={colIdx} className="flex-1 flex flex-col gap-2 min-w-0">
          {colItems.map((gif) => (
            <GifTile
              key={gif.id}
              gif={gif}
              isFavorite={Boolean(favoriteIds?.has(gif.id))}
              autoPlay={autoPlay}
              onSelectGif={onSelectGif}
              onToggleFavorite={onToggleFavorite}
              onTileError={onTileError}
              onKeyDown={handleTileKeyDown}
              registerRef={registerRef}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
