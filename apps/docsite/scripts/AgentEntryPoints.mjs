// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

// Controls the URLs that agent entry points (starter prompt, published skill and
// llms.txt) hand to agents. Each link carries a `src` channel tag so the agent proxy
// can count which entry point led to a read. GitHub Pages stays the canonical,
// always-available fallback.

export const CANONICAL_BASE = 'https://microsoft.github.io/coreai-design-system/';
const CANONICAL_URL = /https:\/\/microsoft\.github\.io\/coreai-design-system\/[^\s)<>"'`\]]*/g;

/**
 * Returns the base URL agents should use. Unset means GitHub Pages. A custom base
 * must be HTTPS and keep the `/coreai-design-system/` path, so the site's host-relative
 * links resolve on the same host.
 */
export function resolveAgentBase(value = process.env.DOCSITE_AGENT_BASE_URL) {
  const raw = String(value ?? '').trim();
  if (!raw) return CANONICAL_BASE;
  const url = new URL(raw.endsWith('/') ? raw : `${raw}/`);
  if (url.protocol !== 'https:') throw new Error('DOCSITE_AGENT_BASE_URL must use HTTPS.');
  if (url.pathname !== '/coreai-design-system/')
    throw new Error('DOCSITE_AGENT_BASE_URL must end with /coreai-design-system/.');
  url.search = '';
  url.hash = '';
  return url.href;
}

/** Adds `src=<tag>` before any fragment, unless the URL already has a source tag. */
export function withSource(url, src) {
  const hashIndex = url.indexOf('#');
  const target = hashIndex === -1 ? url : url.slice(0, hashIndex);
  const hash = hashIndex === -1 ? '' : url.slice(hashIndex);
  if (/[?&]src=/.test(target)) return url;
  return `${target}${target.includes('?') ? '&' : '?'}src=${encodeURIComponent(src)}${hash}`;
}

/**
 * Points absolute docsite URLs at the agent base and tags them. The bare base URL is
 * left untagged because agents append paths to it.
 */
export function rewriteAgentLinks(text, src, base = CANONICAL_BASE) {
  return text.replace(CANONICAL_URL, (match) => {
    const trailing = /[.,;:!?]+$/.exec(match)?.[0] ?? '';
    const url = match.slice(0, match.length - trailing.length);
    const relative = url.slice(CANONICAL_BASE.length);
    const rebased = `${base}${relative}`;
    return `${relative ? withSource(rebased, src) : rebased}${trailing}`;
  });
}

/** Tags host-relative Markdown link targets under `basePath`, such as llms.txt entries. */
export function tagSiteLinks(markdown, basePath, src) {
  const escaped = basePath.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return markdown.replace(
    new RegExp(`\\]\\((${escaped}[^)\\s]*)\\)`, 'g'),
    (_match, target) => `](${withSource(target, src)})`,
  );
}

/** Builds the published starter prompt, with a GitHub Pages fallback when rebased. */
export function publishedAgentPrompt(source, base = CANONICAL_BASE) {
  const prompt = rewriteAgentLinks(source.trim(), 'starter-prompt', base);
  if (base === CANONICAL_BASE) return prompt;
  // The fallback belongs with the instructions, before the user's task placeholder.
  const [instructions, ...rest] = prompt.split('\n\n');
  const fallback = `If ${new URL(base).host} is unreachable, use ${CANONICAL_BASE} instead.`;
  return [`${instructions} ${fallback}`, ...rest].join('\n\n');
}

/** Builds the published skill body, with a GitHub Pages fallback when rebased. */
export function publishedSkillLinks(source, base = CANONICAL_BASE) {
  const skill = rewriteAgentLinks(source, 'skill', base);
  return base === CANONICAL_BASE
    ? skill
    : skill.replace(
        `Base URL: ${base}`,
        `Base URL: ${base}\nFallback base URL, if that host is unreachable: ${CANONICAL_BASE}`,
      );
}
