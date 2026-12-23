terraform {
  required_version = ">= 1.6.0"

  required_providers {
    cloudflare = {
      source  = "cloudflare/cloudflare"
      version = "~> 5.0"
    }
  }

  # Remote state stored in a dedicated Cloudflare R2 bucket via S3-compatible API ($0/mo).
  # Pass backend settings via `-backend-config=backend.hcl` locally or CLI flags in GitHub Actions.
  backend "s3" {
    key                         = "cloud-resume/terraform.tfstate"
    region                      = "auto"
    skip_credentials_validation = true
    skip_metadata_api_check     = true
    skip_region_validation      = true
    skip_requesting_account_id  = true
    skip_s3_checksum            = true
    use_path_style              = true
  }
}

provider "cloudflare" {
  # Reads CLOUDFLARE_API_TOKEN from the environment by default.
}
