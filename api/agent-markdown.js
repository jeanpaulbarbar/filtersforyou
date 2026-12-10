const fs = require('fs');
const path = require('path');
const HOME = require('./_agent/home.js');

const SITE = 'https://filtersforyou.com.au';

const NOT_FOUND = `# Page not found

There is no page at this address on Filters For You. The link may be wrong, or the page may have moved.

- Homepage: ${SITE}/
- Every page on the site: ${SITE}/sitemap.xml
- A guide to this site for AI assistants: ${SITE}/llms.txt
- Call 0430 546 749 or email info@filtersforyou.com.au
`;

function parseAccept(header) {
  return String(header || '')
    .split(',')
    .map((part) => {
      const [type, ...params] = part.trim().toLowerCase().split(';');
      let q = 1;
      for (const param of params) {
        const [key, value] = param.trim().split('=');
        if (key === 'q') {
          const n = Number(value);
          q = Number.isFinite(n) ? Math.min(Math.max(n, 0), 1) : 0;
        }
      }
      return { type: type.trim(), q };
    })
    .filter((entry) => entry.type);
}

function qualityFor(entries, mime) {
  const [major] = mime.split('/');
  let best = null;
  for (const entry of entries) {
    let rank = 0;
    if (entry.type === mime) rank = 3;
    else if (entry.type === `${major}/*`) rank = 2;
    else if (entry.type === '*/*') rank = 1;
    if (rank && (!best || rank > best.rank)) best = { rank, q: entry.q };
  }
  return best ? best.q : 0;
}

function wantsMarkdown(header) {
  const entries = parseAccept(header);
  if (!entries.some((entry) => entry.type === 'text/markdown')) return false;
  const markdown = qualityFor(entries, 'text/markdown');
  const html = qualityFor(entries, 'text/html');
  return markdown > 0 && markdown >= html;
}

function reviewsLine() {
  try {
    const file = path.join(__dirname, '..', 'data', 'reviews.json');
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    const count = Number(data.count);
    const rating = Number(data.rating);
    if (Number.isInteger(count) && count > 0 && Number.isFinite(rating)) {
      return `Rated ${rating.toFixed(1)} on Google from ${count} Google reviews: ${SITE}/reviews-testimonials`;
    }
  } catch (error) {
    return `Read our Google reviews: ${SITE}/reviews-testimonials`;
  }
  return `Read our Google reviews: ${SITE}/reviews-testimonials`;
}

function homeMarkdown() {
  return HOME.replace('{{REVIEWS}}', reviewsLine());
}

function send(res, status, type, body, extra) {
  res.statusCode = status;
  res.setHeader('Content-Type', type);
  res.setHeader('Vary', 'Accept');
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  for (const [key, value] of Object.entries(extra || {})) res.setHeader(key, value);
  res.end(body);
}

function handler(req, res) {
  const url = new URL(req.url || '/', SITE);
  const page = url.searchParams.get('page');
  const markdown = wantsMarkdown(req.headers && req.headers.accept);
  const head = req.method === 'HEAD';

  if (page === 'home') {
    const body = homeMarkdown();
    return send(res, 200, 'text/markdown; charset=utf-8', head ? '' : body, {
      Link: `<${SITE}/>; rel="canonical", <${SITE}/llms.txt>; rel="describedby"`,
    });
  }

  if (markdown) {
    return send(res, 404, 'text/markdown; charset=utf-8', head ? '' : NOT_FOUND, {
      'Cache-Control': 'no-store',
    });
  }
  return send(res, 404, 'text/plain; charset=utf-8', head ? '' : 'The page could not be found.\n', {
    'Cache-Control': 'no-store',
  });
}

module.exports = handler;
module.exports.wantsMarkdown = wantsMarkdown;
module.exports.homeMarkdown = homeMarkdown;
module.exports.NOT_FOUND = NOT_FOUND;
