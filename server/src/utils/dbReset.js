import fs from 'fs';
import path from 'path';
import readline from 'readline';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import { getAuth } from 'firebase-admin/auth';
import { env } from '../config/env.js';
import { initFirebaseAdmin } from '../config/firebaseAdmin.js';
import { runBackup, maskMongoUri } from './backupDb.js';
import { createAdminInteractive } from './makeAdmin.js';
import { ensureOfficialPacks } from '../controllers/sticker.controller.js';

// Import all models so mongoose.modelNames() has every schema for syncIndexes()
import '../models/aiActivity.model.js';
import '../models/aiConsent.model.js';
import '../models/aiSummary.model.js';
import '../models/aiThread.model.js';
import '../models/analyticsDaily.model.js';
import '../models/block.model.js';
import '../models/call.model.js';
import '../models/contact.model.js';
import '../models/conversation.model.js';
import '../models/conversationUserState.model.js';
import '../models/deadline.model.js';
import '../models/decision.model.js';
import '../models/docAnalysis.model.js';
import '../models/emailJob.model.js';
import '../models/emailToken.model.js';
import '../models/meeting.model.js';
import '../models/message.model.js';
import '../models/notification.model.js';
import '../models/pushSubscription.model.js';
import '../models/reminder.model.js';
import '../models/report.model.js';
import '../models/scheduledMessage.model.js';
import '../models/session.model.js';
import '../models/sticker.model.js';
import '../models/study.model.js';
import '../models/supportTicket.model.js';
import '../models/task.model.js';
import '../models/transcript.model.js';
import '../models/translation.model.js';
import '../models/user.model.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ask = (rl, question) =>
  new Promise((resolve) => {
    rl.question(question, (answer) => resolve(answer.trim()));
  });

const clearLocalUploads = () => {
  const uploadsDir = path.resolve(__dirname, '../../uploads');
  if (!fs.existsSync(uploadsDir)) return 0;

  let removed = 0;
  for (const entry of fs.readdirSync(uploadsDir)) {
    if (entry === '.gitkeep') continue;
    const fullPath = path.join(uploadsDir, entry);
    fs.rmSync(fullPath, { recursive: true, force: true });
    removed += 1;
  }
  return removed;
};

const deleteAllFirebaseUsers = async () => {
  const app = initFirebaseAdmin();
  if (!app) {
    throw new Error('Firebase Admin is not configured.');
  }
  const auth = getAuth(app);
  let nextPageToken;
  let totalDeleted = 0;

  do {
    const listResult = await auth.listUsers(1000, nextPageToken);
    if (listResult.users.length > 0) {
      const uids = listResult.users.map((u) => u.uid);
      const res = await auth.deleteUsers(uids);
      totalDeleted += res.successCount;
      if (res.failureCount > 0) {
        console.warn(`Warning: ${res.failureCount} Firebase user(s) failed to delete.`);
      }
    }
    nextPageToken = listResult.pageToken;
  } while (nextPageToken);

  return totalDeleted;
};

const main = async () => {
  const args = process.argv.slice(2);
  const hasForceFlag = args.includes('--i-understand-this-deletes-everything');
  const includeFirebase = args.includes('--include-firebase');

  // 1. Production safety check
  if (env.nodeEnv === 'production') {
    if (process.env.ALLOW_DB_RESET !== 'true' || !hasForceFlag) {
      console.error(
        'REFUSED: NODE_ENV is "production". To reset a production database, you must set ALLOW_DB_RESET=true AND pass --i-understand-this-deletes-everything.'
      );
      process.exit(1);
    }
  }

  console.log('\n=== ConnectX Safe Database Reset ===');
  console.log(`Environment : ${env.nodeEnv}`);
  console.log(`Target URI  : ${maskMongoUri(env.mongoUri)}`);

  await mongoose.connect(env.mongoUri);
  const db = mongoose.connection.db;
  const dbName = db.databaseName;
  const dbHost = mongoose.connection.host;

  console.log(`Database    : ${dbName}`);
  console.log(`Host        : ${dbHost}\n`);

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  try {
    // 2. Typed database name confirmation
    const typedDbName = await ask(
      rl,
      `Type the exact database name ("${dbName}") to confirm wiping all data: `
    );
    if (typedDbName !== dbName) {
      console.log('Database name did not match. Aborting reset. No data was modified.');
      process.exit(0);
    }

    // 3. Strongly recommend and offer a backup first
    const backupAnswer = await ask(
      rl,
      'Strongly recommended: Create a timestamped backup before wiping? (Y/n): '
    );
    if (backupAnswer.toLowerCase() !== 'n' && backupAnswer.toLowerCase() !== 'no') {
      console.log('Creating backup...');
      const { backupDir, manifest } = await runBackup({ mongoUri: env.mongoUri });
      const totalDocs = Object.values(manifest.collections).reduce((a, b) => a + b, 0);
      console.log(`Backup saved (${totalDocs} documents) at:\n  ${backupDir}\n`);
    }

    // 4. Drop all collections
    console.log('Dropping all collections...');
    const collections = await db.listCollections().toArray();
    let droppedCount = 0;
    for (const col of collections) {
      if (col.name.startsWith('system.')) continue;
      await db.dropCollection(col.name);
      droppedCount += 1;
    }
    console.log(`Dropped ${droppedCount} collection(s).`);

    // 5. Recreate all indexes across every Mongoose model
    console.log('Recreating indexes for all models...');
    const modelNames = mongoose.modelNames();
    for (const modelName of modelNames) {
      await mongoose.model(modelName).syncIndexes();
    }
    console.log(`Synchronized indexes for ${modelNames.length} model(s).`);

    // 6. Delete uploaded files
    const removedUploads = clearLocalUploads();
    console.log(`Cleared ${removedUploads} item(s) from local uploads/.`);

    const s3Bucket = process.env.S3_BUCKET || process.env.AWS_S3_BUCKET;
    if (s3Bucket) {
      const confirmS3 = await ask(
        rl,
        `Cloud storage bucket "${s3Bucket}" detected. Type DELETE CLOUD UPLOADS to confirm clearing it (or press Enter to skip): `
      );
      if (confirmS3 === 'DELETE CLOUD UPLOADS') {
        console.log(
          'Note: Please clear the configured S3 prefix using your cloud provider CLI/console as no S3 client is bundled.'
        );
      } else {
        console.log('Skipped cloud storage cleanup.');
      }
    }

    // 7. Recreate official sticker packs
    console.log('Recreating official sticker packs...');
    await ensureOfficialPacks();
    console.log('Official sticker packs recreated.');

    // 8. Optional admin account creation
    const makeAdminAns = await ask(rl, 'Create one admin account now? (y/N): ');
    if (makeAdminAns.toLowerCase() === 'y' || makeAdminAns.toLowerCase() === 'yes') {
      await createAdminInteractive({ rl });
    }

    // 9. Optional Firebase Auth wipe
    if (includeFirebase) {
      console.log(
        '\n[--include-firebase] This will permanently delete ALL users from Firebase Authentication.'
      );
      const confirmFb = await ask(
        rl,
        'Type "DELETE ALL FIREBASE USERS" to proceed (or anything else to skip): '
      );
      if (confirmFb === 'DELETE ALL FIREBASE USERS') {
        const deletedFb = await deleteAllFirebaseUsers();
        console.log(`Deleted ${deletedFb} Firebase Authentication user(s).`);
      } else {
        console.log('Skipped Firebase Authentication user deletion.');
      }
    }

    // 10. Post-reset security reminders
    console.log('\n=== Reset Complete ===');
    console.log('IMPORTANT NEXT STEPS:');
    console.log(
      '1. Rotate JWT_SECRET in server/.env (and your hosting environment) so all previously issued tokens stop working immediately.'
    );
    console.log(
      '2. Client STORAGE_VERSION is bumped so browsers automatically clear old saved sessions and cached chats.'
    );
    console.log(
      '3. Every user must register again with a fresh account and choose a unique @username.\n'
    );
  } finally {
    rl.close();
    await mongoose.disconnect();
  }
};

main().catch((err) => {
  console.error('Database reset failed:', err.message);
  process.exit(1);
});
