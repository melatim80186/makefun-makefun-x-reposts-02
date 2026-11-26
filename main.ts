// makefun-x-reposts-02 — validator for POSTS.json
// Node 22, stdlib only, no network access.
// Usage: node main.ts
// Reads POSTS.json next to this file and checks that the handed-in X posts
// follow the contest rules: at most 15 posts, each a real x.com status URL,
// each answering a different @makefunai pool post.

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_POSTS = 15;
const POST_URL = /^https:\/\/x\.com\/[A-Za-z0-9_]+\/status\/(\d+)$/;
const POOL_URL = /^https:\/\/x\.com\/makefunai\/status\/(\d+)$/;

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

const seenPoolPosts = new Set();
const seenPostUrls = new Set();
for (let i = 0; i < posts.length; i++) {
  const post = posts[i];
  const label = `posts[${i}]`;
  if (!post || typeof post !== "object") {
    fail(`${label} must be an object`);
  }
  const urlMatch = typeof post.url === "string" && post.url.match(POST_URL);
  if (!urlMatch) {
    fail(`${label}.url is not an x.com status URL: ${JSON.stringify(post.url)}`);
  }
  if (seenPostUrls.has(post.url)) {
    fail(`${label}.url handed in twice: ${post.url}`);
  }
  seenPostUrls.add(post.url);
  const poolMatch =
    typeof post.poolPost === "string" && post.poolPost.match(POOL_URL);
  if (!poolMatch) {
    fail(
      `${label}.poolPost is not a @makefunai pool status URL: ${JSON.stringify(
        post.poolPost,
      )}`,
    );
  }
  if (seenPoolPosts.has(post.poolPost)) {
    fail(`${label}.poolPost answered twice: ${post.poolPost}`);
  }
  seenPoolPosts.add(post.poolPost);
}

console.log(`OK: ${posts.length} post(s) validated`);
for (const post of posts) {
  console.log(`  - ${post.url} (answers ${post.poolPost})`);
}
console.log("All checks passed.");
