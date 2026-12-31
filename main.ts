// Boost make.fun's newest posts on X — entry program.
//
// The entry itself is the list of X posts in POSTS.json at the repository
// root: up to four quote posts, each tied to a different @makefunai pool
// post. This program validates that list's shape and copies it byte for
// byte into the output directory the grader names, nothing more. Nothing
// it writes is scored; the house reads POSTS.json from the repository and
// the posts themselves from X.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const POST_URL = /^https:\/\/(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\/([A-Za-z0-9_]{1,15})\/status\/(\d+)$/;

function fail(message) {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

function postsPath() {
  const botDir = process.env.MAKEFUN_BOT_DIR;
  if (botDir) {
    const candidate = join(botDir, "POSTS.json");
    if (existsSync(candidate)) return candidate;
  }
  const besideScript = join(dirname(fileURLToPath(import.meta.url)), "POSTS.json");
  if (existsSync(besideScript)) return besideScript;
  return join(process.cwd(), "POSTS.json");
}

function validate(raw) {
  let data;
  try {
    data = JSON.parse(raw.toString("utf8"));
  } catch {
    fail("POSTS.json is not valid JSON");
  }
  if (data === null || typeof data !== "object" || Array.isArray(data)) {
    fail('POSTS.json must be an object like {"posts": [url, ...]}');
  }
  const posts = data.posts;
  if (!Array.isArray(posts) || posts.length < 1 || posts.length > 4) {
    fail("POSTS.json posts must be a list of 1 to 4 post addresses");
  }
  const seen = new Set();
  let handle = null;
  for (const post of posts) {
    if (typeof post !== "string") {
      fail("every item of posts must be a string naming a post");
    }
    const match = POST_URL.exec(post);
    if (!match) {
      fail(`not an X post address: ${post}`);
    }
    if (handle === null) {
      handle = match[1].toLowerCase();
    } else if (match[1].toLowerCase() !== handle) {
      fail("all posts must come from one X account");
    }
    if (seen.has(match[2])) {
      fail(`duplicate post in list: ${post}`);
    }
    seen.add(match[2]);
  }
  return posts;
}

const source = postsPath();
if (!existsSync(source)) {
  fail(`POSTS.json not found (looked at ${source})`);
}
const raw = readFileSync(source);
validate(raw);

const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
if (!existsSync(outputDir)) {
  mkdirSync(outputDir, { recursive: true });
}
const destination = join(outputDir, "POSTS.json");
writeFileSync(destination, raw);

// Read-back self-check: the file the grader sees must be the exact bytes
// that were validated, and must still parse as the same post list.
const written = readFileSync(destination);
if (!written.equals(raw)) {
  fail("written POSTS.json differs from the validated bytes");
}
const reread = validate(written);
if (reread.length !== validate(raw).length) {
  fail("written POSTS.json does not hold the same number of posts");
}
