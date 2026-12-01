import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const authProviderSchema = new mongoose.Schema(
  {
    provider: {
      type: String,
      enum: ['local', 'google'],
      required: true,
    },
    providerId: {
      type: String,
      default: '',
    },
    linkedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters long'],
      maxlength: [50, 'Name cannot exceed 50 characters'],
    },
    username: {
      type: String,
      required: [true, 'Username is required'],
      unique: true,
      lowercase: true,
      trim: true,
      minlength: [3, 'Username must be at least 3 characters long'],
      maxlength: [30, 'Username cannot exceed 30 characters'],
      match: [/^[a-z0-9_.]+$/, 'Username can only contain lowercase letters, numbers, underscores, and dots'],
      index: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
      index: true,
    },
    // Optional in schema; required only for local password registration
    password: {
      type: String,
      minlength: [6, 'Password must be at least 6 characters long'],
      select: false,
      default: null,
    },
    authProviders: {
      type: [authProviderSchema],
      default: () => [{ provider: 'local' }],
    },
    googleUid: {
      type: String,
      unique: true,
      sparse: true,
      index: true,
    },
    emailVerified: {
      type: Boolean,
      default: false,
    },
    tokenVersion: {
      type: Number,
      default: 0,
    },
    failedLogin: {
      count: {
        type: Number,
        default: 0,
      },
      lockUntil: {
        type: Date,
        default: null,
      },
    },
    avatarSource: {
      type: String,
      enum: ['upload', 'google', 'generated'],
      default: 'generated',
    },
    avatar: {
      type: String,
      default: '',
    },
    bio: {
      type: String,
      default: '',
      maxlength: [250, 'Bio cannot exceed 250 characters'],
    },
    status: {
      type: String,
      default: 'Hey there! I am using ConnectX.',
      maxlength: [100, 'Status cannot exceed 100 characters'],
    },
    isOnline: {
      type: Boolean,
      default: false,
    },
    lastSeen: {
      type: Date,
      default: Date.now,
    },
    aiSettings: {
      enabled: {
        type: Boolean,
        default: false,
      },
      preferredLanguage: {
        type: String,
        default: 'en',
      },
      timezone: {
        type: String,
        default: 'Asia/Kolkata',
      },
      smartReplies: {
        type: Boolean,
        default: true,
      },
      summaries: {
        type: Boolean,
        default: true,
      },
      taskExtraction: {
        type: Boolean,
        default: true,
      },
      deadlineDetection: {
        type: Boolean,
        default: true,
      },
      decisionExtraction: {
        type: Boolean,
        default: true,
      },
      askChat: {
        type: Boolean,
        default: true,
      },
      assistant: {
        type: Boolean,
        default: true,
      },
      documentAnalysis: {
        type: Boolean,
        default: true,
      },
      meetingMode: {
        type: Boolean,
        default: true,
      },
      semanticSearch: {
        type: Boolean,
        default: true,
      },
      studyMode: {
        type: Boolean,
        default: true,
      },
      analytics: {
        type: Boolean,
        default: true,
      },
      // Privacy controls (Section 6)
      excludeMyMessages: {
        type: Boolean,
        default: false,
      },
      redactionEnabled: {
        type: Boolean,
        default: true,
      },
      retentionDays: {
        type: Number,
        default: 90,
      },
      autoTranslateConversations: [
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Conversation',
        },
      ],
    },
    // Granular Privacy Settings
    privacy: {
      lastSeen: {
        type: String,
        enum: ['everyone', 'contacts', 'nobody'],
        default: 'everyone',
      },
      online: {
        type: String,
        enum: ['everyone', 'sameAsLastSeen'],
        default: 'everyone',
      },
      profilePhoto: {
        type: String,
        enum: ['everyone', 'contacts', 'nobody'],
        default: 'everyone',
      },
      about: {
        type: String,
        enum: ['everyone', 'contacts', 'nobody'],
        default: 'everyone',
      },
      readReceipts: {
        type: Boolean,
        default: true,
      },
      addToGroups: {
        type: String,
        enum: ['everyone', 'contacts'],
        default: 'everyone',
      },
      linkPreviews: {
        type: Boolean,
        default: true,
      },
    },
    // Granular Notification Settings
    notifications: {
      sound: {
        type: Boolean,
        default: true,
      },
      messagePreview: {
        type: Boolean,
        default: true,
      },
      desktop: {
        type: Boolean,
        default: true,
      },
      sounds: {
        callRingtone: {
          enabled: { type: Boolean, default: true },
          tone: { type: String, enum: ['ocean', 'wave', 'horizon', 'marina', 'serenade'], default: 'ocean' },
        },
        messageSound: {
          enabled: { type: Boolean, default: true },
          tone: { type: String, enum: ['bubble', 'chime', 'pulse', 'ripple'], default: 'bubble' },
        },
        groupSounds: { type: Boolean, default: true },
        conversationTones: { type: Boolean, default: true },
        volume: { type: Number, min: 0, max: 100, default: 80 },
        vibrate: { type: Boolean, default: true },
      },
    },
    // User chat preferences & wallpapers
    defaultWallpaper: {
      type: String,
      default: '',
    },
    enterIsSend: {
      type: Boolean,
      default: true,
    },
    keepChatsArchived: {
      type: Boolean,
      default: true,
    },
    gifFamilyFriendly: {
      type: Boolean,
      default: true,
    },
    gifAutoPlay: {
      type: Boolean,
      default: true,
    },
    // Admin, Safety & Moderation
    role: {
      type: String,
      enum: ['user', 'moderator', 'admin'],
      default: 'user',
      index: true,
    },
    isBanned: {
      type: Boolean,
      default: false,
      index: true,
    },
    bannedReason: {
      type: String,
      default: '',
    },
    bannedAt: {
      type: Date,
      default: null,
    },
    // Terms, Consent & Age
    termsAccepted: {
      type: Boolean,
      default: true,
    },
    termsVersion: {
      type: String,
      default: '1.0',
    },
    ageConfirmed: {
      type: Boolean,
      default: true,
    },
    // Optional Two-Step Verification (TOTP)
    twoFactor: {
      enabled: {
        type: Boolean,
        default: false,
      },
      secret: {
        type: String,
        default: null,
        select: false,
      },
      tempSecret: {
        type: String,
        default: null,
        select: false,
      },
      backupCodes: {
        type: [
          {
            codeHash: String,
            used: { type: Boolean, default: false },
          },
        ],
        default: [],
        select: false,
      },
    },
    // Account Deletion (14-day grace period)
    scheduledDeletionAt: {
      type: Date,
      default: null,
      index: true,
    },
    deletionReason: {
      type: String,
      default: '',
    },
    // Custom Status & Presence
    presence: {
      status: {
        type: String,
        enum: ['online', 'away', 'busy', 'dnd', 'offline'],
        default: 'online',
      },
      customText: {
        type: String,
        default: '',
        maxlength: 80,
      },
      customEmoji: {
        type: String,
        default: '',
      },
    },
  },
  {
    timestamps: true,
  }
);

// Hash password before saving (only if password is set and modified)
userSchema.pre('save', async function (next) {
  if (!this.isModified('password') || !this.password) return next();
  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (err) {
    next(err);
  }
});

// Compare password method (returns false if account has no password, e.g. Google-only)
userSchema.methods.comparePassword = async function (candidatePassword) {
  if (!this.password) return false;
  return bcrypt.compare(candidatePassword, this.password);
};

// Safe JSON serialization (strip password & sensitive 2FA fields)
userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  if (obj.twoFactor) {
    delete obj.twoFactor.secret;
    delete obj.twoFactor.tempSecret;
    delete obj.twoFactor.backupCodes;
  }
  return obj;
};

export const User = mongoose.model('User', userSchema);
export default User;
