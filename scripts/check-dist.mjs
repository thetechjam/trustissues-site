// Post-build HTML, JSON-LD, link, and sitemap checks for dist/.
// Run via: npm run check:dist (after npm run build)
import { access, readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const SITE_ORIGIN = 'https://trustissues.thetechjam.com';
const STATIC_ROUTES = new Set(['privacy', 'support', 'terms', '404', 'index']);
const EXPECTED_GUIDE_SLUGS = ['how-to-play-mafia', 'werewolf-rules', 'games-like-mafia'];
const GUIDE_SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const STATIC_PAGE_EXT_RE = /\.(astro|md|mdx|html|ts|js)$/;
const INDEX_PAGE_RE = /^index\.(astro|md|mdx|html|ts|js)$/;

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

function getCanonicals(html) {
  const tags = html.match(/<link\b[^>]*\brel=["']canonical["'][^>]*>/gi) ?? [];
  return tags.map((tag) => {
    const href = tag.match(/\bhref=(?:"([^"]*)"|'([^']*)')/i);
    return href ? decodeEntities(href[1] ?? href[2] ?? '') : null;
  });
}

function isValidIsoCalendarDate(value) {
  if (typeof value !== 'string') return false;
  const m = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return false;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function stripScriptsAndStyles(html) {
  return html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '');
}

function extractIds(html) {
  const ids = new Set();
  const clean = stripScriptsAndStyles(html);
  for (const tagMatch of clean.matchAll(/<[a-zA-Z][a-zA-Z0-9:-]*\b[^>]*>/g)) {
    const idMatch = tagMatch[0].match(/\bid=(?:"([^"]+)"|'([^']+)'|([^\s"'=<>`]+))/i);
    if (idMatch) {
      const id = decodeEntities(idMatch[1] ?? idMatch[2] ?? idMatch[3] ?? '');
      if (id) ids.add(id);
    }
  }
  return ids;
}

async function discoverReservedRoutes(pagesDir) {
  const reserved = new Set(STATIC_ROUTES);
  const entries = await readdir(pagesDir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name.startsWith('[') || entry.name.startsWith('_')) continue;
    if (entry.isFile() && STATIC_PAGE_EXT_RE.test(entry.name)) {
      reserved.add(entry.name.replace(STATIC_PAGE_EXT_RE, ''));
    } else if (entry.isDirectory()) {
      const subEntries = await readdir(path.join(pagesDir, entry.name), { withFileTypes: true });
      const hasIndexRoute = subEntries.some((sub) => sub.isFile() && INDEX_PAGE_RE.test(sub.name));
      if (hasIndexRoute || subEntries.some((sub) => !sub.name.startsWith('_'))) {
        reserved.add(entry.name);
      }
    }
  }
  return reserved;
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

// 1. Verify guide slugs in src/data/guides.ts are valid, unique, and do not collide with static routes.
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

const reservedRoutes = await discoverReservedRoutes(path.join(ROOT, 'src/pages'));

const seenSlugs = new Set();
for (const slug of guideSlugs) {
  if (!GUIDE_SLUG_RE.test(slug)) {
    fail(`Invalid guide slug "${slug}" in src/data/guides.ts (must match ${GUIDE_SLUG_RE})`);
  }
  if (reservedRoutes.has(slug)) {
    fail(`Guide slug "${slug}" collides with a static route in src/pages/`);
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

  // Preload all pages and their element IDs for fragment validation.
  const pages = [];
  const pagesByPath = new Map();
  for (const file of htmlFiles) {
    const rel = path.relative(DIST, file).replace(/\\/g, '/');
    const html = await readFile(file, 'utf8');
    const is404 = rel === '404.html';
    const routePath = is404
      ? '/404.html'
      : rel === 'index.html'
        ? '/'
        : `/${rel.replace(/\/index\.html$/, '/')}`;
    const page = { file, rel, html, is404, routePath, ids: extractIds(html) };
    pages.push(page);
    pagesByPath.set(routePath, page);
  }

  for (const page of pages) {
    const { rel, html, is404, routePath } = page;
    const slugMatch = rel.match(/^([^/]+)\/index\.html$/);
    const guideSlug = slugMatch && guideSlugSet.has(slugMatch[1]) ? slugMatch[1] : null;

    // 2a. Exactly one <h1>
    const h1Matches = html.match(/<h1\b[^>]*>/gi) ?? [];
    if (h1Matches.length !== 1) {
      fail(`${rel}: expected exactly 1 <h1>, found ${h1Matches.length}`);
    }

    // 2b. Canonical uniqueness and trailing slash (exactly 1 on non-404 pages, 0 on 404)
    const canonicals = getCanonicals(html);
    if (is404) {
      if (canonicals.length !== 0) {
        fail(`${rel}: expected 0 canonical tags on 404 page, found ${canonicals.length}`);
      }
    } else {
      const expectedCanonical = `${SITE_ORIGIN}${routePath}`;
      if (canonicals.length !== 1) {
        fail(`${rel}: expected exactly 1 canonical tag, found ${canonicals.length}`);
      } else {
        const canonical = canonicals[0];
        if (canonical !== expectedCanonical) {
          fail(`${rel}: canonical mismatch — expected "${expectedCanonical}", got "${canonical}"`);
        }
        if (!canonical?.endsWith('/')) {
          fail(`${rel}: canonical URL must end with "/": "${canonical}"`);
        }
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
      for (const reqType of ['Organization', 'Article', 'BreadcrumbList', 'FAQPage']) {
        if (!byType.has(reqType)) {
          fail(`${rel}: missing JSON-LD @type "${reqType}"`);
        }
      }

      const orgNode = byType.get('Organization');
      const orgId = typeof orgNode?.['@id'] === 'string' && orgNode['@id'].trim() ? orgNode['@id'] : null;
      if (orgNode && !orgId) {
        fail(`${rel}: Organization JSON-LD missing non-empty "@id"`);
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
        if (articleNode.url !== `${SITE_ORIGIN}${routePath}`) {
          fail(`${rel}: Article.url mismatch ("${articleNode.url}")`);
        }
        if (!isValidIsoCalendarDate(articleNode.datePublished)) {
          fail(`${rel}: Article.datePublished must be a valid ISO calendar date (YYYY-MM-DD), got "${articleNode.datePublished}"`);
        }
        if (!isValidIsoCalendarDate(articleNode.dateModified)) {
          fail(`${rel}: Article.dateModified must be a valid ISO calendar date (YYYY-MM-DD), got "${articleNode.dateModified}"`);
        }
        if (
          isValidIsoCalendarDate(articleNode.datePublished) &&
          isValidIsoCalendarDate(articleNode.dateModified) &&
          articleNode.dateModified < articleNode.datePublished
        ) {
          fail(`${rel}: Article.dateModified ("${articleNode.dateModified}") precedes datePublished ("${articleNode.datePublished}")`);
        }
        const publisherId = articleNode.publisher?.['@id'];
        if (!publisherId || !orgId || publisherId !== orgId) {
          fail(`${rel}: Article.publisher["@id"] ("${publisherId}") does not match Organization["@id"] ("${orgId}")`);
        }
      }

      const breadcrumbNode = byType.get('BreadcrumbList');
      if (breadcrumbNode) {
        const items = breadcrumbNode.itemListElement;
        if (!Array.isArray(items) || items.length < 2) {
          fail(`${rel}: BreadcrumbList.itemListElement must be a non-empty array with at least 2 items`);
        } else {
          for (let i = 0; i < items.length; i++) {
            const item = items[i];
            if (item?.position !== i + 1) {
              fail(`${rel}: BreadcrumbList item #${i + 1} has position=${item?.position}, expected ${i + 1}`);
            }
            if (typeof item?.name !== 'string' || item.name.trim().length === 0) {
              fail(`${rel}: BreadcrumbList item #${i + 1} has empty name`);
            }
            if (typeof item?.item !== 'string' || !item.item.startsWith(`${SITE_ORIGIN}/`) || !item.item.endsWith('/')) {
              fail(`${rel}: BreadcrumbList item #${i + 1} URL must be on ${SITE_ORIGIN} with trailing slash, got "${item?.item}"`);
            }
          }
          if (items[0]?.item !== `${SITE_ORIGIN}/`) {
            fail(`${rel}: BreadcrumbList first item must point to "${SITE_ORIGIN}/", got "${items[0]?.item}"`);
          }
          if (items[items.length - 1]?.item !== `${SITE_ORIGIN}${routePath}`) {
            fail(`${rel}: BreadcrumbList last item must point to "${SITE_ORIGIN}${routePath}", got "${items[items.length - 1]?.item}"`);
          }
        }
      }

      const faqNode = byType.get('FAQPage');
      if (faqNode) {
        const jsonFaqs = Array.isArray(faqNode.mainEntity) ? faqNode.mainEntity : [];
        // Strictly scope FAQ <details> extraction to the #faq section.
        const faqSectionMatch = html.match(/<section\b[^>]*\bid=["']faq["'][^>]*>([\s\S]*?)<\/section>/i);
        if (!faqSectionMatch) {
          fail(`${rel}: missing <section id="faq"> for FAQ parity verification`);
        } else {
          const faqHtml = faqSectionMatch[1];
          const visibleFaqs = [];
          for (const d of faqHtml.matchAll(/<details\b[^>]*>([\s\S]*?)<\/details>/gi)) {
            const inner = d[1];
            const sum = inner.match(/<summary\b[^>]*>([\s\S]*?)<\/summary>/i)?.[1] ?? '';
            const body = inner.replace(/<summary\b[^>]*>[\s\S]*?<\/summary>/i, '');
            visibleFaqs.push({ q: normalizeText(sum), a: normalizeText(body) });
          }

          if (jsonFaqs.length < 3) {
            fail(`${rel}: expected at least 3 FAQPage entries, found ${jsonFaqs.length}`);
          }
          if (jsonFaqs.length !== visibleFaqs.length) {
            fail(`${rel}: FAQPage count (${jsonFaqs.length}) !== visible #faq <details> count (${visibleFaqs.length})`);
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
    }

    // 2e. No collapsed whitespace around inline <a>, <strong>, or <span class="role-..."> tags in body HTML
    const bodyHtml = stripScriptsAndStyles(html.match(/<body\b[^>]*>([\s\S]*)<\/body>/i)?.[1] ?? html);

    const whitespaceChecks = [
      { name: 'text immediately before <a>', re: /[A-Za-z0-9]<a\s/g },
      { name: 'text immediately after </a>', re: /<\/a>[A-Za-z0-9(]/g },
      { name: 'text immediately before <strong>', re: /[A-Za-z0-9]<strong[\s>]/g },
      { name: 'text immediately after </strong>', re: /<\/strong>[A-Za-z0-9(]/g },
      {
        name: 'text immediately before <span class="role-...">',
        re: /[A-Za-z0-9]<span\b[^>]*\bclass=["'][^"']*\brole-[^"']*["'][^>]*>/g,
      },
      {
        name: 'text immediately after <span class="role-...">',
        re: /<span\b[^>]*\bclass=["'][^"']*\brole-[^"']*["'][^>]*>[^<]*<\/span>[A-Za-z0-9(]/g,
      },
    ];
    for (const check of whitespaceChecks) {
      for (const m of bodyHtml.matchAll(check.re)) {
        const start = Math.max(0, m.index - 20);
        const end = Math.min(bodyHtml.length, m.index + m[0].length + 20);
        fail(`${rel}: collapsed whitespace (${check.name}): "...${bodyHtml.slice(start, end)}..."`);
      }
    }

    // 2f. Internal link resolution (via URL), trailing slashes, and #fragment target validation
    for (const m of bodyHtml.matchAll(/<a\b[^>]*\bhref=(?:"([^"]*)"|'([^']*)')[^>]*>/gi)) {
      const href = decodeEntities(m[1] ?? m[2] ?? '').trim();
      if (!href || /^(?:mailto:|tel:|javascript:)/i.test(href)) continue;

      const isSamePageFragment = href.startsWith('#');
      let resolved;
      if (/^https?:/i.test(href)) {
        try {
          resolved = new URL(href);
        } catch {
          fail(`${rel}: invalid URL href "${href}"`);
          continue;
        }
        if (resolved.origin !== SITE_ORIGIN) continue;
      } else if (isSamePageFragment) {
        resolved = new URL(href, `${SITE_ORIGIN}${routePath}`);
      } else if (href.startsWith('/')) {
        resolved = new URL(href, SITE_ORIGIN);
      } else {
        fail(`${rel}: relative internal href without leading "/": "${href}"`);
        continue;
      }

      if (!isSamePageFragment && !resolved.pathname.endsWith('/')) {
        fail(`${rel}: internal link missing trailing slash: "${href}"`);
        continue;
      }

      const targetPage = pagesByPath.get(resolved.pathname);
      if (!targetPage) {
        const targetFile =
          resolved.pathname === '/'
            ? path.join(DIST, 'index.html')
            : path.join(DIST, resolved.pathname.slice(1), 'index.html');
        fail(`${rel}: broken internal link "${href}" (expected ${path.relative(ROOT, targetFile)})`);
        continue;
      }

      if (resolved.hash && resolved.hash.length > 1) {
        let fragment;
        try {
          fragment = decodeURIComponent(resolved.hash.slice(1));
        } catch {
          fragment = resolved.hash.slice(1);
        }
        if (!targetPage.ids.has(fragment)) {
          fail(`${rel}: broken fragment link "${href}" (missing id="${fragment}" on ${resolved.pathname})`);
        }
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

  // 3. Verify dist/sitemap-index.xml references sitemap-0.xml and all guide URLs appear in sitemap.
  const sitemapIndexPath = path.join(DIST, 'sitemap-index.xml');
  if (!(await exists(sitemapIndexPath))) {
    fail('Missing dist/sitemap-index.xml');
  } else {
    const sitemapIndexXml = await readFile(sitemapIndexPath, 'utf8');
    const expectedSitemap0Loc = `<loc>${SITE_ORIGIN}/sitemap-0.xml</loc>`;
    if (!sitemapIndexXml.includes(expectedSitemap0Loc)) {
      fail(`dist/sitemap-index.xml does not reference ${expectedSitemap0Loc}`);
    }

    const indexedSitemaps = [...sitemapIndexXml.matchAll(/<loc>([^<]+)<\/loc>/gi)].map((m) => decodeEntities(m[1].trim()));
    if (indexedSitemaps.length === 0) {
      fail('dist/sitemap-index.xml contains no <loc> sitemap references');
    }

    const sitemapTexts = [];
    for (const loc of indexedSitemaps) {
      let parsed;
      try {
        parsed = new URL(loc);
      } catch {
        fail(`dist/sitemap-index.xml contains invalid URL "${loc}"`);
        continue;
      }
      if (parsed.origin !== SITE_ORIGIN) {
        fail(`dist/sitemap-index.xml references unexpected origin "${loc}"`);
        continue;
      }
      const sitemapFile = path.join(DIST, parsed.pathname.replace(/^\//, ''));
      if (!(await exists(sitemapFile))) {
        fail(`dist/sitemap-index.xml references missing file: ${path.relative(ROOT, sitemapFile)}`);
        continue;
      }
      sitemapTexts.push(await readFile(sitemapFile, 'utf8'));
    }

    const combinedSitemaps = sitemapTexts.join('\n');
    for (const slug of guideSlugs) {
      const expectedLoc = `<loc>${SITE_ORIGIN}/${slug}/</loc>`;
      if (!combinedSitemaps.includes(expectedLoc)) {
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

console.log(
  `check-dist OK: verified ${guideSlugs.length} guides, static routes, canonicals, JSON-LD, FAQ parity, links/fragments, whitespace, footer, and sitemap-index.`,
);
