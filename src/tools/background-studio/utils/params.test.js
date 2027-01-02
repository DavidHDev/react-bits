/* eslint-env node */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getBackgroundById } from '../backgrounds/index.js';
import { readDocument, restoreDocument, writeDocument } from './params.js';

const prism = { id: 'prism', preset: 'ember', changes: { colors: [] } };

test('shared links distinguish a cleared palette from an unchanged preset', () => {
  const params = writeDocument(prism, getBackgroundById(prism.id));
  assert.deepEqual(readDocument(params, prism.id, getBackgroundById), prism);

  params.delete('colors');
  assert.deepEqual(readDocument(params, prism.id, getBackgroundById).changes, {});
});

test('session restore keeps an explicitly cleared palette', () => {
  assert.deepEqual(restoreDocument(prism, getBackgroundById), prism);
});

test('empty palettes are still ignored when the background requires colors', () => {
  const doc = { id: 'letter-glitch', changes: { glitchColors: [] } };
  const params = writeDocument(doc, getBackgroundById(doc.id));
  assert.deepEqual(readDocument(params, doc.id, getBackgroundById).changes, {});
  assert.deepEqual(restoreDocument(doc, getBackgroundById).changes, {});
});
