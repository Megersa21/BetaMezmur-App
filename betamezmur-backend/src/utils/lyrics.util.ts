import { createHash } from 'node:crypto';
import { decodeHTML } from 'entities';

/**
 * Convert HTML-formatted hymn lyrics into comparable plain text.
 *
 * Formatting differences must not affect duplicate detection.
 * Meaningful text, punctuation, quotation marks, and letter case
 * are preserved.
 */
export function normalizeLyrics(lyrics: string): string {
  if (typeof lyrics !== 'string') {
    throw new TypeError('Lyrics must be a string.');
  }

  const normalized = decodeHTML(
    lyrics
      // Remove HTML comments.
      .replace(/<!--[\s\S]*?-->/gu, '')

      // Convert line breaks and block boundaries into spaces.
      .replace(/<br\s*\/?>/giu, ' ')
      .replace(
        /<\/?(?:p|div|blockquote|li|ul|ol|h[1-6]|section|article)\b[^>]*>/giu,
        ' ',
      )

      // Remove remaining HTML formatting tags.
      .replace(/<[^>]*>/gu, ''),
  )
    .normalize('NFC')
    .trim()
    .replace(/\s+/gu, ' ');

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
