import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import { env } from '../config/env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Masks credentials in a MongoDB connection URI for safe console display.
 */
export const maskMongoUri = (uri) => {
  try {
    return uri.replace(/:\/\/([^:]+):([^@]+)@/, '://$1:***@');
  } catch {
    return uri;
  }
};

/**
 * Creates a timestamped JSON dump of every collection in the connected MongoDB database.
 */
export const runBackup = async ({ mongoUri = env.mongoUri, baseDir } = {}) => {
  const shouldManageConnection = mongoose.connection.readyState !== 1;
  if (shouldManageConnection) {
    await mongoose.connect(mongoUri);
  }

  try {
    const db = mongoose.connection.db;
    const dbName = db.databaseName;
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupsRoot = baseDir || path.resolve(__dirname, '../../backups');
    const backupDir = path.join(backupsRoot, `backup-${dbName}-${timestamp}`);

    fs.mkdirSync(backupDir, { recursive: true });

    const collections = await db.listCollections().toArray();
    const manifest = {
      database: dbName,
      host: mongoose.connection.host,
      createdAt: new Date().toISOString(),
      collections: {},
    };

    for (const colInfo of collections) {
      const name = colInfo.name;
      if (name.startsWith('system.')) continue;

      const docs = await db.collection(name).find({}).toArray();
      const outPath = path.join(backupDir, `${name}.json`);
      fs.writeFileSync(outPath, JSON.stringify(docs, null, 2), 'utf8');
      manifest.collections[name] = docs.length;
    }

    fs.writeFileSync(
      path.join(backupDir, 'manifest.json'),
      JSON.stringify(manifest, null, 2),
      'utf8'
    );

    return { backupDir, manifest };
  } finally {
    if (shouldManageConnection) {
      await mongoose.disconnect();
    }
  }
};

// Allow standalone execution via `npm run backup`
const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectRun) {
  (async () => {
    console.log(`Starting database backup from ${maskMongoUri(env.mongoUri)}...`);
    const { backupDir, manifest } = await runBackup();
    const totalDocs = Object.values(manifest.collections).reduce((a, b) => a + b, 0);
    console.log(
      `Backup complete: ${Object.keys(manifest.collections).length} collections, ${totalDocs} documents saved to:`
    );
    console.log(`  ${backupDir}`);
    process.exit(0);
  })().catch((err) => {
    console.error('Backup failed:', err.message);
    process.exit(1);
  });
}
