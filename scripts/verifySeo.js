import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getSeoRoutes, getSeoAliases, getSeoRedirects, getRouteFile } from './seoRoutes.js';
import { escapeHtml } from './prerenderContent.js';
import { SKILL_PATH } from '../src/constants/skill.js';
import { standaloneSkill } from './standaloneSkill.js';
import { SITE_URL } from '../src/utils/seo.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const pages = getSeoRoutes();
const aliases = getSeoAliases(pages);
const routes = [...pages, ...aliases];
const validPaths = new Set([...routes.map(page => page.path), ...getSeoRedirects(pages).map(item => item.from)]);
for (const asset of ['/llms.txt', SKILL_PATH]) {
  if (fs.statSync(path.join(dist, asset), { throwIfNoEntry: false })?.isFile()) validPaths.add(asset);
}
assert.equal(
  fs.readFileSync(path.join(dist, SKILL_PATH), 'utf8'),
  standaloneSkill(root),
  'Skill download differs from source'
);

for (const page of routes) {
  const file = path.join(dist, getRouteFile(page.path));
  const html = fs.readFileSync(file, 'utf8');
  assert.equal((html.match(/rel="canonical"/g) ?? []).length, 1, `${page.path}: canonical count`);
  assert.ok(html.includes(`<link rel="canonical" href="${SITE_URL}${page.canonicalPath}"`), `${page.path}: canonical`);
  assert.ok(html.includes(`<title>${escapeHtml(page.title)}</title>`), `${page.path}: title`);
  assert.ok(
    html.match(/<meta\s+name="description"\s+content="([^"]*)"/)?.[1] === escapeHtml(page.description),
    `${page.path}: description`
  );
  assert.equal((html.match(/<h1\b[^>]*>/g) ?? []).length, 1, `${page.path}: H1`);
  assert.equal((html.match(/<main\b/g) ?? []).length, 1, `${page.path}: main landmark`);
  assert.equal(html.includes('<!--rb-intro-->'), page.kind === 'home', `${page.path}: home intro`);
  assert.equal(html.includes('<style data-rb-entry='), page.kind === 'home', `${page.path}: inline entry CSS`);
  if (page.kind === 'home') {
    assert.doesNotMatch(html, /<link rel="stylesheet" crossorigin/, 'home: blocking stylesheet');
    assert.doesNotMatch(html, /<script type="module" crossorigin src/, 'home: hydration competes with first paint');
  }
  assert.ok(html.includes('data-prerendered="true"'), `${page.path}: body`);
  assert.ok(html.includes('id="rb-boot-script"'), `${page.path}: first-paint boot script`);
  assert.ok(html.includes('id="rb-boot-style"'), `${page.path}: first-paint boot styles`);
  assert.doesNotMatch(html, /rb-boot-loader|ln-loader-pulse/, `${page.path}: unexpected logo overlay`);
  assert.ok(html.includes(`content="${page.robots || 'index, follow'}"`), `${page.path}: robots`);
  for (const [, href] of html.matchAll(/<a\b[^>]*href="(\/[^"?#]*)/g)) {
    assert.ok(validPaths.has(href), `${page.path}: broken internal link ${href}`);
  }
}

const notFound = fs.readFileSync(path.join(dist, '404.html'), 'utf8');
assert.match(notFound, /name="robots" content="noindex, follow"/);
assert.match(notFound, /<h1>This page doesn/);
assert.equal(
  JSON.parse(fs.readFileSync(path.join(root, 'wrangler.jsonc'), 'utf8')).assets.not_found_handling,
  '404-page'
);
const sitemap = fs.readFileSync(path.join(dist, 'sitemap.xml'), 'utf8');
const sitemapUrls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
const expected = pages.filter(page => !page.robots?.includes('noindex')).map(page => `${SITE_URL}${page.path}`);
assert.deepEqual(
  sitemapUrls,
  expected,
  'Sitemap should contain canonical public pages, not aliases or private utility pages'
);
console.log(
  `SEO verification passed: ${routes.length} route documents, internal links, canonical metadata, sitemap and 404 configuration.`
);
