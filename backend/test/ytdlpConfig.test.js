import {
  loadYtdlpConfig,
  getMatchingRule,
  getYtdlpTitleArgs,
  getYtdlpDownloadArgs,
  getYtdlpBinary,
  validateYtdlpConfig,
  readRawYtdlpConfig
} from '../src/config/ytdlpConfig.js';
import { normalizeAndValidateCookiesText } from '../src/utils/ytdlpCookies.js';
import assert from 'assert';

console.log('--- Running yt-dlp Configuration & Cookies Tests ---');

// Test 1: Load config and verify --cookies {cookies} flag is present in defaultArgs
const config = loadYtdlpConfig();
assert(config, 'Config should be loaded');
assert(Array.isArray(config.rules), 'Config rules should be an array');
assert(Array.isArray(config.defaultArgs), 'Config defaultArgs should be an array');
assert(config.defaultArgs.includes('--cookies') && config.defaultArgs.includes('{cookies}'), 'defaultArgs should include --cookies {cookies}');
console.log('✔ Test 1 passed: Config loaded with --cookies {cookies} flag');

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

// Test 7: Title Args with & without cookiesFilePath
const ytTitleNoCookies = getYtdlpTitleArgs('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
assert(ytTitleNoCookies.includes('--get-title'), 'Title args must include --get-title');
assert(!ytTitleNoCookies.includes('--cookies'), 'Title args without cookiesFilePath should strip unresolved --cookies placeholder');

const ytTitleWithCookies = getYtdlpTitleArgs('https://www.youtube.com/watch?v=dQw4w9WgXcQ', {
  cookiesFilePath: '/tmp/user_cookies.txt'
});
const titleCookieIdx = ytTitleWithCookies.indexOf('--cookies');
assert(titleCookieIdx !== -1 && ytTitleWithCookies[titleCookieIdx + 1] === '/tmp/user_cookies.txt', 'Title args should inject --cookies <path>');
console.log('✔ Test 7 passed: Title args handle user/Root cookies and no-cookies cleanly');

// Test 8: Download Args with & without cookiesFilePath
const ytDlNoCookies = getYtdlpDownloadArgs('https://www.youtube.com/watch?v=dQw4w9WgXcQ', '/tmp/yt.mp4');
assert(ytDlNoCookies.includes('/tmp/yt.mp4'), 'YouTube download args must include output path');
assert(!ytDlNoCookies.includes('--cookies') && !ytDlNoCookies.includes('{cookies}'), 'Unresolved --cookies {cookies} must be stripped when no cookies exist');

const ytDlWithCookies = getYtdlpDownloadArgs('https://www.youtube.com/watch?v=dQw4w9WgXcQ', '/tmp/yt.mp4', {
  cookiesFilePath: '/tmp/root_cookies.txt'
});
const dlCookieIdx = ytDlWithCookies.indexOf('--cookies');
assert(dlCookieIdx !== -1 && ytDlWithCookies[dlCookieIdx + 1] === '/tmp/root_cookies.txt', 'Download args should resolve {cookies} to cookiesFilePath');
assert(ytDlWithCookies.includes('--remux-video'), 'Download args must include --remux-video');
console.log('✔ Test 8 passed: Download args inject --cookies <path> and strip placeholder when unset');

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

// Test 11: Netscape cookies validation & normalization
const validPasteWithoutHeader = '.youtube.com\tTRUE\t/\tTRUE\t1893456000\tSID\tabc123\r\n#HttpOnly_.youtube.com\tTRUE\t/\tTRUE\t1893456000\tHSID\txyz789';
const norm = normalizeAndValidateCookiesText(validPasteWithoutHeader);
assert.strictEqual(norm.ok, true, 'Tab-separated Netscape lines should validate');
assert.strictEqual(norm.cookieCount, 2, 'Should count standard and #HttpOnly_ entries');
assert(norm.normalized.startsWith('# Netscape HTTP Cookie File\n'), 'Should prepend Netscape header and normalize CRLF');
assert(norm.domains.includes('youtube.com'), 'Should extract youtube.com domain');

const invalidJson = normalizeAndValidateCookiesText('[{"name":"SID","value":"123"}]');
assert.strictEqual(invalidJson.ok, false, 'JSON cookies export should be rejected with guidance');
console.log('✔ Test 11 passed: Netscape cookies validation and header/CRLF normalization work correctly');

console.log('\n✅ All 11 yt-dlp config & cookies tests passed successfully!');
