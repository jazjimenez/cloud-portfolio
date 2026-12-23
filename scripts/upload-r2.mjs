import { readdir } from "node:fs/promises";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DIST_DIR = path.join(ROOT, "dist");

const CONTENT_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
};

async function walk(dir, base = dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await walk(full, base)));
    } else if (entry.isFile()) {
      const key = path.relative(base, full).split(path.sep).join("/");
      files.push({ full, key });
    }
  }
  return files;
}

async function main() {
  const bucket = process.env.R2_BUCKET_NAME;
  if (!bucket) {
    throw new Error("R2_BUCKET_NAME environment variable is required.");
  }

  const files = await walk(DIST_DIR);
  if (files.length === 0) {
    throw new Error(`No files found in ${DIST_DIR}. Run npm run build first.`);
  }

  const npxCmd = process.platform === "win32" ? "npx.cmd" : "npx";
  for (const { full, key } of files) {
    const ext = path.extname(key).toLowerCase();
    const contentType = CONTENT_TYPES[ext] || "application/octet-stream";
    console.log(`Uploading ${key} -> r2://${bucket}/${key} (${contentType})`);
    execFileSync(
      npxCmd,
      [
        "wrangler",
        "r2",
        "object",
        "put",
        `${bucket}/${key}`,
        "--file",
        full,
        "--content-type",
        contentType,
        "--remote",
      ],
      { stdio: "inherit", cwd: ROOT }
    );
  }

  console.log(`Uploaded ${files.length} files to R2 bucket "${bucket}".`);
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
