variable "cloudflare_account_id" {
  type        = string
  description = "Cloudflare Account ID (found in the Cloudflare Dashboard sidebar or URL)."
}

variable "project_name" {
  type        = string
  default     = "jazjimenez-cloud-resume"
  description = "Base name prefix for the Worker, R2 bucket, and D1 database."
}

variable "r2_location" {
  type        = string
  default     = "apac"
  description = "R2 bucket location hint (apac, enam, wnam, weur, eeur, oc)."
}

variable "d1_location_hint" {
  type        = string
  default     = "apac"
  description = "D1 database primary location hint (apac, enam, wnam, weur, eeur, oc)."
}

variable "custom_domain" {
  type        = string
  default     = ""
  description = "Optional custom hostname (e.g. resume.yourdomain.com). Leave empty to use *.workers.dev."
}

variable "zone_id" {
  type        = string
  default     = ""
  description = "Cloudflare Zone ID for custom_domain (required only when custom_domain is set)."
}
