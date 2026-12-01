# CRSA infrastructure — TERRAFORM SKELETON (proposal only)
# Nothing here has been applied. `terraform apply` on production requires explicit
# founder approval (ADR-9, docs/architecture/google-cloud-deployment.md).
# Bootstrap (once, by the founder): create the state bucket manually, then
#   terraform init -backend-config="bucket=crsa-tf-state"

terraform {
  required_version = ">= 1.6"
  required_providers {
    google = {
      source  = "hashicorp/google"
      version = "~> 5.0"
    }
  }
  backend "gcs" {
    bucket = "crsa-tf-state"
    prefix = "terraform/state"
  }
}

provider "google" {
  project = var.project_id
  region  = var.region
}

# --- Modules (stubs; implement per environment) ---
# module "cloud_run"   { source = "./modules/cloud-run-service" ... }
# module "cloud_sql"   { source = "./modules/cloud-sql-pg" ... }
# module "storage"     { source = "./modules/storage-bucket" ... }
# module "secrets"     { source = "./modules/secret-manager" ... }

# --- Outputs ---
# output "api_url" { value = module.cloud_run.url }
