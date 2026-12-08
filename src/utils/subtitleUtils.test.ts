import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractVideoId,
  formatTimecode,
  formatSrtTimestamp,
  formatVttTimestamp,
  generateSrt,
  chunkSubtitles,
  isDurationValid,
  parseTimestampToSeconds,
  parseRawTranscript,
  type SubtitleItem,
} from './subtitleUtils.ts';

test('extractVideoId correctly extracts YouTube video IDs', () => {
  assert.equal(extractVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(extractVideoId('https://youtu.be/dQw4w9WgXcQ?t=42'), 'dQw4w9WgXcQ');
  assert.equal(extractVideoId('https://www.youtube.com/embed/dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(extractVideoId('https://www.youtube.com/shorts/dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(extractVideoId('dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(extractVideoId('not-a-valid-url'), null);
  assert.equal(extractVideoId(''), null);
});

test('formatTimecode formats seconds properly', () => {
  assert.equal(formatTimecode(0), '00:00');
  assert.equal(formatTimecode(65), '01:05');
  assert.equal(formatTimecode(3665), '01:01:05');
  assert.equal(formatTimecode(-10), '00:00');
});

test('formatSrtTimestamp formats SRT millisecond timestamps', () => {
  assert.equal(formatSrtTimestamp(0), '00:00:00,000');
  assert.equal(formatSrtTimestamp(65.432), '00:01:05,432');
  assert.equal(formatSrtTimestamp(3665.8), '01:01:05,800');
});

test('formatVttTimestamp formats VTT dot timestamps', () => {
  assert.equal(formatVttTimestamp(65.432), '00:01:05.432');
});

test('chunkSubtitles splits array into proper chunk sizes', () => {
  const items = Array.from({ length: 55 }, (_, i) => ({ id: i }));
  const chunks = chunkSubtitles(items, 20);
  assert.equal(chunks.length, 3);
  assert.equal(chunks[0].length, 20);
  assert.equal(chunks[1].length, 20);
  assert.equal(chunks[2].length, 15);
});

test('isDurationValid enforces 20-minute maximum rule', () => {
  const ok = isDurationValid(300, 20); // 5 minutes
  assert.equal(ok.valid, true);

  const exact = isDurationValid(1200, 20); // 20 minutes
  assert.equal(exact.valid, true);

  const tooLong = isDurationValid(1205, 20); // 20 min 5 sec
  assert.equal(tooLong.valid, false);
  assert.match(tooLong.message || '', /exceeds the 20-minute maximum limit/);
});

test('generateSrt produces valid SRT block format', () => {
  const subs: SubtitleItem[] = [
    {
      id: 1,
      start: 1.5,
      duration: 3.0,
      end: 4.5,
      originalText: 'Hello world',
      kurdishText: 'سڵاو جیهان',
    },
    {
      id: 2,
      start: 5.0,
      duration: 2.0,
      end: 7.0,
      originalText: 'How are you?',
      kurdishText: 'چۆنیت؟',
    },
  ];

  const srt = generateSrt(subs);
  assert.match(srt, /1\n00:00:01,500 --> 00:00:04,500\nسڵاو جیهان/);
  assert.match(srt, /2\n00:00:05,000 --> 00:00:07,000\nچۆنیت؟/);
});

test('parseTimestampToSeconds parses various formats', () => {
  assert.equal(parseTimestampToSeconds('0:05'), 5);
  assert.equal(parseTimestampToSeconds('1:25'), 85);
  assert.equal(parseTimestampToSeconds('01:02:03'), 3723);
  assert.equal(parseTimestampToSeconds('00:01:23,456'), 83.456);
  assert.equal(parseTimestampToSeconds('00:01:23.456'), 83.456);
});

test('parseRawTranscript parses YouTube copy-paste transcript', () => {
  const rawYt = `0:00
Dark psychology is real
0:05
It influences human behavior
0:10
And subtle body language`;

  const items = parseRawTranscript(rawYt);
  assert.equal(items.length, 3);
  assert.equal(items[0].start, 0);
  assert.equal(items[0].originalText, 'Dark psychology is real');
  assert.equal(items[1].start, 5);
  assert.equal(items[1].originalText, 'It influences human behavior');
  assert.equal(items[2].start, 10);
});

test('parseRawTranscript parses SRT format text', () => {
  const rawSrt = `1
00:00:01,000 --> 00:00:04,000
First segment

2
00:00:05,000 --> 00:00:09,000
Second segment`;

  const items = parseRawTranscript(rawSrt);
  assert.equal(items.length, 2);
  assert.equal(items[0].start, 1);
  assert.equal(items[0].duration, 3);
  assert.equal(items[0].originalText, 'First segment');
  assert.equal(items[1].start, 5);
  assert.equal(items[1].duration, 4);
  assert.equal(items[1].originalText, 'Second segment');
});

