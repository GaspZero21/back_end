'use strict';

const crypto = require('crypto');
const path = require('path');
const { hashes } = require(path.join(__dirname, '../data/blocklist.json'));

// Load hashes into a Set for O(1) lookup
const BLOCKED_HASHES = new Set(hashes);

// Max n-gram size (number of words per phrase to check)
const MAX_NGRAM = 5;

function normalize(text) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function hash(text) {
  return crypto.createHash('sha256').update(text).digest('hex');
}

/**
 * Generate all n-grams (1 to MAX_NGRAM words) from a word array.
 */
function ngrams(words) {
  const result = [];
  for (let size = 1; size <= MAX_NGRAM; size++) {
    for (let i = 0; i <= words.length - size; i++) {
      result.push(words.slice(i, i + size).join(' '));
    }
  }
  return result;
}

/**
 * Check if content contains any blocked term.
 * @param {string} content
 * @returns {{ flagged: boolean }}
 */
function check(content) {
  const normalized = normalize(content);
  const words = normalized.split(' ');

  for (const gram of ngrams(words)) {
    if (BLOCKED_HASHES.has(hash(gram))) {
      return { flagged: true };
    }
  }

  return { flagged: false };
}

module.exports = { check };
