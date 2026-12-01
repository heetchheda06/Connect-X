export const DEFAULT_SOUND_SETTINGS = {
  callRingtone: { enabled: true, tone: 'ocean' },
  messageSound: { enabled: true, tone: 'bubble' },
  groupSounds: true,
  conversationTones: true,
  volume: 80,
  vibrate: true,
};

/**
 * Merges saved sound settings over all-on defaults so existing users
 * or partial objects always have every sound enabled by default.
 */
export function mergeSoundSettings(saved) {
  const s = saved && typeof saved === 'object' ? saved : {};
  return {
    callRingtone: {
      enabled: s.callRingtone?.enabled !== false,
      tone: s.callRingtone?.tone || DEFAULT_SOUND_SETTINGS.callRingtone.tone,
    },
    messageSound: {
      enabled: s.messageSound?.enabled !== false,
      tone: s.messageSound?.tone || DEFAULT_SOUND_SETTINGS.messageSound.tone,
    },
    groupSounds: s.groupSounds !== false,
    conversationTones: s.conversationTones !== false,
    volume:
      typeof s.volume === 'number' && Number.isFinite(s.volume)
        ? Math.min(100, Math.max(0, s.volume))
        : DEFAULT_SOUND_SETTINGS.volume,
    vibrate: s.vibrate !== false,
  };
}

/**
 * Single shared decision function for when a sound should play.
 * Temporary quiet states (mute, DND, blocked, backfill) never alter saved settings.
 */
export function shouldPlaySound(event, user, settings) {
  const merged = mergeSoundSettings(settings || user?.notifications?.sounds);

  if (merged.volume <= 0) {
    return { play: false, reason: 'volume_zero' };
  }

  if (!event || !event.type) {
    return { play: false, reason: 'invalid_event' };
  }

  if (event.type === 'call') {
    if (!merged.callRingtone.enabled) {
      return { play: false, reason: 'call_sound_off' };
    }
    if (event.isDndActive) {
      return { play: false, reason: 'dnd_active' };
    }
    if (event.isCallerBlocked) {
      return { play: false, reason: 'caller_blocked' };
    }
    if (event.status !== 'ringing') {
      return { play: false, reason: 'not_ringing' };
    }
    return {
      play: true,
      tone: merged.callRingtone.tone,
      vibrate: merged.vibrate,
      volume: merged.volume,
    };
  }

  if (event.type === 'message') {
    if (event.isBackfill) {
      return { play: false, reason: 'backfill' };
    }
    if (event.isSystemOrReactionOrEdit) {
      return { play: false, reason: 'non_alert_type' };
    }
    if (event.isSenderBlocked) {
      return { play: false, reason: 'sender_blocked' };
    }
    if (event.isMessageRequest) {
      return { play: false, reason: 'message_request' };
    }
    if (event.isMuted) {
      return { play: false, reason: 'chat_muted' };
    }
    if (event.isDndActive && !(event.isMention && event.allowMentionsInDnd)) {
      return { play: false, reason: 'dnd_active' };
    }

    // Open & visible chat uses soft conversation tone (for both sent and received)
    if (event.isChatOpenAndVisible) {
      if (!merged.conversationTones) {
        return { play: false, reason: 'conversation_tones_off' };
      }
      return {
        play: true,
        tone: 'conversation_soft',
        isConversationTone: true,
        vibrate: false,
        volume: merged.volume,
      };
    }

    // Background / other chat: never play for own messages from another device
    if (event.isOwnMessage) {
      return { play: false, reason: 'own_message' };
    }
    if (!merged.messageSound.enabled) {
      return { play: false, reason: 'message_sound_off' };
    }
    if (event.isGroup && !merged.groupSounds) {
      return { play: false, reason: 'group_sounds_off' };
    }

    return {
      play: true,
      tone: merged.messageSound.tone,
      isConversationTone: false,
      vibrate: merged.vibrate,
      volume: merged.volume,
    };
  }

  return { play: false, reason: 'unknown_type' };
}
