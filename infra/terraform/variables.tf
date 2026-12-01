variable "project_id" {
  description = "GCP project id (crsa-dev / crsa-staging / crsa-prod)"
  type        = string
}

variable "region" {
  description = "GCP region. Production: africa-south1 (Johannesburg). Non-prod: us-central1 (free tier)."
  type        = string
  default     = "africa-south1"
}

variable "environment" {
  description = "dev | staging | prod"
  type        = string
  validation {
    condition     = contains(["dev", "staging", "prod"], var.environment)
    error_message = "environment must be dev, staging or prod"
  }
}

variable "db_tier" {
  description = "Cloud SQL tier. Smallest: db-f1-micro (pilot)."
  type        = string
  default     = "db-f1-micro"
}

variable "monthly_budget_usd" {
  description = "Budget alert threshold in USD (founder-set)."
  type        = number
  default     = 20
}
