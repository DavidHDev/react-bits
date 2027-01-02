/* eslint-env node */
import assert from 'node:assert/strict';
import test from 'node:test';
import { injectPropsIntoCode } from './codeGeneration.js';

const usage = `<TechText
  text="React Bits"
/>`;

test('preserves literal quotes, entities and line breaks in generated JSX', () => {
  for (const text of ['Say "hello"', 'Use &amp; here', 'First\nSecond']) {
    const result = injectPropsIntoCode(usage, { text }, {}, 'TechText');
    assert.equal(result, `<TechText\n  text={${JSON.stringify(text)}}\n/>`);
  }
});

test('keeps ordinary strings as quoted JSX attributes', () => {
  const result = injectPropsIntoCode(usage, { text: 'Hello!' }, {}, 'TechText');
  assert.equal(result, '<TechText\n  text="Hello!"\n/>');
});
