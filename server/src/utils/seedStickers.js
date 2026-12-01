import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { ensureOfficialPacks } from '../controllers/sticker.controller.js';

const __filename = fileURLToPath(import.meta.url);

export const seedOfficialStickers = async ({ mongoUri = env.mongoUri } = {}) => {
  const shouldManageConnection = mongoose.connection.readyState !== 1;
  if (shouldManageConnection) {
    await mongoose.connect(mongoUri);
  }

  try {
    await ensureOfficialPacks();
    console.log('Official sticker packs ensured.');
  } finally {
    if (shouldManageConnection) {
      await mongoose.disconnect();
    }
  }
};

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectRun) {
  seedOfficialStickers()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Failed to seed official sticker packs:', err.message);
      process.exit(1);
    });
}
