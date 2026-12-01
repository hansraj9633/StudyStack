import test from 'node:test';
import assert from 'node:assert/strict';
import { stripHtmlToText } from './richText';

test('stripHtmlToText inserts spaces between adjacent HTML blocks', () => {
  const html = '<h2>Characteristic Strength vs Design Strength</h2><p>In Limit State Design...</p><ul><li>Item 1</li><li>Item 2</li></ul>';
  assert.equal(
    stripHtmlToText(html),
    'Characteristic Strength vs Design Strength In Limit State Design... Item 1 Item 2'
  );
});

test('stripHtmlToText normalizes line breaks and extra whitespace', () => {
  const html = '<p>Line one<br />Line two</p><p>  Line   three </p>';
  assert.equal(stripHtmlToText(html), 'Line one Line two Line three');
});
