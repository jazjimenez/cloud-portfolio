import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/index.js";

function createMockEnv(initialFiles = {}, initialCount = 0) {
  let count = initialCount;
  const files = new Map(Object.entries(initialFiles));

  return {
    SITE_BUCKET: {
      async get(key) {
        const entry = files.get(key);
        if (!entry) return null;
        return {
          body: entry.body,
          httpEtag: entry.etag || `"etag-${key}"`,
          httpMetadata: entry.contentType ? { contentType: entry.contentType } : {},
        };
      },
    },
    VISITS_DB: {
      prepare(sql) {
        return {
          bind() {
            return {
              async first() {
                if (sql.includes("ON CONFLICT")) {
                  count += 1;
                  return { count };
                }
                return { count };
              },
            };
          },
        };
      },
    },
  };
}

const mockCtx = { waitUntil() {} };

test("GET /api/health returns ok", async () => {
  const env = createMockEnv();
  const res = await worker.fetch(new Request("https://resume.workers.dev/api/health"), env, mockCtx);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.deepEqual(body, { status: "ok", service: "cloud-resume" });
});

test("GET and POST /api/visits read and atomically increment counter", async () => {
  const env = createMockEnv({}, 41);

  const read1 = await worker.fetch(new Request("https://resume.workers.dev/api/visits"), env, mockCtx);
  assert.equal(read1.status, 200);
  assert.equal((await read1.json()).count, 41);
  assert.equal(read1.headers.get("Cache-Control"), "no-store");

  const inc = await worker.fetch(
    new Request("https://resume.workers.dev/api/visits", { method: "POST" }),
    env,
    mockCtx
  );
  assert.equal(inc.status, 200);
  assert.equal((await inc.json()).count, 42);

  const read2 = await worker.fetch(new Request("https://resume.workers.dev/api/visits"), env, mockCtx);
  assert.equal((await read2.json()).count, 42);
});

test("GET /api/badge.svg renders SVG containing visit count", async () => {
  const env = createMockEnv({}, 128);
  const res = await worker.fetch(new Request("https://resume.workers.dev/api/badge.svg"), env, mockCtx);
  assert.equal(res.status, 200);
  assert.match(res.headers.get("Content-Type"), /image\/svg\+xml/);
  const svg = await res.text();
  assert.match(svg, /128/);
});

test("GET / serves index.html from R2 with security and cache headers", async () => {
  const env = createMockEnv({
    "index.html": { body: "<h1>Hello Resume</h1>", contentType: "text/html; charset=utf-8" },
  });

  const res = await worker.fetch(new Request("https://resume.workers.dev/"), env, mockCtx);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("Content-Type"), "text/html; charset=utf-8");
  assert.equal(res.headers.get("X-Content-Type-Options"), "nosniff");
  assert.equal(await res.text(), "<h1>Hello Resume</h1>");
});

test("Conditional GET with matching If-None-Match returns 304", async () => {
  const env = createMockEnv({
    "styles.css": { body: "body{}", etag: '"v1-css"' },
  });

  const res = await worker.fetch(
    new Request("https://resume.workers.dev/styles.css", {
      headers: { "If-None-Match": '"v1-css"' },
    }),
    env,
    mockCtx
  );
  assert.equal(res.status, 304);
});

test("Invalid paths return 400 and missing object returns 404", async () => {
  const env = createMockEnv({});

  const malformed = await worker.fetch(
    new Request("https://resume.workers.dev/%E0%A4%A"),
    env,
    mockCtx
  );
  assert.equal(malformed.status, 400);

  const traversal = await worker.fetch(
    new Request("https://resume.workers.dev/foo%5c..%5csecret"),
    env,
    mockCtx
  );
  assert.equal(traversal.status, 400);

  const missing = await worker.fetch(
    new Request("https://resume.workers.dev/nope.png"),
    env,
    mockCtx
  );
  assert.equal(missing.status, 404);
});
