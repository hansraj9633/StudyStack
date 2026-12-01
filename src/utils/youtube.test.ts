import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractYouTubeVideoId,
  isValidYouTubeUrl,
  formatTimestamp,
  parseTimestampToSeconds,
} from './youtube';

test('extractYouTubeVideoId parses standard watch, short, embed, and live URLs', () => {
  assert.equal(
    extractYouTubeVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ'),
    'dQw4w9WgXcQ'
  );
  assert.equal(
    extractYouTubeVideoId('https://youtu.be/rfscVS0vtbw?t=120'),
    'rfscVS0vtbw'
  );
  assert.equal(
    extractYouTubeVideoId('https://www.youtube.com/embed/aircAruvnKk'),
    'aircAruvnKk'
  );
  assert.equal(
    extractYouTubeVideoId('https://www.youtube.com/shorts/aqz-KE-bpKQ'),
    'aqz-KE-bpKQ'
  );
  assert.equal(extractYouTubeVideoId('rfscVS0vtbw'), 'rfscVS0vtbw');
});

test('isValidYouTubeUrl rejects invalid or non-YouTube URLs', () => {
  assert.equal(isValidYouTubeUrl('https://vimeo.com/123456'), false);
  assert.equal(isValidYouTubeUrl('not a url'), false);
  assert.equal(isValidYouTubeUrl('https://www.youtube.com/watch?v=short'), false);
});

test('formatTimestamp formats mm:ss and hh:mm:ss cleanly', () => {
  assert.equal(formatTimestamp(0), '00:00');
  assert.equal(formatTimestamp(272), '04:32');
  assert.equal(formatTimestamp(3665), '01:01:05');
});

test('parseTimestampToSeconds parses mm:ss, hh:mm:ss, and seconds', () => {
  assert.equal(parseTimestampToSeconds('04:32'), 272);
  assert.equal(parseTimestampToSeconds('1:02:03'), 3723);
  assert.equal(parseTimestampToSeconds('95'), 95);
  assert.equal(parseTimestampToSeconds('04:75'), null);
  assert.equal(parseTimestampToSeconds('abc'), null);
});
