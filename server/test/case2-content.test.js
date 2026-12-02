'use strict';

const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');

const html = fs.readFileSync(path.join(__dirname, '..', '..', 'www', 'index.html'), 'utf8');
const script = fs.readFileSync(path.join(__dirname, '..', '..', 'www', 'case2.js'), 'utf8');

test('premium case is presented as Case 2 with fixed price and separate investigation screen', () => {
  assert.match(html, /THE SILENT GENOME: THE FORGERY OF TRUTH/);
  assert.match(html, /Rp10\.000/);
  assert.match(html, /id="screen-case2-investigation"/);
  assert.match(script, /lumocase_case2_progress_v1/);
  assert.match(script, /lumocase_case2_installation_v1/);
});

test('all six stages include saved notes and a final CER evaluation path', () => {
  assert.match(script, /THE MISSING RECORD/);
  assert.match(script, /THE BLOOD GROUP CLUE/);
  assert.match(script, /THE MENDELIAN PATTERN/);
  assert.match(script, /THE HIDDEN TRAIT/);
  assert.match(script, /THE ALTERED EXPERIMENT/);
  assert.match(script, /THE FINAL VERDICT/);
  assert.match(script, /Apa informasi yang telah didapatkan\?/);
  assert.match(script, /evaluateVerdict/);
  assert.match(html, /case2-evidence-board/);
});
