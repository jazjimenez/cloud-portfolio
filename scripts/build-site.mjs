import { mkdir, readFile, rm, writeFile, copyFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SITE_DIR = path.join(ROOT, "site");
const DIST_DIR = path.join(ROOT, "dist");

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function renderHtml(profile) {
  const linksHtml = profile.links
    .map(
      (link) =>
        `<a href="${escapeHtml(link.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(link.label)} ↗</a>`
    )
    .join("\n        ");

  const highlightsHtml = profile.highlights
    .map(
      (item) => `
      <article class="card">
        <div class="stat-label">${escapeHtml(item.label)}</div>
        <div class="stat-value">${escapeHtml(item.value)}</div>
        <div class="stat-sub">${escapeHtml(item.sub)}</div>
      </article>`
    )
    .join("");

  const workHtml = profile.work
    .map((item) => {
      const chips = item.stack
        .map((tech) => `<span class="chip">${escapeHtml(tech)}</span>`)
        .join("");
      const links = [
        item.repo
          ? `<a href="${escapeHtml(item.repo)}" target="_blank" rel="noopener noreferrer">Repository ↗</a>`
          : "",
        item.demo
          ? `<a href="${escapeHtml(item.demo)}" target="_blank" rel="noopener noreferrer">Live demo ↗</a>`
          : "",
      ]
        .filter(Boolean)
        .join("");

      return `
      <article class="card work-card">
        <div class="work-head">
          <h3>${escapeHtml(item.name)}</h3>
        </div>
        <div class="work-kind">${escapeHtml(item.kind)}</div>
        <p>${escapeHtml(item.what)}</p>
        <p class="work-mine"><strong>Contribution:</strong> ${escapeHtml(item.mine)}</p>
        ${links ? `<div class="work-links">${links}</div>` : ""}
        <div class="chips">${chips}</div>
      </article>`;
    })
    .join("");

  const skillsHtml = profile.skills
    .map((group) => {
      const chips = group.items
        .map((skill) => `<span class="chip">${escapeHtml(skill)}</span>`)
        .join("");
      return `
      <article class="card skill-group">
        <h3>${escapeHtml(group.group)}</h3>
        <div class="chips">${chips}</div>
      </article>`;
    })
    .join("");

  const leadershipHtml = profile.leadership
    .map(
      (item) =>
        `<li><strong>${escapeHtml(item.role)}</strong>, ${escapeHtml(item.org)} — ${escapeHtml(item.details)}</li>`
    )
    .join("\n          ");

  const buildDate = new Date().toISOString().slice(0, 10);

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(profile.name)} — Serverless Resume</title>
  <meta name="description" content="${escapeHtml(profile.role)} — ${escapeHtml(profile.tagline)}">
  <link rel="stylesheet" href="/styles.css">
</head>
<body>
  <main class="page">
    <div class="topbar">
      <div class="visitor-pill" aria-live="polite">
        <span class="visitor-dot" aria-hidden="true"></span>
        <span>Visits:</span>
        <strong id="visitor-count">…</strong>
      </div>
      <div class="actions">
        <button class="btn" id="theme-toggle" type="button">Dark mode</button>
        <button class="btn" id="print-resume" type="button">Print / PDF</button>
      </div>
    </div>

    <header class="hero">
      <p class="hero-eyebrow">${escapeHtml(profile.location)} · ${escapeHtml(profile.education.institution)} (${escapeHtml(profile.education.graduation)})</p>
      <h1>${escapeHtml(profile.name)}</h1>
      <p class="hero-role">${escapeHtml(profile.role)}</p>
      <p class="hero-tagline">${escapeHtml(profile.tagline)}</p>
      <div class="hero-meta">
        <span>${escapeHtml(profile.education.degree)}</span>
        <span>·</span>
        <span>${escapeHtml(profile.certifications.join(" · "))}</span>
      </div>
      <nav class="hero-links" aria-label="Profile links">
        ${linksHtml}
      </nav>
    </header>

    <div class="grid-3">${highlightsHtml}
    </div>

    <section aria-labelledby="work-heading">
      <h2 id="work-heading">Selected Work</h2>
      <div class="work-grid">${workHtml}
      </div>
    </section>

    <section aria-labelledby="skills-heading">
      <h2 id="skills-heading">Technical Toolkit</h2>
      <div class="skills-grid">${skillsHtml}
      </div>
    </section>

    <section aria-labelledby="leadership-heading">
      <h2 id="leadership-heading">Beyond Code</h2>
      <div class="card list-card">
        <ul>
          ${leadershipHtml}
        </ul>
      </div>
    </section>

    <section aria-labelledby="contact-heading">
      <h2 id="contact-heading">Let's Talk</h2>
      <div class="card">
        <p style="margin: 0 0 1rem;">${escapeHtml(profile.cta)}</p>
        <nav class="hero-links" aria-label="Contact links">
          ${linksHtml}
        </nav>
      </div>
    </section>

    <footer class="footer">
      <span>Cloudflare R2 + Edge Cache + Worker + D1 · Terraform + GitHub Actions</span>
      <span>Built ${escapeHtml(buildDate)}</span>
    </footer>
  </main>

  <script type="module" src="/app.js"></script>
</body>
</html>
`;
}

async function main() {
  const raw = await readFile(path.join(SITE_DIR, "profile.json"), "utf8");
  const profile = JSON.parse(raw);

  await rm(DIST_DIR, { recursive: true, force: true });
  await mkdir(DIST_DIR, { recursive: true });

  await Promise.all([
    writeFile(path.join(DIST_DIR, "index.html"), renderHtml(profile), "utf8"),
    copyFile(path.join(SITE_DIR, "styles.css"), path.join(DIST_DIR, "styles.css")),
    copyFile(path.join(SITE_DIR, "app.js"), path.join(DIST_DIR, "app.js")),
    writeFile(
      path.join(DIST_DIR, "robots.txt"),
      "User-agent: *\nAllow: /\n",
      "utf8"
    ),
  ]);

  console.log(`Built static resume into ${DIST_DIR}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
