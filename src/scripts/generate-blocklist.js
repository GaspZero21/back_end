'use strict';

/**
 * Regenerates src/data/blocklist.json (hashed) from src/data/blocklist.source.json (plain text).
 *
 * Usage:
 *   node src/scripts/generate-blocklist.js
 */

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const SOURCE = path.join(__dirname, '../data/blocklist.source.json');
const OUTPUT = path.join(__dirname, '../data/blocklist.json');

if (!fs.existsSync(SOURCE)) {
  console.error('blocklist.source.json not found. Ask a team member for the file.');
  process.exit(1);
}

const { terms } = JSON.parse(fs.readFileSync(SOURCE, 'utf8'));

function normalize(text) {
  return text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
}

function hash(text) {
  return crypto.createHash('sha256').update(normalize(text)).digest('hex');
}

const hashes = [...new Set(terms.map(hash))];
fs.writeFileSync(OUTPUT, JSON.stringify({ hashes }, null, 2));
console.log(`Generated ${hashes.length} hashes → src/data/blocklist.json`);
