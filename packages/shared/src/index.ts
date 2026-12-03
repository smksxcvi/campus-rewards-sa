// Shared types, Zod schemas and constants for CRSA.
// Keep this package free of framework code so both apps/api and apps/web can import it.

export const CRSA_VERSION = "0.1.0";
export const REPORTING_TIMEZONE = "Africa/Johannesburg";
export const SUPPRESSION_THRESHOLD = 10;

// Core enums
export type UserRole =
  | "platform_admin"
  | "org_admin"
  | "collector"
  | "verifier"
  | "transfers_officer"
  | "finance_reporter";

export type MeasurementSource = "device" | "operator" | "estimated" | "reconciled";

export type ChainOfCustodyStage =
  | "deposited"
  | "verified"
  | "collected"
  | "sorted_and_accepted"
  | "consolidated"
  | "dispatched"
  | "received_by_partner"
  | "accepted_by_partner"
  | "confirmed_recycled_or_recovered";

export { z } from "zod";

export * from "./dashboard.js";
