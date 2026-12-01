import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const GIF_CATEGORY_GROUPS = [
  { id: 'feelings', labelKey: 'gifs.groups.feelings' },
  { id: 'greetings', labelKey: 'gifs.groups.greetings' },
  { id: 'actions', labelKey: 'gifs.groups.actions' },
  { id: 'fun', labelKey: 'gifs.groups.fun' },
];

/**
 * Curated GIF categories ordered so the most-used chips appear first.
 * Each category uses search queries so any GIF provider works cleanly.
 */
export const GIF_CATEGORIES = [
  // Most-used chips first
  { id: 'happy', group: 'feelings', labelKey: 'gifs.categories.happy', icon: '😊', queries: { en: ['happy', 'joy'], hi: ['happy', 'khush'] } },
  { id: 'laughing', group: 'feelings', labelKey: 'gifs.categories.laughing', icon: '😂', queries: { en: ['laughing', 'lol'], hi: ['laughing', 'hasi'] } },
  { id: 'love', group: 'feelings', labelKey: 'gifs.categories.love', icon: '❤️', queries: { en: ['love heart', 'love'], hi: ['love', 'pyar'] } },
  { id: 'good_morning', group: 'greetings', labelKey: 'gifs.categories.good_morning', icon: '☀️', queries: { en: ['good morning'], hi: ['good morning', 'suprabhat'] } },
  { id: 'good_night', group: 'greetings', labelKey: 'gifs.categories.good_night', icon: '🌙', queries: { en: ['good night'], hi: ['good night', 'shubh ratri'] } },
  { id: 'thank_you', group: 'greetings', labelKey: 'gifs.categories.thank_you', icon: '🙏', queries: { en: ['thank you', 'thanks'], hi: ['thank you', 'dhanyawad'] } },
  { id: 'hello', group: 'greetings', labelKey: 'gifs.categories.hello', icon: '👋', queries: { en: ['hello', 'hi wave'], hi: ['hello', 'namaste'] } },
  { id: 'thumbs_up', group: 'actions', labelKey: 'gifs.categories.thumbs_up', icon: '👍', queries: { en: ['thumbs up'], hi: ['thumbs up', 'badiya'] } },
  { id: 'congratulations', group: 'greetings', labelKey: 'gifs.categories.congratulations', icon: '🎉', queries: { en: ['congratulations', 'celebrate'], hi: ['congratulations', 'badhai'] } },
  { id: 'hug', group: 'actions', labelKey: 'gifs.categories.hug', icon: '🤗', queries: { en: ['hug'], hi: ['hug', 'gale lagna'] } },
  { id: 'dance', group: 'actions', labelKey: 'gifs.categories.dance', icon: '💃', queries: { en: ['happy dance', 'dance'], hi: ['dance', 'nach'] } },
  { id: 'clap', group: 'actions', labelKey: 'gifs.categories.clap', icon: '👏', queries: { en: ['applause', 'clap'], hi: ['applause', 'tali'] } },

  // Remaining Feelings
  { id: 'sad', group: 'feelings', labelKey: 'gifs.categories.sad', icon: '😢', queries: { en: ['sad', 'crying'], hi: ['sad', 'udas'] } },
  { id: 'angry', group: 'feelings', labelKey: 'gifs.categories.angry', icon: '😠', queries: { en: ['angry', 'mad'], hi: ['angry', 'gussa'] } },
  { id: 'shocked', group: 'feelings', labelKey: 'gifs.categories.shocked', icon: '😲', queries: { en: ['shocked', 'surprised'], hi: ['shocked', 'hairan'] } },
  { id: 'confused', group: 'feelings', labelKey: 'gifs.categories.confused', icon: '😕', queries: { en: ['confused'], hi: ['confused'] } },
  { id: 'sleepy', group: 'feelings', labelKey: 'gifs.categories.sleepy', icon: '😴', queries: { en: ['sleepy', 'tired'], hi: ['sleepy', 'neend'] } },
  { id: 'excited', group: 'feelings', labelKey: 'gifs.categories.excited', icon: '🤩', queries: { en: ['excited'], hi: ['excited'] } },
  { id: 'proud', group: 'feelings', labelKey: 'gifs.categories.proud', icon: '🥹', queries: { en: ['proud'], hi: ['proud'] } },
  { id: 'nervous', group: 'feelings', labelKey: 'gifs.categories.nervous', icon: '😬', queries: { en: ['nervous'], hi: ['nervous'] } },
  { id: 'bored', group: 'feelings', labelKey: 'gifs.categories.bored', icon: '🥱', queries: { en: ['bored'], hi: ['bored'] } },

  // Remaining Greetings and phrases
  { id: 'sorry', group: 'greetings', labelKey: 'gifs.categories.sorry', icon: '😔', queries: { en: ['sorry'], hi: ['sorry', 'maafi'] } },
  { id: 'good_luck', group: 'greetings', labelKey: 'gifs.categories.good_luck', icon: '🍀', queries: { en: ['good luck'], hi: ['good luck', 'all the best'] } },
  { id: 'welcome', group: 'greetings', labelKey: 'gifs.categories.welcome', icon: '🙌', queries: { en: ['you are welcome', 'welcome'], hi: ['welcome', 'swagat'] } },
  { id: 'bye', group: 'greetings', labelKey: 'gifs.categories.bye', icon: '👋', queries: { en: ['goodbye', 'bye'], hi: ['bye', 'alvida'] } },
  { id: 'please', group: 'greetings', labelKey: 'gifs.categories.please', icon: '🥺', queries: { en: ['please'], hi: ['please'] } },
  { id: 'yes', group: 'greetings', labelKey: 'gifs.categories.yes', icon: '✅', queries: { en: ['yes', 'agree'], hi: ['yes', 'haan'] } },
  { id: 'no', group: 'greetings', labelKey: 'gifs.categories.no', icon: '❌', queries: { en: ['no', 'nope'], hi: ['no', 'nahi'] } },
  { id: 'ok', group: 'greetings', labelKey: 'gifs.categories.ok', icon: '👌', queries: { en: ['ok', 'okay'], hi: ['ok', 'theek hai'] } },
  { id: 'wow', group: 'greetings', labelKey: 'gifs.categories.wow', icon: '😮', queries: { en: ['wow', 'amazing'], hi: ['wow', 'wah'] } },

  // Remaining Actions
  { id: 'facepalm', group: 'actions', labelKey: 'gifs.categories.facepalm', icon: '🤦', queries: { en: ['facepalm'], hi: ['facepalm'] } },
  { id: 'eye_roll', group: 'actions', labelKey: 'gifs.categories.eye_roll', icon: '🙄', queries: { en: ['eye roll'], hi: ['eye roll'] } },
  { id: 'wave', group: 'actions', labelKey: 'gifs.categories.wave', icon: '👋', queries: { en: ['waving'], hi: ['wave'] } },
  { id: 'high_five', group: 'actions', labelKey: 'gifs.categories.high_five', icon: '🙌', queries: { en: ['high five'], hi: ['high five'] } },
  { id: 'shrug', group: 'actions', labelKey: 'gifs.categories.shrug', icon: '🤷', queries: { en: ['shrug'], hi: ['shrug'] } },

  // Fun and topics
  { id: 'birthday', group: 'fun', labelKey: 'gifs.categories.birthday', icon: '🎂', queries: { en: ['happy birthday', 'birthday'], hi: ['happy birthday', 'janamdin'] } },
  { id: 'food', group: 'fun', labelKey: 'gifs.categories.food', icon: '🍕', queries: { en: ['yummy food', 'food'], hi: ['food', 'khana'] } },
  { id: 'cricket', group: 'fun', labelKey: 'gifs.categories.cricket', icon: '🏏', queries: { en: ['cricket'], hi: ['cricket'] } },
  { id: 'bollywood', group: 'fun', labelKey: 'gifs.categories.bollywood', icon: '🎬', queries: { en: ['bollywood'], hi: ['bollywood'] } },
  { id: 'festivals', group: 'fun', labelKey: 'gifs.categories.festivals', icon: '🪔', queries: { en: ['diwali holi eid christmas new year', 'festival celebration'], hi: ['diwali holi eid', 'festival'] } },
  { id: 'exams_study', group: 'fun', labelKey: 'gifs.categories.exams_study', icon: '📚', queries: { en: ['studying', 'exam'], hi: ['study', 'exam'] } },
  { id: 'work_office', group: 'fun', labelKey: 'gifs.categories.work_office', icon: '💼', queries: { en: ['office work', 'working'], hi: ['office', 'work'] } },
  { id: 'gym', group: 'fun', labelKey: 'gifs.categories.gym', icon: '💪', queries: { en: ['workout gym', 'gym'], hi: ['gym', 'workout'] } },
  { id: 'animals', group: 'fun', labelKey: 'gifs.categories.animals', icon: '🐾', queries: { en: ['cute animals'], hi: ['animals'] } },
  { id: 'cats', group: 'fun', labelKey: 'gifs.categories.cats', icon: '🐱', queries: { en: ['funny cat', 'cats'], hi: ['cat', 'billi'] } },
  { id: 'dogs', group: 'fun', labelKey: 'gifs.categories.dogs', icon: '🐶', queries: { en: ['funny dog', 'dogs'], hi: ['dog', 'kutta'] } },
  { id: 'weekend', group: 'fun', labelKey: 'gifs.categories.weekend', icon: '🌴', queries: { en: ['happy weekend', 'weekend'], hi: ['weekend'] } },
  { id: 'memes', group: 'fun', labelKey: 'gifs.categories.memes', icon: '😎', queries: { en: ['funny meme', 'memes'], hi: ['meme', 'funny'] } },
];

export const BLOCKED_GIF_TERMS = [
  'nsfw',
  'porn',
  'xxx',
  'nude',
  'naked',
  'sex',
  'gore',
  'violence',
  'suicide',
  'self harm',
  'drugs',
];

export function isBlockedGifQuery(query) {
  const normalized = (query || '').toLowerCase().trim();
  if (!normalized) return false;
  return BLOCKED_GIF_TERMS.some((term) => {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`\\b${escaped}\\b`, 'i').test(normalized);
  });
}

export function getCategoryById(id) {
  return GIF_CATEGORIES.find((cat) => cat.id === id) || null;
}

export function getCategoryQuery(category, lang = 'en') {
  if (!category) return '';
  const langList = category.queries?.[lang];
  if (Array.isArray(langList) && langList.length > 0) return langList[0];
  const enList = category.queries?.en;
  if (Array.isArray(enList) && enList.length > 0) return enList[0];
  return category.id;
}

function resolveKey(obj, dotKey) {
  return dotKey.split('.').reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj);
}

/**
 * Validates category configuration at startup:
 * - Unique category IDs
 * - Every labelKey exists in both English and Hindi locale files
 * - Every category has at least one non-empty query
 */
export function validateGifCategories({ enLocales, hiLocales } = {}) {
  const en =
    enLocales ||
    JSON.parse(
      fs.readFileSync(path.resolve(__dirname, '../../../client/src/locales/en.json'), 'utf8')
    );
  const hi =
    hiLocales ||
    JSON.parse(
      fs.readFileSync(path.resolve(__dirname, '../../../client/src/locales/hi.json'), 'utf8')
    );

  const seenIds = new Set();
  const validGroups = new Set(GIF_CATEGORY_GROUPS.map((g) => g.id));

  for (const group of GIF_CATEGORY_GROUPS) {
    if (!resolveKey(en, group.labelKey)) {
      throw new Error(`Missing English locale key for GIF group: ${group.labelKey}`);
    }
    if (!resolveKey(hi, group.labelKey)) {
      throw new Error(`Missing Hindi locale key for GIF group: ${group.labelKey}`);
    }
  }

  for (const cat of GIF_CATEGORIES) {
    if (!cat.id || seenIds.has(cat.id)) {
      throw new Error(`Duplicate or empty GIF category id: "${cat.id}"`);
    }
    seenIds.add(cat.id);

    if (!validGroups.has(cat.group)) {
      throw new Error(`Invalid group "${cat.group}" for GIF category "${cat.id}"`);
    }

    if (!resolveKey(en, cat.labelKey)) {
      throw new Error(`Missing English locale key "${cat.labelKey}" for GIF category "${cat.id}"`);
    }
    if (!resolveKey(hi, cat.labelKey)) {
      throw new Error(`Missing Hindi locale key "${cat.labelKey}" for GIF category "${cat.id}"`);
    }

    const queries = cat.queries?.en || [];
    if (!Array.isArray(queries) || queries.length === 0 || !queries[0]?.trim()) {
      throw new Error(`GIF category "${cat.id}" must have at least one query`);
    }
  }

  return true;
}
