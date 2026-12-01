import User from '../models/user.model.js';

/**
 * Get current user's privacy settings
 * GET /api/settings/privacy
 */
export const getPrivacySettings = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('privacy').lean();
    return res.status(200).json({
      success: true,
      data: {
        privacy: user.privacy || {
          lastSeen: 'everyone',
          online: 'everyone',
          profilePhoto: 'everyone',
          about: 'everyone',
          readReceipts: true,
          addToGroups: 'everyone',
          linkPreviews: true,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update current user's privacy settings
 * PUT /api/settings/privacy
 */
export const updatePrivacySettings = async (req, res, next) => {
  try {
    const {
      lastSeen,
      online,
      profilePhoto,
      about,
      readReceipts,
      addToGroups,
      linkPreviews,
    } = req.body;

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (!user.privacy) user.privacy = {};

    if (['everyone', 'contacts', 'nobody'].includes(lastSeen)) {
      user.privacy.lastSeen = lastSeen;
    }
    if (['everyone', 'sameAsLastSeen'].includes(online)) {
      user.privacy.online = online;
    }
    if (['everyone', 'contacts', 'nobody'].includes(profilePhoto)) {
      user.privacy.profilePhoto = profilePhoto;
    }
    if (['everyone', 'contacts', 'nobody'].includes(about)) {
      user.privacy.about = about;
    }
    if (typeof readReceipts === 'boolean') {
      user.privacy.readReceipts = readReceipts;
    }
    if (['everyone', 'contacts'].includes(addToGroups)) {
      user.privacy.addToGroups = addToGroups;
    }
    if (typeof linkPreviews === 'boolean') {
      user.privacy.linkPreviews = linkPreviews;
    }

    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Privacy settings updated successfully',
      data: { privacy: user.privacy },
    });
  } catch (error) {
    next(error);
  }
};

const ALLOWED_RINGTONES = ['ocean', 'wave', 'horizon', 'marina', 'serenade'];
const ALLOWED_MESSAGE_TONES = ['bubble', 'chime', 'pulse', 'ripple'];

const DEFAULT_SOUNDS = {
  callRingtone: { enabled: true, tone: 'ocean' },
  messageSound: { enabled: true, tone: 'bubble' },
  groupSounds: true,
  conversationTones: true,
  volume: 80,
  vibrate: true,
};

function mergeSounds(saved) {
  const s = saved && typeof saved === 'object' ? saved : {};
  return {
    callRingtone: {
      enabled: s.callRingtone?.enabled !== false,
      tone: ALLOWED_RINGTONES.includes(s.callRingtone?.tone) ? s.callRingtone.tone : 'ocean',
    },
    messageSound: {
      enabled: s.messageSound?.enabled !== false,
      tone: ALLOWED_MESSAGE_TONES.includes(s.messageSound?.tone) ? s.messageSound.tone : 'bubble',
    },
    groupSounds: s.groupSounds !== false,
    conversationTones: s.conversationTones !== false,
    volume:
      typeof s.volume === 'number' && Number.isFinite(s.volume)
        ? Math.min(100, Math.max(0, Math.round(s.volume)))
        : 80,
    vibrate: s.vibrate !== false,
  };
}

/**
 * Get current user's notification settings
 * GET /api/settings/notifications
 */
export const getNotificationSettings = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('notifications').lean();
    const raw = user?.notifications || {};
    const notifications = {
      sound: raw.sound !== false,
      messagePreview: raw.messagePreview !== false,
      desktop: raw.desktop !== false,
      sounds: mergeSounds(raw.sounds),
    };
    return res.status(200).json({
      success: true,
      data: { notifications },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update current user's notification settings
 * PUT /api/settings/notifications
 */
export const updateNotificationSettings = async (req, res, next) => {
  try {
    const { sound, messagePreview, desktop, sounds } = req.body;

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (!user.notifications) user.notifications = {};

    if (typeof sound === 'boolean') user.notifications.sound = sound;
    if (typeof messagePreview === 'boolean') user.notifications.messagePreview = messagePreview;
    if (typeof desktop === 'boolean') user.notifications.desktop = desktop;

    if (sounds && typeof sounds === 'object') {
      const current = mergeSounds(user.notifications.sounds);
      if (sounds.callRingtone && typeof sounds.callRingtone === 'object') {
        if (typeof sounds.callRingtone.enabled === 'boolean') {
          current.callRingtone.enabled = sounds.callRingtone.enabled;
        }
        if (ALLOWED_RINGTONES.includes(sounds.callRingtone.tone)) {
          current.callRingtone.tone = sounds.callRingtone.tone;
        }
      }
      if (sounds.messageSound && typeof sounds.messageSound === 'object') {
        if (typeof sounds.messageSound.enabled === 'boolean') {
          current.messageSound.enabled = sounds.messageSound.enabled;
        }
        if (ALLOWED_MESSAGE_TONES.includes(sounds.messageSound.tone)) {
          current.messageSound.tone = sounds.messageSound.tone;
        }
      }
      if (typeof sounds.groupSounds === 'boolean') current.groupSounds = sounds.groupSounds;
      if (typeof sounds.conversationTones === 'boolean') current.conversationTones = sounds.conversationTones;
      if (typeof sounds.volume === 'number' && Number.isFinite(sounds.volume)) {
        current.volume = Math.min(100, Math.max(0, Math.round(sounds.volume)));
      }
      if (typeof sounds.vibrate === 'boolean') current.vibrate = sounds.vibrate;
      user.notifications.sounds = current;
    }

    await user.save();

    const mergedNotifications = {
      sound: user.notifications.sound !== false,
      messagePreview: user.notifications.messagePreview !== false,
      desktop: user.notifications.desktop !== false,
      sounds: mergeSounds(user.notifications.sounds),
    };

    const io = req.app?.get?.('io');
    if (io) {
      io.to(user._id.toString()).emit('settings:updated', { notifications: mergedNotifications });
    }

    return res.status(200).json({
      success: true,
      message: 'Notification settings updated successfully',
      data: { notifications: mergedNotifications },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get and update chat preferences (wallpaper, enterIsSend, keepChatsArchived)
 * GET /api/settings/chat-preferences
 * PUT /api/settings/chat-preferences
 */
export const getChatPreferences = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id)
      .select('defaultWallpaper enterIsSend keepChatsArchived gifFamilyFriendly gifAutoPlay')
      .lean();

    return res.status(200).json({
      success: true,
      data: {
        defaultWallpaper: user.defaultWallpaper || '',
        enterIsSend: user.enterIsSend !== false,
        keepChatsArchived: user.keepChatsArchived !== false,
        gifFamilyFriendly: user.gifFamilyFriendly !== false,
        gifAutoPlay: user.gifAutoPlay !== false,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const updateChatPreferences = async (req, res, next) => {
  try {
    const { defaultWallpaper, enterIsSend, keepChatsArchived, gifFamilyFriendly, gifAutoPlay } = req.body;

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (typeof defaultWallpaper === 'string') user.defaultWallpaper = defaultWallpaper;
    if (typeof enterIsSend === 'boolean') user.enterIsSend = enterIsSend;
    if (typeof keepChatsArchived === 'boolean') user.keepChatsArchived = keepChatsArchived;
    if (typeof gifFamilyFriendly === 'boolean') user.gifFamilyFriendly = gifFamilyFriendly;
    if (typeof gifAutoPlay === 'boolean') user.gifAutoPlay = gifAutoPlay;

    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Chat preferences updated successfully',
      data: {
        defaultWallpaper: user.defaultWallpaper,
        enterIsSend: user.enterIsSend,
        keepChatsArchived: user.keepChatsArchived,
        gifFamilyFriendly: user.gifFamilyFriendly,
        gifAutoPlay: user.gifAutoPlay,
      },
    });
  } catch (error) {
    next(error);
  }
};

