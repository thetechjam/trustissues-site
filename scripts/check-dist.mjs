// Post-build HTML, JSON-LD, link, and sitemap checks for dist/.
// Run via: npm run check:dist (after npm run build)
import { access, readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const SITE_URL = 'https://trustissues.thetechjam.com';
const STATIC_ROUTES = new Set(['privacy', 'support', 'terms', '404', 'index']);
const EXPECTED_GUIDE_SLUGS = ['how-to-play-mafia', 'werewolf-rules', 'games-like-mafia'];

const errors = [];
const fail = (msg) => errors.push(msg);

const exists = async (p) => {
  try {
    await access(p);
    return true;
  } catch {
    return false;
  }
};

function decodeEntities(str) {
  return str
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&');
}

function normalizeText(html) {
  return decodeEntities(html.replace(/<[^>]+>/g, ''))
    .replace(/\s+/g, ' ')
    .trim();
}

function getMetaContent(html, attrName, attrValue) {
  const re = new RegExp(`<meta\\b[^>]*\\b${attrName}=["']${attrValue}["'][^>]*>`, 'i');
  const tag = html.match(re)?.[0];
  if (!tag) return null;
  const content = tag.match(/\bcontent=(?:"([^"]*)"|'([^']*)')/i);
  return content ? decodeEntities(content[1] ?? content[2] ?? '') : null;
}

function getCanonical(html) {
  const tag = html.match(/<link\b[^>]*\brel=["']canonical["'][^>]*>/i)?.[0];
  if (!tag) return null;
  const href = tag.match(/\bhref=(?:"([^"]*)"|'([^']*)')/i);
  return href ? decodeEntities(href[1] ?? href[2] ?? '') : null;
}

async function walkHtml(dir) {
  const out = [];
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...(await walkHtml(full)));
    } else if (entry.isFile() && entry.name.endsWith('.html')) {
      out.push(full);
    }
  }
  return out.sort();
}

// 1. Verify guide slugs in src/data/guides.ts do not collide with static routes.
const guidesSrc = await readFile(path.join(ROOT, 'src/data/guides.ts'), 'utf8');
const guideSlugs = [...guidesSrc.matchAll(/^\s*slug:\s*['"]([^'"]+)['"]/gm)].map((m) => m[1]);
if (guideSlugs.length === 0) {
  fail('No guide slugs found in src/data/guides.ts');
}
for (const expected of EXPECTED_GUIDE_SLUGS) {
  if (!guideSlugs.includes(expected)) {
    fail(`Expected guide slug "${expected}" missing from src/data/guides.ts`);
  }
}

const staticPageFiles = (await readdir(path.join(ROOT, 'src/pages')))
  .filter((f) => f.endsWith('.astro') && !f.startsWith('['))
  .map((f) => f.replace(/\.astro$/, ''));
const reservedRoutes = new Set([...STATIC_ROUTES, ...staticPageFiles]);

const seenSlugs = new Set();
for (const slug of guideSlugs) {
  if (reservedRoutes.has(slug)) {
    fail(`Guide slug "${slug}" collides with a static route`);
  }
  if (seenSlugs.has(slug)) {
    fail(`Duplicate guide slug "${slug}" in src/data/guides.ts`);
  }
  seenSlugs.add(slug);
}

// 2. Discover all built HTML files and verify required pages exist.
if (!(await exists(DIST))) {
  fail('dist/ directory not found — run `npm run build` first');
} else {
  const requiredRelPaths = [
    'index.html',
    'privacy/index.html',
    'support/index.html',
    'terms/index.html',
    ...guideSlugs.map((s) => `${s}/index.html`),
  ];
  for (const rel of requiredRelPaths) {
    if (!(await exists(path.join(DIST, rel)))) {
      fail(`Missing expected built page: dist/${rel}`);
    }
  }

  const htmlFiles = await walkHtml(DIST);
  const guideSlugSet = new Set(guideSlugs);

  for (const file of htmlFiles) {
    const rel = path.relative(DIST, file).replace(/\\/g, '/');
    const html = await readFile(file, 'utf8');
    const is404 = rel === '404.html';
    const routePath = is404
      ? '/404.html'
      : rel === 'index.html'
        ? '/'
        : `/${rel.replace(/\/index\.html$/, '/')}`;
    const slugMatch = rel.match(/^([^/]+)\/index\.html$/);
    const guideSlug = slugMatch && guideSlugSet.has(slugMatch[1]) ? slugMatch[1] : null;

    // 2a. Exactly one <h1>
    const h1Matches = html.match(/<h1\b[^>]*>/gi) ?? [];
    if (h1Matches.length !== 1) {
      fail(`${rel}: expected exactly 1 <h1>, found ${h1Matches.length}`);
    }

    // 2b. Canonical URL with trailing slash (non-404 pages)
    if (!is404) {
      const expectedCanonical = `${SITE_URL}${routePath}`;
      const canonical = getCanonical(html);
      if (canonical !== expectedCanonical) {
        fail(`${rel}: canonical mismatch — expected "${expectedCanonical}", got "${canonical}"`);
      }
      if (!canonical?.endsWith('/')) {
        fail(`${rel}: canonical URL must end with "/": "${canonical}"`);
      }
    }

    // 2c. Parse all JSON-LD script blocks
    const jsonLdBlocks = [];
    for (const m of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
      try {
        jsonLdBlocks.push(JSON.parse(m[1]));
      } catch (err) {
        fail(`${rel}: invalid JSON-LD block: ${err instanceof Error ? err.message : String(err)}`);
      }
    }

    // 2d. Guide-specific metadata, JSON-LD, and FAQ parity checks
    if (guideSlug) {
      const ogType = getMetaContent(html, 'property', 'og:type');
      const ogTitle = getMetaContent(html, 'property', 'og:title');
      const ogDesc = getMetaContent(html, 'property', 'og:description');
      const metaDesc = getMetaContent(html, 'name', 'description');
      const titleTag = decodeEntities(html.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? '').trim();

      if (ogType !== 'article') {
        fail(`${rel}: expected og:type="article", got "${ogType}"`);
      }
      if (!ogTitle || ogTitle !== titleTag) {
        fail(`${rel}: og:title ("${ogTitle}") does not match <title> ("${titleTag}")`);
      }
      if (!ogDesc || ogDesc !== metaDesc) {
        fail(`${rel}: og:description ("${ogDesc}") does not match meta description ("${metaDesc}")`);
      }

      const byType = new Map(jsonLdBlocks.map((b) => [b['@type'], b]));
      for (const reqType of ['Article', 'BreadcrumbList', 'FAQPage']) {
        if (!byType.has(reqType)) {
          fail(`${rel}: missing JSON-LD @type "${reqType}"`);
        }
      }

      const articleNode = byType.get('Article');
      if (articleNode) {
        const expectedTitle = `${articleNode.headline} | Trust Issues`;
        if (ogTitle !== expectedTitle) {
          fail(`${rel}: og:title ("${ogTitle}") does not match Article headline ("${expectedTitle}")`);
        }
        if (ogDesc !== articleNode.description) {
          fail(`${rel}: og:description does not match Article description`);
        }
        if (articleNode.url !== `${SITE_URL}${routePath}`) {
          fail(`${rel}: Article.url mismatch ("${articleNode.url}")`);
        }
        if (!/^\d{4}-\d{2}-\d{2}$/.test(String(articleNode.datePublished ?? ''))) {
          fail(`${rel}: Article.datePublished must be ISO YYYY-MM-DD`);
        }
        if (!/^\d{4}-\d{2}-\d{2}$/.test(String(articleNode.dateModified ?? ''))) {
          fail(`${rel}: Article.dateModified must be ISO YYYY-MM-DD`);
        }
      }

      const faqNode = byType.get('FAQPage');
      if (faqNode) {
        const jsonFaqs = Array.isArray(faqNode.mainEntity) ? faqNode.mainEntity : [];
        const visibleFaqs = [];
        for (const d of html.matchAll(/<details\b[^>]*>([\s\S]*?)<\/details>/gi)) {
          const inner = d[1];
          const sum = inner.match(/<summary\b[^>]*>([\s\S]*?)<\/summary>/i)?.[1] ?? '';
          const body = inner.replace(/<summary\b[^>]*>[\s\S]*?<\/summary>/i, '');
          visibleFaqs.push({ q: normalizeText(sum), a: normalizeText(body) });
        }

        if (jsonFaqs.length < 3) {
          fail(`${rel}: expected at least 3 FAQPage entries, found ${jsonFaqs.length}`);
        }
        if (jsonFaqs.length !== visibleFaqs.length) {
          fail(`${rel}: FAQPage count (${jsonFaqs.length}) !== visible <details> count (${visibleFaqs.length})`);
        } else {
          for (let i = 0; i < jsonFaqs.length; i++) {
            const jq = String(jsonFaqs[i]?.name ?? '').replace(/\s+/g, ' ').trim();
            const ja = String(jsonFaqs[i]?.acceptedAnswer?.text ?? '').replace(/\s+/g, ' ').trim();
            if (jq !== visibleFaqs[i].q) {
              fail(`${rel}: FAQ #${i + 1} question mismatch:\n  JSON-LD: ${jq}\n  Visible: ${visibleFaqs[i].q}`);
            }
            if (ja !== visibleFaqs[i].a) {
              fail(`${rel}: FAQ #${i + 1} answer mismatch:\n  JSON-LD: ${ja}\n  Visible: ${visibleFaqs[i].a}`);
            }
          }
        }
      }
    }

    // 2e. No collapsed whitespace around inline <a> or <strong> tags in body HTML
    const bodyHtml = (html.match(/<body\b[^>]*>([\s\S]*)<\/body>/i)?.[1] ?? html)
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
      .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '');

    const whitespaceChecks = [
      { name: 'text immediately before <a>', re: /[a-z]<a\s/gi },
      { name: 'text immediately after </a>', re: /<\/a>[A-Za-z(]/g },
      { name: 'text immediately before <strong>', re: /[a-z]<strong[\s>]/gi },
      { name: 'text immediately after </strong>', re: /<\/strong>[A-Za-z(]/g },
    ];
    for (const check of whitespaceChecks) {
      for (const m of bodyHtml.matchAll(check.re)) {
        const start = Math.max(0, m.index - 20);
        const end = Math.min(bodyHtml.length, m.index + m[0].length + 20);
        fail(`${rel}: collapsed whitespace (${check.name}): "...${bodyHtml.slice(start, end)}..."`);
      }
    }

    // 2f. Internal link trailing slashes and resolution in dist/
    for (const m of bodyHtml.matchAll(/<a\b[^>]*\bhref=(?:"([^"]*)"|'([^']*)')[^>]*>/gi)) {
      const href = decodeEntities(m[1] ?? m[2] ?? '');
      if (!href || href.startsWith('#') || /^(?:https?:|mailto:|tel:)/i.test(href)) continue;
      if (!href.startsWith('/')) {
        fail(`${rel}: relative internal href without leading "/": "${href}"`);
        continue;
      }
      const [pathname] = href.split('#');
      if (!pathname.endsWith('/')) {
        fail(`${rel}: internal link missing trailing slash: "${href}"`);
        continue;
      }
      const targetFile = pathname === '/' ? path.join(DIST, 'index.html') : path.join(DIST, pathname.slice(1), 'index.html');
      if (!(await exists(targetFile))) {
        fail(`${rel}: broken internal link "${href}" (expected ${path.relative(ROOT, targetFile)})`);
      }
    }

    // 2g. Footer includes all 3 guide links
    const footerHtml = html.match(/<footer\b[^>]*>([\s\S]*?)<\/footer>/i)?.[1] ?? '';
    for (const slug of guideSlugs) {
      if (!footerHtml.includes(`href="/${slug}/"`)) {
        fail(`${rel}: footer missing link to /${slug}/`);
      }
    }
  }

  // 3. Verify all 3 guide URLs appear in sitemap
  const distEntries = await readdir(DIST);
  const sitemapFiles = distEntries.filter((f) => /^sitemap-\d+\.xml$/.test(f));
  if (sitemapFiles.length === 0) {
    fail('No sitemap-*.xml found in dist/');
  } else {
    const sitemapText = (
      await Promise.all(sitemapFiles.map((f) => readFile(path.join(DIST, f), 'utf8')))
    ).join('\n');
    for (const slug of guideSlugs) {
      const expectedLoc = `<loc>${SITE_URL}/${slug}/</loc>`;
      if (!sitemapText.includes(expectedLoc)) {
        fail(`Sitemap missing ${expectedLoc}`);
      }
    }
  }
}

if (errors.length > 0) {
  console.error(`check-dist FAILED with ${errors.length} error(s):`);
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log(`check-dist OK: verified ${guideSlugs.length} guides, static routes, JSON-LD, links, whitespace, footer, and sitemap.`);
