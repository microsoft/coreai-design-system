// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import assert from 'node:assert/strict';
import { chromium, expect } from 'playwright/test';

const root = new URL(process.argv[2] ?? 'http://127.0.0.1:8081/');
const metadata = await (await fetch(new URL('llms/index.json', root))).json();
const pages = metadata.pages.filter((record) => !record.mergedInto);
const browser = await chromium.launch();
let routeChecks = 0;
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const trigger = page.getByRole('button', { name: 'Search documentation' });
  const dialog = page.getByRole('dialog', { name: 'Search documentation' });
  const search = dialog.getByRole('combobox', { name: 'Search documentation' });
  const results = dialog.locator('.docs-search__option');
  const selected = dialog.locator('.docs-search__option[aria-selected="true"]');
  const navigationLinks = page.locator(
    'nav[aria-label="Documentation"] .reference-navigation-link',
  );
  const resultFor = (path) =>
    dialog.locator(`.docs-search__option[href="${new URL(path, root).pathname}"]`);
  const html = await (await fetch(root)).text();
  await page.goto(root.href);
  const { index, indexedPaths, navigationPaths } = await page.evaluate((source) => {
    const document = new globalThis.DOMParser().parseFromString(source, 'text/html');
    const index = JSON.parse(document.getElementById('reference-search-index').textContent);
    return {
      index,
      indexedPaths: index.map((entry) => entry.path),
      navigationPaths: [...document.querySelectorAll('[data-navigation-entry]')].map(
        (link) => new URL(link.getAttribute('href'), globalThis.location.href).pathname,
      ),
    };
  }, html);
  const changelog = index.find((entry) => entry.path === '/overview/Changelog/');
  assert.ok(changelog, 'The changelog is indexed.');
  assert.match(changelog.summary, /Full package changelog/);
  assert.doesNotMatch(changelog.summary, /\[|\]\(|https?:\/\//);
  const navPaths = new Set(navigationPaths);
  assert.deepEqual(
    new Set(indexedPaths.map((path) => new URL(path.slice(1), root).pathname)),
    navPaths,
    'Search indexes exactly the navigation tree, never unlisted pages or redirects.',
  );
  assert.deepEqual(
    navPaths,
    new Set(pages.map((record) => new URL(record.htmlPath, root).pathname)),
    'Every published non-redirect page appears in navigation.',
  );
  const ready = async () => {
    const pathname = new URL(page.url()).pathname.replace(/index\.html$/, '');
    const record = pages.find((entry) => new URL(entry.htmlPath, root).pathname === pathname);
    assert.ok(record, `Known route: ${pathname}`);
    await expect(page).toHaveTitle(`${record.title} | CoreAI design system`);
    await page.locator('[data-reference-ready="true"]').waitFor();
  };
  const closeSearch = async () => {
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
  };
  // Searching happens in a modal; the sidebar tree must stay in place underneath it.
  const assertSearch = async () => {
    const linksBefore = await navigationLinks.count();
    await search.fill('attention-grabbing');
    await expect(resultFor('components/Button/')).toBeVisible();
    await expect(resultFor('components/Button/').locator('mark').last()).toHaveText(
      'attention-grabbing',
    );
    await search.fill('Forms');
    await expect(resultFor('components/Field/')).toBeVisible();
    await expect(resultFor('patterns/Forms/')).toHaveCount(0);
    await search.fill('tex');
    await expect(results.first().locator('.docs-search__option-label')).toHaveText('Text');
    await expect(selected).toHaveCount(1);
    for (const href of await results.evaluateAll((links) => links.map((link) => link.pathname)))
      assert.ok(navPaths.has(href), `Search result is in navigation: ${href}`);
    assert.equal(await navigationLinks.count(), linksBefore, 'Search never replaces the sidebar.');
  };

  for (const record of pages) {
    await page.goto(new URL(record.htmlPath, root).href);
    await ready();
    await trigger.click();
    await expect(search).toBeFocused();
    await assertSearch();
    await closeSearch();
    await expect(trigger).toBeFocused();
    routeChecks++;
  }

  const routes = [
    '',
    'overview/Introduction/',
    'foundations/Typography/',
    'components/Button/',
    'components/Field/',
    'templates/EmptyState/',
    'templates/ShellAndNavigation/',
    'guides/Migration/',
  ];
  for (const theme of ['light', 'dark']) {
    await page.evaluate((value) => localStorage.setItem('coreai-docsite-theme', value), theme);
    await page.goto(root.href);
    await ready();
    await page.evaluate(() => (globalThis.searchNavigationProbe = true));
    for (const route of routes) {
      await page.keyboard.press('ControlOrMeta+k');
      await expect(search).toBeFocused();
      await search.fill(route ? route.split('/').at(-2) : 'Home');
      await resultFor(route).click();
      await expect(page).toHaveURL(new URL(route, root).href);
      await ready();
      await expect(dialog).toHaveCount(0);
      assert.equal(await page.evaluate(() => globalThis.searchNavigationProbe), true);
      await page.keyboard.press('ControlOrMeta+k');
      await expect(search).toHaveValue('');
      await assertSearch();
      await expect(results.first()).toHaveAttribute('aria-selected', 'true');
      await expect(search).toHaveAttribute('aria-activedescendant', /.+/);
      await search.press('ArrowDown');
      await expect(results.nth(1)).toHaveAttribute('aria-selected', 'true');
      await search.press('ArrowUp');
      await search.press('ArrowUp');
      await expect(results.last()).toHaveAttribute('aria-selected', 'true');
      await search.press('ArrowDown');
      await expect(results.first()).toHaveAttribute('aria-selected', 'true');
      await expect(search).toBeFocused();
      const style = await results.first().evaluate((element) => {
        const computed = globalThis.getComputedStyle(element);
        const label = globalThis.getComputedStyle(
          element.querySelector('.docs-search__option-label'),
        );
        return {
          display: computed.display,
          decoration: computed.textDecorationLine,
          label: label.whiteSpace,
          overflow: element.scrollWidth > element.clientWidth,
        };
      });
      assert.deepEqual(style, {
        display: 'flex',
        decoration: 'none',
        label: 'nowrap',
        overflow: false,
      });
      const idle = await results
        .nth(1)
        .evaluate(
          (element) => element.ownerDocument.defaultView.getComputedStyle(element).backgroundColor,
        );
      await results.nth(1).hover();
      await expect(results.nth(1)).toHaveAttribute('aria-selected', 'true');
      await expect
        .poll(() =>
          results
            .nth(1)
            .evaluate(
              (element) =>
                element.ownerDocument.defaultView.getComputedStyle(element).backgroundColor,
            ),
        )
        .not.toBe(idle);
      await closeSearch();
      routeChecks++;
    }
    await page.goBack();
    await ready();
    await page.keyboard.press('ControlOrMeta+k');
    await assertSearch();
    await closeSearch();
    await page.goForward();
    await ready();
    await page.keyboard.press('ControlOrMeta+k');
    await search.fill('zzzz-no-match');
    await expect(results).toHaveCount(0);
    await expect(dialog.getByText('No results for “zzzz-no-match”')).toBeVisible();
    await expect(dialog.getByRole('status')).toHaveText('0 results');
    await search.fill('');
    await expect(dialog.getByRole('group', { name: 'Recently viewed' })).toBeVisible();
    await expect(dialog.getByRole('group', { name: 'Getting started' })).toBeVisible();
    await closeSearch();
  }

  await page.goto(new URL('components/Button/index.html#guidance-best-practices', root).href);
  await ready();
  await trigger.click();
  await assertSearch();
  await search.press('Enter');
  await expect(page).toHaveURL(new URL('components/Text/', root).href);
  await ready();
  await expect(dialog).toHaveCount(0);
  await page.keyboard.press('ControlOrMeta+k');
  await expect(dialog.getByRole('group', { name: 'Recently viewed' })).toContainText('Button');
  await closeSearch();

  for (const route of [
    'guides/UseWithAgents',
    'guides/PackageSkill',
    'guides/AgentWorkflow',
    'guides/RouterLinkSlots',
    'patterns/Forms',
    'mcp-server',
    'guides/mcp-setup',
    'coreai-skill',
    'agent-skill',
    'foundational-skill',
    'design-md',
    'overview/resources',
    'resources',
    'prototyping',
  ]) {
    for (const suffix of ['/', '.md'])
      assert.equal(
        (await fetch(new URL(`${route}${suffix}`, root))).status,
        404,
        `Deleted route must not be served: ${route}${suffix}`,
      );
  }
  const redirects = metadata.pages.filter((record) => record.mergedInto);
  assert.equal(redirects.length, 7, 'Keep all seven React Router adapter redirects.');
  for (const record of redirects) {
    await page.goto(new URL(record.htmlPath, root).href);
    await page.waitForURL(/\/templates\/ReactRouter\/#guidance-/);
    await ready();
    assert.ok(!navPaths.has(new URL(record.htmlPath, root).pathname));
    const anchor = page.locator(new URL(page.url()).hash);
    await expect(anchor).toBeInViewport();
  }

  await page.setViewportSize({ width: 390, height: 844 });
  const navigationDialog = page.getByRole('dialog', { name: 'Site navigation dialog' });
  for (const route of ['', 'templates/EmptyState/']) {
    await page.goto(new URL(route, root).href);
    await ready();
    await page.getByRole('button', { name: 'Open navigation' }).click();
    await expect(trigger).toBeFocused();
    await trigger.click();
    await expect(navigationDialog).toHaveCount(0);
    await expect(search).toBeFocused();
    await search.fill('Button');
    await resultFor('components/Button/').click();
    await ready();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await page.keyboard.press('ControlOrMeta+k');
    await expect(dialog).toBeVisible();
    await expect(search).toBeFocused();
    await assertSearch();
    await closeSearch();
  }
  assert.deepEqual(errors, []);
  console.log(
    `Search passed on ${routeChecks} direct/client route and theme checks, plus history, deep links, keyboard, recents, and mobile navigation.`,
  );
} finally {
  await browser.close();
}
