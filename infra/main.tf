locals {
  r2_bucket_name = "${var.project_name}-site"
  d1_db_name     = "${var.project_name}-visits"
  worker_name    = var.project_name
  worker_file    = "${path.module}/../worker/src/index.js"
}

# 1. Object storage for static resume files (HTML, CSS, JS)
resource "cloudflare_r2_bucket" "site" {
  account_id    = var.cloudflare_account_id
  name          = local.r2_bucket_name
  location      = var.r2_location
  storage_class = "Standard"
}

# 2. Serverless SQLite database for the atomic visitor counter
resource "cloudflare_d1_database" "visits" {
  account_id            = var.cloudflare_account_id
  name                  = local.d1_db_name
  primary_location_hint = var.d1_location_hint
}

# 3. Serverless Edge Worker (serves R2 assets through Cloudflare's Edge Cache + /api/visits)
resource "cloudflare_workers_script" "resume" {
  account_id         = var.cloudflare_account_id
  script_name        = local.worker_name
  main_module        = "index.js"
  content_file       = local.worker_file
  content_sha256     = filesha256(local.worker_file)
  compatibility_date = "2026-01-01"

  bindings = [
    {
      type        = "r2_bucket"
      name        = "SITE_BUCKET"
      bucket_name = cloudflare_r2_bucket.site.name
    },
    {
      type = "d1"
      name = "VISITS_DB"
      id   = cloudflare_d1_database.visits.id
    }
  ]
}

# 4. Enable the free *.workers.dev URL
resource "cloudflare_workers_script_subdomain" "resume" {
  account_id  = var.cloudflare_account_id
  script_name = cloudflare_workers_script.resume.script_name
  enabled     = true
}

# 5. Optional custom domain (only provisioned when var.custom_domain is set)
resource "cloudflare_workers_custom_domain" "resume" {
  count      = var.custom_domain != "" ? 1 : 0
  account_id = var.cloudflare_account_id
  zone_id    = var.zone_id
  hostname   = var.custom_domain
  service    = cloudflare_workers_script.resume.script_name
}
