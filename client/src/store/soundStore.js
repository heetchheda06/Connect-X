import { create } from 'zustand';
import {
  DEFAULT_SOUND_SETTINGS,
  mergeSoundSettings,
} from '../audio/shouldPlaySound.js';
import { soundEngine } from '../audio/soundEngine.js';
import { updateNotificationSettingsApi } from '../api/chat.api.js';

const LOCAL_CACHE_KEY = 'connectx_sound_settings';
const SYNC_CHANNEL = 'connectx_sound_settings_sync';

function loadCachedSettings() {
  try {
    const raw = localStorage.getItem(LOCAL_CACHE_KEY);
    return mergeSoundSettings(raw ? JSON.parse(raw) : null);
  } catch {
    return mergeSoundSettings(null);
  }
}

function persistLocal(settings) {
  try {
    localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

const initialSettings = loadCachedSettings();
soundEngine.setMasterVolume(initialSettings.volume);

export const useSoundStore = create((set, get) => {
  // Cross-tab live sync
  let channel = null;
  if (typeof BroadcastChannel !== 'undefined') {
    try {
      channel = new BroadcastChannel(SYNC_CHANNEL);
      channel.onmessage = (e) => {
        if (e.data?.sounds) {
          const merged = mergeSoundSettings(e.data.sounds);
          soundEngine.setMasterVolume(merged.volume);
          persistLocal(merged);
          set({ sounds: merged });
        }
      };
    } catch {
      channel = null;
    }
  }

  return {
    sounds: initialSettings,
    audioUnlocked: soundEngine.isUnlocked(),

    setAudioUnlocked: (unlocked) => set({ audioUnlocked: unlocked }),

    syncFromUser: (user) => {
      const merged = mergeSoundSettings(user?.notifications?.sounds);
      soundEngine.setMasterVolume(merged.volume);
      persistLocal(merged);
      set({ sounds: merged });
    },

    /**
     * Explicit user-initiated update from the Settings -> Notifications -> Sounds screen.
     * No other code path is permitted to turn a sound setting off.
     */
    updateSoundSettingsFromUserAction: async (partialOrUpdater) => {
      const current = get().sounds;
      const nextRaw =
        typeof partialOrUpdater === 'function'
          ? partialOrUpdater(current)
          : { ...current, ...partialOrUpdater };
      const next = mergeSoundSettings(nextRaw);

      soundEngine.setMasterVolume(next.volume);
      persistLocal(next);
      set({ sounds: next });

      if (channel) {
        try {
          channel.postMessage({ sounds: next });
        } catch {
          // ignore
        }
      }

      try {
        await updateNotificationSettingsApi({ sounds: next });
      } catch {
        // Keep local setting; never revert to off or fail silently
      }
      return next;
    },

    resetSoundSettingsFromUserAction: async () => {
      return get().updateSoundSettingsFromUserAction(DEFAULT_SOUND_SETTINGS);
    },
  };
});

soundEngine.onLockChange((unlocked) => {
  useSoundStore.getState().setAudioUnlocked(unlocked);
});
