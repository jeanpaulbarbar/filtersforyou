// Agent readiness tests for filtersforyou.com.au.
//
//   node tools/agent_ready_test.mjs                 local checks only
//   node tools/agent_ready_test.mjs https://host    local checks, then the live checks against host
//
// Covers: Markdown negotiation on the homepage, the Markdown 404 for agents, /index.md,
// llms.txt shape and its when-to-use section, the homepage JSON-LD keywords, and that
// normal HTML visitors and existing pages are untouched.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const handler = require(join(ROOT, 'api', 'agent-markdown.js'));
const HOME_SOURCE = require(join(ROOT, 'api', '_agent', 'home.js'));

let failures = 0;
let passes = 0;
async function test(name, fn) {
  try {
    await fn();
    passes += 1;
    console.log(`  ok   ${name}`);
  } catch (error) {
    failures += 1;
    console.log(`  FAIL ${name}\n       ${String(error.message).split('\n').join('\n       ')}`);
  }
}

function call(url, accept, method = 'GET') {
  const headers = {};
  let body = '';
  const res = {
    statusCode: 200,
    setHeader(key, value) { headers[key.toLowerCase()] = value; },
    end(chunk) { body = chunk || ''; },
  };
  handler({ url, method, headers: accept === undefined ? {} : { accept } }, res);
  return { status: res.statusCode, headers, body };
}

console.log('Local checks');

await test('Accept parsing follows the q-value rules', () => {
  const yes = ['text/markdown', 'text/markdown, text/html, */*', 'text/markdown;q=1', 'text/html;q=0.5, text/markdown', 'text/markdown, */*'];
  const no = ['', '*/*', 'text/html', 'text/*', 'text/markdown;q=0', 'text/html, text/markdown;q=0.5', 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'];
  for (const header of yes) assert.equal(handler.wantsMarkdown(header), true, `should want Markdown: "${header}"`);
  for (const header of no) assert.equal(handler.wantsMarkdown(header), false, `should not want Markdown: "${header}"`);
});

await test('Homepage Markdown: 200, text/markdown, Vary Accept, canonical link', () => {
  const r = call('/api/agent-markdown?page=home', 'text/markdown');
  assert.equal(r.status, 200);
  assert.equal(r.headers['content-type'], 'text/markdown; charset=utf-8');
  assert.equal(r.headers.vary, 'Accept');
  assert.match(r.headers.link, /rel="canonical"/);
  assert.match(r.body, /^# Filters For You/);
  assert.ok(r.body.length > 2000, 'body is too short');
});

await test('Homepage Markdown carries the live review count, no placeholder left', () => {
  const reviews = JSON.parse(readFileSync(join(ROOT, 'data', 'reviews.json'), 'utf8'));
  const r = call('/api/agent-markdown?page=home', 'text/markdown');
  assert.ok(!r.body.includes('{{'), 'placeholder left in the body');
  assert.ok(r.body.includes(`from ${reviews.count} Google reviews`), 'review count missing');
});

await test('HEAD on the homepage Markdown sends headers and no body', () => {
  const r = call('/api/agent-markdown?page=home', 'text/markdown', 'HEAD');
  assert.equal(r.status, 200);
  assert.equal(r.body, '');
});

await test('Missing page for an agent: 404, Markdown body over 20 characters, links llms.txt', () => {
  const r = call('/api/agent-markdown', 'text/markdown');
  assert.equal(r.status, 404);
  assert.equal(r.headers['content-type'], 'text/markdown; charset=utf-8');
  assert.equal(r.headers.vary, 'Accept');
  assert.ok(r.body.length >= 20);
  assert.match(r.body, /https:\/\/filtersforyou\.com\.au\/llms\.txt/);
  assert.match(r.body, /sitemap\.xml/);
});

await test('Missing page when HTML is preferred: plain 404, no Markdown', () => {
  const r = call('/api/agent-markdown', 'text/html, text/markdown;q=0.5');
  assert.equal(r.status, 404);
  assert.match(r.headers['content-type'], /^text\/plain/);
});

await test('Homepage Markdown source has no template traps and no dashes in the copy', () => {
  assert.ok(!HOME_SOURCE.includes('${'), 'contains ${');
  assert.ok(!/[—–]/.test(HOME_SOURCE), 'contains an em or en dash');
  assert.ok(!/\s-\s/.test(HOME_SOURCE.replace(/^- /gm, '')), 'contains a spaced hyphen used as a dash');
});

await test('Homepage Markdown prices match the homepage', () => {
  const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
  for (const price of ['$760', '$1,090', '$1,490', '$1,990', '$4,499', '$5,899', '$380', '$550', '$650', '$700', '$1,150', '$1,250']) {
    assert.ok(HOME_SOURCE.includes(price), `${price} missing from the Markdown`);
    assert.ok(html.includes(price), `${price} not on the homepage any more`);
  }
});

const vercel = JSON.parse(readFileSync(join(ROOT, 'vercel.json'), 'utf8'));

await test('vercel.json: homepage redirect only for agents that ask for Markdown first', () => {
  const rule = vercel.redirects.find((r) => r.source === '/' && r.has);
  assert.ok(rule, 'no homepage redirect');
  assert.equal(rule.destination, '/index.md');
  assert.equal(rule.permanent, false);
  const re = new RegExp(rule.has[0].value);
  for (const h of ['text/markdown', 'text/markdown, text/html, */*', 'text/markdown;q=1, text/html']) assert.ok(re.test(h), `should redirect: "${h}"`);
  for (const h of ['text/html', 'text/html, text/markdown', 'text/markdown;q=0.5, text/html', '*/*', 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8']) assert.ok(!re.test(h), `should not redirect: "${h}"`);
});

await test('vercel.json: /index.md and the Markdown 404 rewrite, the catch-all last', () => {
  const md = vercel.rewrites.find((r) => r.source === '/index.md');
  assert.equal(md && md.destination, '/api/agent-markdown?page=home');
  const last = vercel.rewrites[vercel.rewrites.length - 1];
  assert.equal(last.source, '/:path*');
  assert.equal(last.destination, '/api/agent-markdown');
  assert.ok(new RegExp(last.has[0].value).test('text/markdown'));
  assert.ok(!new RegExp(last.has[0].value).test('text/html'));
});

await test('vercel.json: Vary Accept on the homepage', () => {
  const rule = vercel.headers.find((r) => r.source === '/');
  assert.ok(rule && rule.headers.some((h) => h.key === 'Vary' && h.value === 'Accept'));
});

const llms = readFileSync(join(ROOT, 'llms.txt'), 'utf8');

await test('llms.txt: one H1, then a blockquote summary', () => {
  const lines = llms.split('\n');
  assert.equal(lines[0], '# Filters For You');
  assert.equal(lines.filter((l) => /^# /.test(l)).length, 1, 'more than one H1');
  const next = lines.slice(1).find((l) => l.trim());
  assert.match(next, /^> /);
});

await test('llms.txt: when-to-use section with how to reach us', () => {
  const start = llms.indexOf('## When to use Filters For You');
  assert.ok(start > 0, 'section missing');
  const section = llms.slice(start, llms.indexOf('\n## ', start + 5));
  for (const needle of ['0430 546 749', 'https://filtersforyou.com.au/contact', 'info@filtersforyou.com.au', 'installed']) {
    assert.ok(section.includes(needle), `missing ${needle}`);
  }
  assert.ok(section.split('\n').filter((l) => l.startsWith('- ')).length >= 8, 'too few use cases');
});

await test('llms.txt: no hardcoded review count', () => {
  assert.ok(!/\d+ Google reviews/.test(llms));
});

await test('Homepage JSON-LD parses and carries keywords that appear on the page', () => {
  const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  assert.ok(blocks.length > 0);
  const graph = blocks.flatMap((m) => JSON.parse(m[1])['@graph'] || []);
  const business = graph.find((n) => n['@id'] === 'https://filtersforyou.com.au/#business');
  assert.ok(business && business.keywords, 'no keywords on the business');
  const visible = html.replace(/<(script|style|svg)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').toLowerCase();
  for (const term of business.keywords.split(',').map((t) => t.trim())) {
    assert.ok(visible.includes(term.toLowerCase()), `"${term}" is not in the visible page text`);
  }
});

const base = process.argv[2];
if (base) {
  console.log(`\nLive checks against ${base}`);
  const probe = `/__agent-404-probe-${Date.now().toString(36)}`;
  const get = (path, accept, init = {}) => fetch(new URL(path, base), { headers: accept ? { accept } : {}, redirect: 'follow', ...init });

  await test('GET / as text/markdown: final 200 Markdown with Vary Accept', async () => {
    const r = await get('/', 'text/markdown');
    const body = await r.text();
    assert.equal(r.status, 200);
    assert.match(r.headers.get('content-type'), /^text\/markdown/);
    assert.match(r.headers.get('vary') || '', /accept/i);
    assert.match(body, /^# Filters For You/);
  });

  await test('GET / as "text/markdown, text/html, */*": Markdown', async () => {
    const r = await get('/', 'text/markdown, text/html, */*');
    await r.text();
    assert.match(r.headers.get('content-type'), /^text\/markdown/);
  });

  await test('GET / redirect hop is temporary and never cached', async () => {
    const r = await get('/', 'text/markdown', { redirect: 'manual' });
    assert.equal(r.status, 307);
    assert.equal(r.headers.get('location'), '/index.md');
    assert.match(r.headers.get('cache-control') || '', /max-age=0/);
  });

  await test('GET / as text/html: the normal homepage, with Vary Accept', async () => {
    const r = await get('/', 'text/html');
    const body = await r.text();
    assert.equal(r.status, 200);
    assert.match(r.headers.get('content-type'), /^text\/html/);
    assert.match(r.headers.get('vary') || '', /accept/i);
    assert.match(body, /<!DOCTYPE html>/i);
  });

  await test('GET / as a browser: the normal homepage', async () => {
    const r = await get('/', 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8');
    await r.text();
    assert.equal(r.status, 200);
    assert.match(r.headers.get('content-type'), /^text\/html/);
  });

  await test('GET / with no Accept header: the normal homepage', async () => {
    const r = await get('/');
    await r.text();
    assert.match(r.headers.get('content-type'), /^text\/html/);
  });

  await test('GET /index.md: 200 Markdown', async () => {
    const r = await get('/index.md');
    const body = await r.text();
    assert.equal(r.status, 200);
    assert.match(r.headers.get('content-type'), /^text\/markdown/);
    assert.match(body, /^# Filters For You/);
  });

  await test('Missing page as text/markdown: 404 Markdown linking llms.txt', async () => {
    const r = await get(probe, 'text/markdown');
    const body = await r.text();
    assert.equal(r.status, 404);
    assert.match(r.headers.get('content-type'), /^text\/markdown/);
    assert.ok(body.length >= 20);
    assert.match(body, /llms\.txt/);
  });

  await test('Missing page as text/html: still a 404, not Markdown', async () => {
    const r = await get(probe, 'text/html');
    await r.text();
    assert.equal(r.status, 404);
    assert.doesNotMatch(r.headers.get('content-type') || '', /markdown/);
  });

  for (const path of ['/about', '/summer-offer', '/reverse-osmosis-water-filter-sydney', '/llms.txt', '/sitemap.xml', '/robots.txt']) {
    await test(`Existing ${path} is untouched for an agent asking for Markdown`, async () => {
      const r = await get(path, 'text/markdown, text/html, */*');
      await r.text();
      assert.equal(r.status, 200);
      assert.doesNotMatch(r.headers.get('content-type') || '', /markdown/);
    });
  }

  await test('llms.txt live: starts with the H1 and has the when-to-use section', async () => {
    const r = await get('/llms.txt');
    const body = await r.text();
    assert.match(body, /^# Filters For You\n/);
    assert.match(body, /## When to use Filters For You/);
  });

  await test('Old redirects still work for an agent asking for Markdown', async () => {
    const r = await get('/pure-home', 'text/markdown', { redirect: 'manual' });
    assert.ok([301, 308].includes(r.status), `status ${r.status}`);
  });
}

console.log(`\n${passes} passed, ${failures} failed`);
process.exit(failures ? 1 : 0);
