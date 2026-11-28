import {
  loadYtdlpConfig,
  getMatchingRule,
  getYtdlpTitleArgs,
  getYtdlpDownloadArgs,
  getYtdlpBinary,
  validateYtdlpConfig,
  readRawYtdlpConfig
} from '../src/config/ytdlpConfig.js';
import assert from 'assert';

console.log('--- Running yt-dlp Configuration Tests ---');

// Test 1: Load config and verify cookies feature is removed
const config = loadYtdlpConfig();
assert(config, 'Config should be loaded');
assert(Array.isArray(config.rules), 'Config rules should be an array');
assert.strictEqual(config.cookiesFile, undefined, 'Config should NOT contain cookiesFile');
console.log('✔ Test 1 passed: Config loaded successfully without cookiesFile');

// Test 2: Match YouTube URL
const ytRule = getMatchingRule('https://www.youtube.com/watch?v=dQw4w9WgXcQ', config);
assert.strictEqual(ytRule.name, 'YouTube', 'Should match YouTube rule');
console.log('✔ Test 2 passed: YouTube URL matched YouTube rule');

// Test 3: Match YouTube ID (11-char pattern)
const ytIdRule = getMatchingRule('dQw4w9WgXcQ', config);
assert.strictEqual(ytIdRule.name, 'YouTube', 'Should match 11-char YouTube ID rule');
console.log('✔ Test 3 passed: YouTube 11-char ID matched YouTube rule');

// Test 4: Match Vimeo URL
const vimeoRule = getMatchingRule('https://vimeo.com/123456789', config);
assert.strictEqual(vimeoRule.name, 'Vimeo', 'Should match Vimeo rule');
console.log('✔ Test 4 passed: Vimeo URL matched Vimeo rule');

// Test 5: Match TikTok URL
const tikTokRule = getMatchingRule('https://www.tiktok.com/@user/video/123456', config);
assert.strictEqual(tikTokRule.name, 'TikTok', 'Should match TikTok rule');
console.log('✔ Test 5 passed: TikTok URL matched TikTok rule');

// Test 6: Fallback for unknown platform / direct URL
const fallbackRule = getMatchingRule('https://example.com/sample.mp4', config);
assert.strictEqual(fallbackRule.name, 'Default Fallback', 'Should match Default Fallback rule');
console.log('✔ Test 6 passed: Unknown platform matched Default Fallback rule');

// Test 7: Verify Title Args for YouTube vs Non-YouTube (no --cookies)
const ytTitleArgs = getYtdlpTitleArgs('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
assert(ytTitleArgs.includes('--get-title'), 'Title args must include --get-title');
for (const expectedArg of (ytRule.args || [])) {
  assert(ytTitleArgs.includes(expectedArg), `YouTube title args should include ${expectedArg}`);
}
assert(!ytTitleArgs.includes('--cookies'), 'YouTube title args should NOT include --cookies');

const vimeoTitleArgs = getYtdlpTitleArgs('https://vimeo.com/123456789');
assert(vimeoTitleArgs.includes('--get-title'), 'Vimeo title args must include --get-title');
assert(!vimeoTitleArgs.includes('--cookies'), 'Vimeo title args should NOT include --cookies');
console.log('✔ Test 7 passed: Title args generated correctly per domain without cookies');

// Test 8: Download Args for YouTube vs Non-YouTube (no --cookies)
const ytDlArgs = getYtdlpDownloadArgs('https://www.youtube.com/watch?v=dQw4w9WgXcQ', '/tmp/yt.mp4');
assert(ytDlArgs.includes('/tmp/yt.mp4'), 'YouTube download args must include output path');
assert(ytDlArgs.includes('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), 'YouTube download args must include download URL');
for (const expectedArg of (ytRule.args || [])) {
  assert(ytDlArgs.includes(expectedArg), `YouTube download args must include ${expectedArg}`);
}
assert(!ytDlArgs.includes('--cookies'), 'YouTube download args should NOT include --cookies');

const vimeoDlArgs = getYtdlpDownloadArgs('https://vimeo.com/123456789', '/tmp/vimeo.mp4');
assert(vimeoDlArgs.includes('/tmp/vimeo.mp4'), 'Vimeo download args must include output path');
assert(vimeoDlArgs.includes('--remux-video'), 'Download args must include --remux-video');
assert(!vimeoDlArgs.includes('--js-runtimes'), 'Vimeo download args should NOT include --js-runtimes');
assert(!vimeoDlArgs.includes('--cookies'), 'Vimeo download args should NOT include --cookies');
console.log('✔ Test 8 passed: Download args generated correctly per domain without cookies');

// Test 9: Binary lookup
const binary = getYtdlpBinary();
assert.strictEqual(binary, 'yt-dlp', 'Default binary should be yt-dlp');
console.log('✔ Test 9 passed: Binary lookup correct');

// Test 10: Raw config read & schema validation
const raw = readRawYtdlpConfig();
assert(raw.content && raw.filename === 'ytdlp-config.json', 'Raw config should be readable');
assert.strictEqual(validateYtdlpConfig(JSON.parse(raw.content)), null, 'Current config should validate cleanly');
assert(validateYtdlpConfig({ rules: [{ name: 'BadRegex', patterns: ['[invalid'] }] }), 'Invalid regex should fail validation');
assert(validateYtdlpConfig([]), 'Array root should fail validation');
console.log('✔ Test 10 passed: Raw read & schema validation work correctly');

console.log('\n✅ All 10 yt-dlp config tests passed successfully!');
