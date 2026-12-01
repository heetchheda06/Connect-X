import path from 'path';
import readline from 'readline';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import User from '../models/user.model.js';
import { env } from '../config/env.js';
import { validatePassword } from './passwordPolicy.js';

const __filename = fileURLToPath(import.meta.url);

const RESERVED_USERNAMES = new Set([
  'admin',
  'administrator',
  'support',
  'connectx',
  'help',
  'moderator',
  'mod',
  'system',
  'official',
  'root',
  'security',
  'staff',
]);

const ask = (rl, question) =>
  new Promise((resolve) => {
    rl.question(question, (answer) => resolve(answer.trim()));
  });

const askHidden = (rl, question) =>
  new Promise((resolve) => {
    const stdin = process.stdin;
    if (!stdin.isTTY) {
      rl.question(question, (answer) => resolve(answer));
      return;
    }

    process.stdout.write(question);
    const onData = (char) => {
      const str = char.toString('utf8');
      if (str === '\n' || str === '\r' || str === '\u0004') {
        stdin.setRawMode(false);
        stdin.pause();
        stdin.removeListener('data', onData);
        process.stdout.write('\n');
        resolve(password);
      } else if (str === '\u0003') {
        process.stdout.write('\n');
        process.exit(1);
      } else if (str === '\u007f' || str === '\b') {
        if (password.length > 0) {
          password = password.slice(0, -1);
          process.stdout.write('\b \b');
        }
      } else {
        password += str;
        process.stdout.write('*');
      }
    };

    let password = '';
    stdin.resume();
    stdin.setRawMode(true);
    stdin.on('data', onData);
  });

/**
 * Interactively prompts for and creates one admin account.
 */
export const createAdminInteractive = async ({ rl: externalRl } = {}) => {
  const rl =
    externalRl ||
    readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });

  try {
    const emailRaw = await ask(rl, 'Admin email: ');
    const email = emailRaw.toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      throw new Error('Invalid email address.');
    }

    const nameInput = await ask(rl, 'Admin display name (default: ConnectX Admin): ');
    const name = nameInput || 'ConnectX Admin';

    const usernameRaw = await ask(
      rl,
      'Admin username (5-32 chars, letters/numbers/underscores, starts with letter): '
    );
    const username = usernameRaw.toLowerCase();
    if (!/^[a-z][a-z0-9_]{4,31}$/.test(username)) {
      throw new Error(
        'Username must be 5-32 characters, start with a letter, and use only letters, numbers, and underscores.'
      );
    }
    if (RESERVED_USERNAMES.has(username)) {
      throw new Error(`Username "${username}" is reserved. Please pick a unique personal handle (e.g. "heet_admin").`);
    }

    const password = await askHidden(rl, 'Admin password (min 8 chars): ');
    const pwdCheck = validatePassword(password, { username, email });
    if (!pwdCheck.valid) {
      throw new Error(pwdCheck.message);
    }

    const existing = await User.findOne({ $or: [{ email }, { username }] });
    if (existing) {
      throw new Error('A user with this email or username already exists.');
    }

    const adminUser = await User.create({
      name,
      username,
      email,
      password,
      role: 'admin',
      emailVerified: true,
      authProviders: [{ provider: 'local', providerId: email, linkedAt: new Date() }],
      avatarSource: 'generated',
      tokenVersion: 0,
    });

    console.log(`Admin account created: ${adminUser.email} (@${adminUser.username})`);
    return adminUser;
  } finally {
    if (!externalRl) {
      rl.close();
    }
  }
};

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectRun) {
  (async () => {
    await mongoose.connect(env.mongoUri);
    try {
      await createAdminInteractive();
    } finally {
      await mongoose.disconnect();
    }
    process.exit(0);
  })().catch((err) => {
    console.error('Failed to create admin account:', err.message);
    process.exit(1);
  });
}
