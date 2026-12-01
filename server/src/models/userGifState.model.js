import mongoose from 'mongoose';

const gifSnapshotSchema = new mongoose.Schema(
  {
    providerId: { type: String, required: true, trim: true },
    title: { type: String, default: 'GIF', trim: true },
    previewUrl: { type: String, required: true },
    sendUrl: { type: String, required: true },
    stillUrl: { type: String, default: '' },
    width: { type: Number, default: 300 },
    height: { type: Number, default: 200 },
    provider: { type: String, default: 'giphy' },
    addedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const userGifStateSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    favorites: {
      type: [gifSnapshotSchema],
      default: [],
    },
    recents: {
      type: [gifSnapshotSchema],
      default: [],
    },
  },
  { timestamps: true }
);

const UserGifState = mongoose.model('UserGifState', userGifStateSchema);

export default UserGifState;
