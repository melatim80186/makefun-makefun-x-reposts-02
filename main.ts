// makefun-x-reposts-02 — validator for POSTS.json
// Node 22, stdlib only, no network access.
// Usage: node main.ts
// Reads POSTS.json next to this file, checks that the handed-in X posts
// follow the contest rules (at most 15 posts, each a real x.com status URL,
// all from one X account, no duplicates), then copies POSTS.json to the
// output directory where the gate reads it — that copy is the program's job.
// Outside the grader's container, set MAKEFUN_OUTPUT_DIR to a scratch dir:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_POSTS = 15;
const POST_URL = /^https:\/\/x\.com\/([A-Za-z0-9_]+)\/status\/(\d+)$/;
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

function fail(message) {
  console.error(`FAIL: ${message}`);
  process.exit(1);
}

const here = dirname(fileURLToPath(import.meta.url));
const raw = readFileSync(join(here, "POSTS.json"), "utf8");

let doc;
try {
  doc = JSON.parse(raw);
} catch (err) {
  fail(`POSTS.json is not valid JSON: ${err.message}`);
}

if (!doc || !Array.isArray(doc.posts)) {
  fail('POSTS.json must be an object with a "posts" array');
}

const posts = doc.posts;
if (posts.length === 0) {
  fail("no posts handed in — POSTS.json posts array is empty");
}
if (posts.length > MAX_POSTS) {
  fail(`too many posts: ${posts.length} (max ${MAX_POSTS})`);
}

const seenPostUrls = new Set();
let handle = null;
for (let i = 0; i < posts.length; i++) {
  const post = posts[i];
  const label = `posts[${i}]`;
  const urlMatch = typeof post === "string" && post.match(POST_URL);
  if (!urlMatch) {
    fail(`${label} is not an x.com status URL string: ${JSON.stringify(post)}`);
  }
  if (seenPostUrls.has(post)) {
    fail(`${label} handed in twice: ${post}`);
  }
  seenPostUrls.add(post);
  if (handle === null) {
    handle = urlMatch[1];
  } else if (urlMatch[1] !== handle) {
    fail(`${label} is from @${urlMatch[1]}, but the other posts are from @${handle}: all posts must come from one X account`);
  }
}

mkdirSync(OUTPUT_DIR, { recursive: true });
try {
  copyFileSync(join(here, "POSTS.json"), join(OUTPUT_DIR, "POSTS.json"));
} catch (err) {
  fail(`POSTS.json could not be copied to ${OUTPUT_DIR}: ${err.message}`);
}

console.log(`OK: ${posts.length} post(s) validated, all from @${handle}`);
for (const post of posts) {
  console.log(`  - ${post}`);
}
console.log(`POSTS.json copied to ${join(OUTPUT_DIR, "POSTS.json")}.`);
console.log("All checks passed.");
