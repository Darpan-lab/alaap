import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Root backend directory path
const backendDir = path.resolve(__dirname, '../../');

const DEFAULT_CONFIG_FILENAME = 'ytdlp-config.json';

const DEFAULT_CONFIG = {
  ytdlpBinary: 'yt-dlp',
  defaultArgs: [
    '--cookies', '{cookies}',
    '-f', 'bv*[vcodec^=avc1][height<=1080]+ba[ext=m4a]/bv*[height<=1080]+ba/b[height<=1080]/b',
    '--remux-video', 'mp4',
    '--write-info-json'
  ],
  rules: [
    {
      name: 'YouTube',
      domains: ['youtube.com', 'youtu.be', 'www.youtube.com', 'm.youtube.com'],
      patterns: ['^[a-zA-Z0-9_-]{11}$'],
      args: [
        '--js-runtimes', 'deno'
      ]
    },
    {
      name: 'Default Fallback',
      domains: ['*'],
      args: []
    }
  ]
};

let cachedConfig = null;
let cachedMtime = 0;

/**
 * Gets the path to the config file from ENV or default
 */
export function getConfigFilepath() {
  const envPath = process.env.YTDLP_CONFIG_FILE;
  if (envPath) {
    return path.isAbsolute(envPath) ? envPath : path.join(backendDir, envPath);
  }
  return path.join(backendDir, DEFAULT_CONFIG_FILENAME);
}

/**
 * Validates parsed ytdlp-config.json content
 */
export function validateYtdlpConfig(parsed) {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return 'Configuration must be a JSON object.';
  }

  if (parsed.ytdlpBinary !== undefined && (typeof parsed.ytdlpBinary !== 'string' || !parsed.ytdlpBinary.trim())) {
    return '"ytdlpBinary" must be a non-empty string.';
  }

  if (parsed.defaultArgs !== undefined) {
    if (!Array.isArray(parsed.defaultArgs) || !parsed.defaultArgs.every(a => typeof a === 'string')) {
      return '"defaultArgs" must be an array of strings.';
    }
  }

  if (parsed.rules !== undefined) {
    if (!Array.isArray(parsed.rules)) {
      return '"rules" must be an array of rule objects.';
    }

    for (let i = 0; i < parsed.rules.length; i++) {
      const rule = parsed.rules[i];
      if (!rule || typeof rule !== 'object' || Array.isArray(rule)) {
        return `Rule at index ${i} must be an object.`;
      }
      const label = rule.name ? `"${rule.name}"` : `at index ${i}`;

      if (rule.domains !== undefined && (!Array.isArray(rule.domains) || !rule.domains.every(d => typeof d === 'string'))) {
        return `Rule ${label}: "domains" must be an array of strings.`;
      }

      if (rule.patterns !== undefined) {
        if (!Array.isArray(rule.patterns) || !rule.patterns.every(p => typeof p === 'string')) {
          return `Rule ${label}: "patterns" must be an array of regex strings.`;
        }
        for (const pat of rule.patterns) {
          try {
            new RegExp(pat);
          } catch (e) {
            return `Rule ${label}: invalid regex pattern "${pat}" (${e.message}).`;
          }
        }
      }

      if (rule.args !== undefined && (!Array.isArray(rule.args) || !rule.args.every(a => typeof a === 'string'))) {
        return `Rule ${label}: "args" must be an array of strings.`;
      }

      if (rule.titleArgs !== undefined && (!Array.isArray(rule.titleArgs) || !rule.titleArgs.every(a => typeof a === 'string'))) {
        return `Rule ${label}: "titleArgs" must be an array of strings.`;
      }

      if (rule.defaultArgs !== undefined && (!Array.isArray(rule.defaultArgs) || !rule.defaultArgs.every(a => typeof a === 'string'))) {
        return `Rule ${label}: "defaultArgs" must be an array of strings.`;
      }

      if (
        rule.commandFormat !== undefined &&
        typeof rule.commandFormat !== 'string' &&
        !(Array.isArray(rule.commandFormat) && rule.commandFormat.every(t => typeof t === 'string'))
      ) {
        return `Rule ${label}: "commandFormat" must be a string or an array of strings.`;
      }
    }
  }

  return null;
}

/**
 * Ensures config file exists and returns its raw text + metadata for live editing
 */
export function readRawYtdlpConfig() {
  const configFilepath = getConfigFilepath();

  if (!fs.existsSync(configFilepath)) {
    const defaultContent = JSON.stringify(DEFAULT_CONFIG, null, 2) + '\n';
    fs.writeFileSync(configFilepath, defaultContent, 'utf8');
    const stats = fs.statSync(configFilepath);
    cachedConfig = { ...DEFAULT_CONFIG };
    cachedMtime = stats.mtimeMs;
    return {
      content: defaultContent,
      filePath: configFilepath,
      filename: path.basename(configFilepath),
      lastModified: stats.mtime.toISOString()
    };
  }

  const stats = fs.statSync(configFilepath);
  const content = fs.readFileSync(configFilepath, 'utf8');
  return {
    content,
    filePath: configFilepath,
    filename: path.basename(configFilepath),
    lastModified: stats.mtime.toISOString()
  };
}

/**
 * Validates, writes, and immediately reloads ytdlp-config.json in memory
 */
export function saveYtdlpConfig(rawContent) {
  if (typeof rawContent !== 'string' || !rawContent.trim()) {
    throw new Error('Configuration content cannot be empty.');
  }

  let parsed;
  try {
    parsed = JSON.parse(rawContent);
  } catch (err) {
    throw new Error(`Invalid JSON syntax: ${err.message}`);
  }

  const validationError = validateYtdlpConfig(parsed);
  if (validationError) {
    throw new Error(validationError);
  }

  const configFilepath = getConfigFilepath();
  const formattedContent = JSON.stringify(parsed, null, 2) + '\n';
  fs.writeFileSync(configFilepath, formattedContent, 'utf8');

  const stats = fs.statSync(configFilepath);
  cachedConfig = {
    ...DEFAULT_CONFIG,
    ...parsed,
    rules: Array.isArray(parsed.rules) ? parsed.rules : DEFAULT_CONFIG.rules,
    defaultArgs: Array.isArray(parsed.defaultArgs) ? parsed.defaultArgs : DEFAULT_CONFIG.defaultArgs
  };
  cachedMtime = stats.mtimeMs;

  return {
    content: formattedContent,
    config: cachedConfig,
    filePath: configFilepath,
    filename: path.basename(configFilepath),
    lastModified: stats.mtime.toISOString()
  };
}

/**
 * Loads config from JSON file, creating default file if missing.
 * Caches config in memory and reloads if the file mtime changes.
 */
export function loadYtdlpConfig() {
  const configFilepath = getConfigFilepath();

  if (!fs.existsSync(configFilepath)) {
    try {
      fs.writeFileSync(configFilepath, JSON.stringify(DEFAULT_CONFIG, null, 2) + '\n', 'utf8');
      console.log(`[yt-dlp config] Created default config file at: ${configFilepath}`);
    } catch (err) {
      console.error(`[yt-dlp config] Failed to write default config file:`, err);
    }
    cachedConfig = DEFAULT_CONFIG;
    return DEFAULT_CONFIG;
  }

  try {
    const stats = fs.statSync(configFilepath);
    if (cachedConfig && stats.mtimeMs === cachedMtime) {
      return cachedConfig;
    }

    const raw = fs.readFileSync(configFilepath, 'utf8');
    const parsed = JSON.parse(raw);

    cachedConfig = {
      ...DEFAULT_CONFIG,
      ...parsed,
      rules: Array.isArray(parsed.rules) ? parsed.rules : DEFAULT_CONFIG.rules,
      defaultArgs: Array.isArray(parsed.defaultArgs) ? parsed.defaultArgs : DEFAULT_CONFIG.defaultArgs
    };
    cachedMtime = stats.mtimeMs;

    return cachedConfig;
  } catch (err) {
    console.error(`[yt-dlp config] Error reading config file at ${configFilepath}, using defaults:`, err);
    return cachedConfig || DEFAULT_CONFIG;
  }
}

/**
 * Gets the yt-dlp binary name/path
 */
export function getYtdlpBinary() {
  if (process.env.YTDLP_PATH || process.env.YTDLP_BINARY) {
    return process.env.YTDLP_PATH || process.env.YTDLP_BINARY;
  }
  const config = loadYtdlpConfig();
  return config.ytdlpBinary || 'yt-dlp';
}

/**
 * Find matching rule for a given URL or video ID
 */
export function getMatchingRule(url, config) {
  if (!url) return null;
  const trimmedUrl = url.trim();
  const rules = config.rules || [];

  let hostname = '';
  try {
    if (trimmedUrl.includes('http://') || trimmedUrl.includes('https://')) {
      const parsed = new URL(trimmedUrl);
      hostname = parsed.hostname.toLowerCase();
    }
  } catch (e) {}

  for (const rule of rules) {
    if (rule.enabled === false) continue;

    // Check domain matches
    if (rule.domains && Array.isArray(rule.domains)) {
      for (const domain of rule.domains) {
        if (domain === '*') continue;
        const cleanDomain = domain.toLowerCase().replace(/^www\./, '');
        if (hostname && (hostname === cleanDomain || hostname.endsWith('.' + cleanDomain) || hostname.includes(cleanDomain))) {
          return rule;
        }
      }
    }

    // Check pattern matches (regex)
    if (rule.patterns && Array.isArray(rule.patterns)) {
      for (const pat of rule.patterns) {
        try {
          const regex = new RegExp(pat);
          if (regex.test(trimmedUrl)) {
            return rule;
          }
        } catch (e) {
          console.error(`[yt-dlp config] Invalid regex pattern "${pat}" in rule "${rule.name || 'Unnamed'}"`);
        }
      }
    }
  }

  // Return wildcard rule if present
  const wildcardRule = rules.find(r => r.domains && Array.isArray(r.domains) && r.domains.includes('*'));
  return wildcardRule || null;
}

/**
 * Resolves rule arguments into clean string tokens
 */
function resolveRuleArgs(rawArgs) {
  if (!Array.isArray(rawArgs)) return [];
  return rawArgs.filter(arg => arg !== null && arg !== undefined && arg !== '').map(String);
}

/**
 * Helper to split shell string format into argument tokens
 */
function parseFormatString(formatStr, replacements) {
  let str = formatStr;
  for (const [key, val] of Object.entries(replacements)) {
    const placeholder = `{${key}}`;
    str = str.replaceAll(placeholder, Array.isArray(val) ? val.join(' ') : (val || ''));
  }
  return str.trim().split(/\s+/).filter(Boolean);
}

function extractCookiesFilePath(options) {
  if (!options) return null;
  if (typeof options === 'string') return options.trim() || null;
  if (typeof options === 'object' && typeof options.cookiesFilePath === 'string') {
    return options.cookiesFilePath.trim() || null;
  }
  return null;
}

/**
 * Resolves `--cookies {cookies}` (or injects `--cookies <path>`) when a cookies file path is available,
 * and cleanly strips unresolved `--cookies {cookies}` placeholders when no cookies are configured.
 */
export function applyCookiesArgs(rawArgs, cookiesFilePath) {
  const result = [];
  let injected = false;

  for (let i = 0; i < rawArgs.length; i++) {
    const token = rawArgs[i];
    const nextToken = rawArgs[i + 1];

    if (token === '--cookies' && nextToken === '{cookies}') {
      if (cookiesFilePath) {
        result.push('--cookies', cookiesFilePath);
        injected = true;
      }
      i++; // skip '{cookies}'
      continue;
    }

    if (typeof token === 'string' && token.includes('{cookies}')) {
      if (cookiesFilePath) {
        result.push(token.replaceAll('{cookies}', cookiesFilePath));
        injected = true;
      }
      continue;
    }

    if (token === '--cookies' && typeof nextToken === 'string') {
      injected = true;
    }

    result.push(token);
  }

  if (cookiesFilePath && !injected) {
    // Insert `--cookies <path>` right at the start so custom rules without `{cookies}` still receive user/Root cookies
    return ['--cookies', cookiesFilePath, ...result];
  }

  return result;
}

/**
 * Builds complete yt-dlp arguments for fetching video title
 */
export function getYtdlpTitleArgs(url, options = {}) {
  const config = loadYtdlpConfig();
  const matchingRule = getMatchingRule(url, config);
  const cookiesFilePath = extractCookiesFilePath(options);

  const args = ['--cookies', '{cookies}'];
  if (matchingRule) {
    if (matchingRule.titleArgs && Array.isArray(matchingRule.titleArgs)) {
      args.push(...resolveRuleArgs(matchingRule.titleArgs));
    } else if (matchingRule.args && Array.isArray(matchingRule.args)) {
      args.push(...resolveRuleArgs(matchingRule.args));
    }
  }

  const resolvedArgs = applyCookiesArgs(args, cookiesFilePath);
  resolvedArgs.push('--get-title', url);
  return resolvedArgs;
}

/**
 * Builds complete yt-dlp arguments for downloading video
 */
export function getYtdlpDownloadArgs(url, outputFilePath, options = {}) {
  const config = loadYtdlpConfig();
  const matchingRule = getMatchingRule(url, config);
  const cookiesFilePath = extractCookiesFilePath(options);

  let defaultArgs = (matchingRule && Array.isArray(matchingRule.defaultArgs))
    ? matchingRule.defaultArgs
    : (config.defaultArgs || DEFAULT_CONFIG.defaultArgs);
  if (process.env.YTDLP_DEFAULT_ARGS) {
    defaultArgs = process.env.YTDLP_DEFAULT_ARGS.trim().split(/\s+/);
  }

  // If matching rule specifies a custom commandFormat (array or string)
  if (matchingRule && matchingRule.commandFormat) {
    const resolvedRuleArgs = resolveRuleArgs(matchingRule.args || []);
    const replacements = {
      default_args: defaultArgs,
      rule_args: resolvedRuleArgs,
      cookies: cookiesFilePath || '{cookies}',
      output: outputFilePath,
      url: url
    };

    let formattedArgs;
    if (Array.isArray(matchingRule.commandFormat)) {
      formattedArgs = matchingRule.commandFormat.flatMap(token => {
        if (token === '{default_args}') return defaultArgs;
        if (token === '{rule_args}') return resolvedRuleArgs;
        if (token === '{cookies}') return '{cookies}';
        if (token === '{output}') return outputFilePath;
        if (token === '{url}') return url;
        return token;
      });
    } else if (typeof matchingRule.commandFormat === 'string') {
      formattedArgs = parseFormatString(matchingRule.commandFormat, replacements);
    }

    if (formattedArgs) {
      return applyCookiesArgs(formattedArgs, cookiesFilePath);
    }
  }

  const args = [...defaultArgs, '-o', outputFilePath];

  if (matchingRule && matchingRule.args) {
    const resolvedRuleArgs = resolveRuleArgs(matchingRule.args);
    args.push(...resolvedRuleArgs);
  }

  const resolvedArgs = applyCookiesArgs(args, cookiesFilePath);
  resolvedArgs.push(url);
  return resolvedArgs;
}
