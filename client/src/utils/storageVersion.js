export const STORAGE_VERSION = '2026-12-01-r1';

const STORAGE_VERSION_KEY = 'connectx_storage_version';

/**
 * Clears all client-side saved sign-in data, cached chats, settings,
 * CacheStorage, and IndexedDB databases whenever STORAGE_VERSION changes.
 */
export const enforceStorageVersion = () => {
  try {
    const current = localStorage.getItem(STORAGE_VERSION_KEY);
    if (current === STORAGE_VERSION) {
      return false;
    }

    localStorage.clear();
    sessionStorage.clear();
    localStorage.setItem(STORAGE_VERSION_KEY, STORAGE_VERSION);

    if (typeof caches !== 'undefined' && caches.keys) {
      caches
        .keys()
        .then((keys) => Promise.all(keys.map((key) => caches.delete(key))))
        .catch(() => {});
    }

    if (typeof indexedDB !== 'undefined' && indexedDB.databases) {
      indexedDB
        .databases()
        .then((dbs) => {
          dbs.forEach((db) => {
            if (db.name) indexedDB.deleteDatabase(db.name);
          });
        })
        .catch(() => {});
    }

    return true;
  } catch {
    return false;
  }
};
