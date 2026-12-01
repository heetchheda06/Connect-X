import React, { useEffect, useMemo, useRef, useState } from 'react';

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

export default function GifMasonryGrid({
  gifs,
  loading,
  onSelectGif,
  onTileError,
}) {
  const containerRef = useRef(null);
  const [columnCount, setColumnCount] = useState(2);
  const [loadedMap, setLoadedMap] = useState({});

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

  if (loading && (!gifs || gifs.length === 0)) {
    const skeletonHeights = [110, 145, 130, 95, 140, 115];
    return (
      <div
        ref={containerRef}
        className="flex gap-2 p-1"
        aria-label="Loading GIFs"
      >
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
          {colItems.map((gif) => {
            const isLoaded = Boolean(loadedMap[gif.id]);
            const aspectRatio = `${gif.width} / ${gif.height}`;
            return (
              <button
                key={gif.id}
                type="button"
                onClick={() => onSelectGif(gif)}
                aria-label={gif.title || 'Send GIF'}
                style={{ aspectRatio }}
                className="group relative w-full rounded-xl overflow-hidden bg-surface-alt cursor-pointer hover:ring-2 hover:ring-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-400 transition-all block"
              >
                {!isLoaded && (
                  <div className="absolute inset-0 bg-surface-alt animate-pulse" />
                )}
                <img
                  src={gif.previewUrl || gif.url}
                  alt={gif.title || 'GIF'}
                  loading="lazy"
                  onLoad={() =>
                    setLoadedMap((prev) =>
                      prev[gif.id] ? prev : { ...prev, [gif.id]: true }
                    )
                  }
                  onError={() => onTileError?.(gif.id)}
                  className={`w-full h-full object-cover transition-transform duration-200 group-hover:scale-105 ${
                    isLoaded ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
