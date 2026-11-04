import { createHash } from 'node:crypto';

/**
 * Normalize hymn lyrics before duplicate detection.
 *
 * Rules:
 * 1. Apply Unicode NFC normalization.
 * 2. Trim leading and trailing whitespace.
 * 3. Collapse consecutive whitespace into one space.
 * 4. Preserve punctuation and letter case.
 */
export function normalizeLyrics(lyrics: string): string {
  if (typeof lyrics !== 'string') {
    throw new TypeError('Lyrics must be a string.');
  }

  const normalized = lyrics.normalize('NFC').trim().replace(/\s+/gu, ' ');

  if (!normalized) {
    throw new Error('Lyrics cannot be empty.');
  }

  return normalized;
}

/**
 * Generate a SHA-256 fingerprint from normalized hymn lyrics.
 */
export function generateLyricsHash(lyrics: string): string {
  const normalizedLyrics = normalizeLyrics(lyrics);

  return createHash('sha256').update(normalizedLyrics, 'utf8').digest('hex');
}
