// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

// Classifies a user agent into a coarse agent family. Order matters: specific
// assistants come before crawlers, and crawlers before generic clients and browsers.
const FAMILIES = [
  ['github-copilot', /github[- ]?copilot|copilot/i],
  ['claude', /claude|anthropic/i],
  ['openai', /chatgpt|gptbot|oai-searchbot|openai/i],
  ['perplexity', /perplexity/i],
  ['google-ai', /google-extended|googleother|gemini|google-cloudvertexbot/i],
  ['cursor', /cursor/i],
  ['windsurf', /windsurf|codeium/i],
  ['meta-ai', /meta-externalagent|meta-externalfetcher|facebookbot/i],
  ['amazon', /amazonbot/i],
  ['apple', /applebot/i],
  ['bytedance', /bytespider/i],
  ['mistral', /mistralai/i],
  ['cohere', /cohere/i],
  ['duckduckgo-ai', /duckassist/i],
  ['common-crawl', /ccbot/i],
  ['search-crawler', /googlebot|bingbot|bingpreview|duckduckbot|yandex|baiduspider|slurp/i],
  ['automation', /headlesschrome|playwright|puppeteer|selenium|phantomjs/i],
  [
    'http-client',
    /^(curl|wget|python-requests|python-urllib|python-httpx|httpx|aiohttp|node-fetch|undici|node|axios|got|go-http-client|okhttp|java|libwww-perl|ruby|deno|bun)\b/i,
  ],
  ['other-bot', /bot\b|crawler|spider|fetcher/i],
  ['browser', /mozilla\/\d/i],
];

const NOT_AI = new Set([
  'browser',
  'search-crawler',
  'automation',
  'http-client',
  'other-bot',
  'other',
  'unknown',
]);

/** Returns the agent family for a user agent string. */
export function agentFamily(userAgent) {
  const value = String(userAgent ?? '').trim();
  if (!value) return 'unknown';
  for (const [family, pattern] of FAMILIES) if (pattern.test(value)) return family;
  return 'other';
}

/** True when the family is an AI assistant, coding agent or AI crawler. */
export function isAiAgent(family) {
  return !NOT_AI.has(family);
}
