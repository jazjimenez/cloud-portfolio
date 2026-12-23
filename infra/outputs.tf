output "r2_bucket_name" {
  description = "Name of the R2 bucket storing the static resume site."
  value       = cloudflare_r2_bucket.site.name
}

output "d1_database_id" {
  description = "UUID of the D1 SQLite database storing visitor counts."
  value       = cloudflare_d1_database.visits.id
}

output "d1_database_name" {
  description = "Name of the D1 SQLite database."
  value       = cloudflare_d1_database.visits.name
}

output "worker_script_name" {
  description = "Name of the deployed Cloudflare Worker."
  value       = cloudflare_workers_script.resume.script_name
}

output "custom_domain_url" {
  description = "Custom domain URL if configured."
  value       = var.custom_domain != "" ? "https://${var.custom_domain}" : null
}
