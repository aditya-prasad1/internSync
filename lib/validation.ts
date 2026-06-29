import type { ApplicationJson, ApplicationStatus } from "./pipeline";

const STATUSES: ApplicationStatus[] = ["Applied", "OA", "Interview", "Offer", "Rejected"];

function isApplicationStatus(value: unknown): value is ApplicationStatus {
  return typeof value === "string" && STATUSES.includes(value as ApplicationStatus);
}

export function isValidIsoDate(value: unknown): value is string {
  if (typeof value !== "string") {
    return false;
  }

  const parsed = new Date(value);
  return !Number.isNaN(parsed.getTime()) && value.length >= 10;
}

export function validateApplicationJson(value: unknown): ApplicationJson {
  if (!value || typeof value !== "object") {
    throw new Error("Application payload must be an object.");
  }

  const candidate = value as Record<string, unknown>;

  if (typeof candidate.companyName !== "string" || !candidate.companyName.trim()) {
    throw new Error("Application payload is missing companyName.");
  }

  if (typeof candidate.title !== "string" || !candidate.title.trim()) {
    throw new Error("Application payload is missing title.");
  }

  if (!isValidIsoDate(candidate.applicationDate)) {
    throw new Error("Application payload has an invalid applicationDate.");
  }

  if (!isApplicationStatus(candidate.status)) {
    throw new Error("Application payload has an invalid status.");
  }

  if (!(typeof candidate.portalLink === "string" || candidate.portalLink === null)) {
    throw new Error("Application payload has an invalid portalLink.");
  }

  return {
    companyName: candidate.companyName.trim(),
    title: candidate.title.trim(),
    applicationDate: candidate.applicationDate,
    status: candidate.status,
    portalLink: candidate.portalLink,
  };
}