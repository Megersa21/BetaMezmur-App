import { normalizeLyrics, generateLyricsHash } from './lyrics.util.js';

const lyrics1 = `Amazing Grace
How sweet the sound`;

const lyrics2 = `  Amazing   Grace

How sweet the sound  `;

// Test 1: Normalization
console.log('Test 1 - Normalization:');
console.log(normalizeLyrics(lyrics1));

// Test 2: Same lyrics with different formatting
console.log('\nTest 2 - Formatting comparison:');
console.log(
  generateLyricsHash(lyrics1) === generateLyricsHash(lyrics2)
    ? 'PASS: Same lyrics produce the same hash.'
    : 'FAIL: Hashes are different.',
);

// Test 3: Different lyrics
console.log('\nTest 3 - Different lyrics:');
console.log(
  generateLyricsHash(lyrics1) !==
    generateLyricsHash('Amazing Grace, How sweet the sound')
    ? 'PASS: Different lyrics produce different hashes.'
    : 'FAIL: Hashes are identical.',
);

// Test 4: Hash length
console.log('\nTest 4 - Hash length:');
console.log(
  generateLyricsHash(lyrics1).length === 64
    ? 'PASS: SHA-256 hash contains 64 characters.'
    : 'FAIL: Invalid hash length.',
);

// Test 5: Empty lyrics
console.log('\nTest 5 - Empty lyrics:');
try {
  generateLyricsHash('   ');
  console.log('FAIL: Empty lyrics were accepted.');
} catch {
  console.log('PASS: Empty lyrics were rejected.');
} // Test 6: Punctuation must be preserved
console.log('\nTest 6 - Punctuation:');
console.log(
  generateLyricsHash('Amazing Grace!') !== generateLyricsHash('Amazing Grace.')
    ? 'PASS: Punctuation differences are preserved.'
    : 'FAIL: Punctuation differences were ignored.',
);

// Test 7: Capitalization must be preserved
console.log('\nTest 7 - Capitalization:');
console.log(
  generateLyricsHash('Amazing Grace') !== generateLyricsHash('amazing grace')
    ? 'PASS: Capitalization differences are preserved.'
    : 'FAIL: Capitalization differences were ignored.',
);
