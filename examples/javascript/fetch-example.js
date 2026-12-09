#!/usr/bin/env node
/**
 * Verbum Vietnam API — JavaScript example (native fetch, async/await)
 *
 * Runs on Node 18+ (global fetch) or in the browser.
 *
 * Usage:
 *   node examples/javascript/fetch-example.js
 *
 * Configuration (optional):
 *   API_BASE_URL="https://verbum-vi-api.vercel.app/api/v1" node examples/javascript/fetch-example.js
 *
 * Notes:
 *   - Public, keyless API. No Authorization header is required.
 *   - Rate limits: 30 req/min overall, 15 req/min for /random and /search.
 */

// In Node, read the optional base URL from the environment; in the browser it
// falls back to the public Base URL.
const BASE_URL =
  (typeof process !== "undefined" && process.env && process.env.API_BASE_URL) ||
  "https://verbum-vi-api.vercel.app/api/v1";

/**
 * GET a path from the API and return parsed JSON.
 * Throws a descriptive Error on non-2xx responses.
 *
 * @param {string} path - e.g. "/books/JHN/chapters/3/verses/16"
 * @returns {Promise<any>}
 */
async function apiGet(path) {
  const url = `${BASE_URL}${path}`;
  const res = await fetch(url, {
    headers: { Accept: "application/json" },
  });

  if (!res.ok) {
    // The API returns { error: "..." } for 4xx/5xx responses.
    let message = res.statusText;
    try {
      const body = await res.json();
      if (body && body.error) message = body.error;
    } catch {
      /* response was not JSON — keep the status text */
    }
    throw new Error(`GET ${path} failed: ${res.status} ${message}`);
  }

  return res.json();
}

async function main() {
  console.log(`Base URL: ${BASE_URL}\n`);

  // 1. List the New Testament books
  const books = await apiGet("/books?testament=NT");
  console.log(`New Testament books: ${books.total}`);
  console.log(`  First: ${books.data[0].code} — ${books.data[0].name}\n`);

  // 2. Book metadata
  const book = await apiGet("/books/JHN");
  console.log(`Book: ${book.data.name} (${book.data.total_chapters} chapters)\n`);

  // 3. A single verse — John 3:16
  const verse = await apiGet("/books/JHN/chapters/3/verses/16");
  const v = verse.data.verses[0];
  console.log(`${verse.data.book_name} ${verse.data.chapter}:${v.verse}`);
  console.log(`  ${v.text}\n`);

  // 4. A verse range — John 3:16-18
  const range = await apiGet("/books/JHN/chapters/3/verses/16-18");
  console.log(`Range 3:16-18 returned ${range.data.total_verses} verses\n`);

  // 5. Accent-free search
  const search = await apiGet("/search?q=yeu%20thuong&page=1&limit=3");
  console.log(`Search "yeu thuong": ${search.total} matches`);
  for (const r of search.results) {
    console.log(`  ${r.book_code} ${r.chapter}:${r.verse}`);
  }
  console.log();

  // 6. A random verse
  const random = await apiGet("/random");
  const rv = random.data;
  console.log(`Random: ${rv.book_name} ${rv.chapter}:${rv.verse}`);
  console.log(`  ${rv.text}`);
}

main().catch((err) => {
  console.error(`\nError: ${err.message}`);
  process.exit(1);
});
