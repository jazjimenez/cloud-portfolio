# Serverless Resume Site (Cloudflare + Terraform + GitHub Actions)

A **$0/month** serverless resume site built with:

- **Object Storage + Edge CDN:** Static site built from [site/profile.json](site/profile.json), uploaded to **Cloudflare R2**, and served globally through **Cloudflare Edge Cache** (`caches.default`) with `ETag` / `304` support.
- **Serverless Visitor Counter:** **Cloudflare Worker** (`GET`/`POST /api/visits`, `GET /api/badge.svg`, `GET /api/health`) backed by **Cloudflare D1** (serverless SQLite) with atomic increments.
- **Infrastructure as Code:** **Terraform** (`cloudflare/cloudflare ~> 5.0`) managing the R2 bucket, D1 database, Worker script + bindings, `*.workers.dev` subdomain, optional custom domain, and R2-backed remote state.
- **CI/CD:** **GitHub Actions** running Worker unit tests, static build verification, `terraform fmt/validate/plan/apply`, D1 SQL migrations, R2 static uploads, and post-deploy smoke tests.

## Architecture

```mermaid
flowchart LR
    U[Visitor Browser] -->|HTTPS| W[Cloudflare Worker + Edge Cache]
    W -->|Static HTML / CSS / JS| R2[(Cloudflare R2 Bucket)]
    W -->|GET / POST /api/visits| D1[(Cloudflare D1 SQLite)]
    GH[GitHub Actions CI/CD] -->|Terraform Apply| CF[Cloudflare API]
    GH -->|D1 Migrations & R2 Upload| R2
    GH -->|D1 Migrations| D1
```

## Project Layout

```text
.
├── .github/workflows/
│   ├── ci.yml                  # PR tests, build check, terraform fmt & validate
│   └── deploy.yml              # Main branch Terraform apply, D1 migrate, R2 upload, smoke test
├── infra/
│   ├── versions.tf             # Terraform >= 1.6, Cloudflare provider v5, R2 S3 remote state
│   ├── variables.tf            # Inputs (account ID, project name, optional custom domain)
│   ├── main.tf                 # R2 bucket, D1 database, Worker + bindings, subdomain
│   ├── outputs.tf              # Bucket name, D1 UUID/name, Worker name
│   ├── terraform.tfvars.example
│   └── backend.hcl.example
├── scripts/
│   ├── build-site.mjs          # Generates dist/ from site/profile.json
│   └── upload-r2.mjs           # Uploads dist/ to R2 with Content-Type headers
├── site/
│   ├── profile.json            # Single source of truth for resume content
│   ├── styles.css              # Light/dark halftone theme + print-to-PDF styles
│   └── app.js                  # Theme toggle, print button, /api/visits client
└── worker/
    ├── src/index.js            # Cloudflare Worker (R2 + Edge Cache + D1 visitor API + SVG badge)
    ├── migrations/0001_init.sql
    ├── test/worker.test.mjs    # Zero-dependency Node tests
    └── wrangler.toml           # Local dev configuration
```

## Local Development

```bash
# Install wrangler (optional — only needed for local Worker dev / remote uploads)
npm install

# Run Worker unit tests (zero dependencies)
npm test

# Build static site into dist/
npm run build

# Run locally with Wrangler (requires npm install)
npm run dev:site
```

## First-Time Deployment Setup (Cloudflare + GitHub Actions)

### 1. Enable R2 and create a Terraform state bucket (one-time)
1. In the Cloudflare Dashboard, enable **R2** (free tier includes 10 GB storage, 10M reads/mo, \$0 egress; requires a payment method on file).
2. Create one R2 bucket for Terraform state, e.g. `jazjimenez-tfstate`.
3. Under **R2 → Manage R2 API Tokens**, create an S3-compatible token with **Object Read & Write** access to `jazjimenez-tfstate` and note:
   - `R2_ACCESS_KEY_ID`
   - `R2_SECRET_ACCESS_KEY`

### 2. Create a Cloudflare API Token
Under **My Profile → API Tokens → Create Custom Token**, grant **Account** permissions:
- **Workers Scripts:** Edit
- **Workers R2 Storage:** Edit
- **D1:** Edit
- *(Optional, only if adding a custom domain later)* **Zone → Workers Routes:** Edit

### 3. Add GitHub Repository Secrets & Variables
In your GitHub repo (**Settings → Secrets and variables → Actions**):

**Secrets:**
- `CLOUDFLARE_ACCOUNT_ID` — your Cloudflare Account ID
- `CLOUDFLARE_API_TOKEN` — the API token from step 2
- `R2_ACCESS_KEY_ID` — R2 S3 token access key ID (for Terraform state)
- `R2_SECRET_ACCESS_KEY` — R2 S3 token secret access key (for Terraform state)

**Variables:**
- `TF_STATE_BUCKET` — `jazjimenez-tfstate`
- `SITE_URL` *(optional, add after first deploy)* — e.g. `https://jazjimenez-cloud-resume.<your-subdomain>.workers.dev`
- `CUSTOM_DOMAIN` *(optional)* — leave unset until you attach a custom domain
- `CLOUDFLARE_ZONE_ID` *(optional)* — leave unset until you attach a custom domain

### 4. Push to `main`
Push this repo to GitHub on `main`. The **Deploy to Cloudflare** workflow will:
1. Run Worker unit tests and build `dist/`
2. Provision R2, D1, and the Worker via `terraform apply`
3. Apply `worker/migrations/0001_init.sql` to D1
4. Upload `dist/` to R2
5. Run smoke tests (once `SITE_URL` is set)

### Bonus: Live Visitor Counter Badge in your GitHub Profile README
Once deployed, you can embed your live resume visit counter directly in your `jazjimenez/jazjimenez` profile README:

```markdown
![Resume visits](https://jazjimenez-cloud-resume.<your-subdomain>.workers.dev/api/badge.svg)
```
