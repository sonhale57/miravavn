import { ApiError } from "@/lib/errors";

export function requiredText(value: unknown, label: string, maxLength: number) {
  if (typeof value !== "string" || !value.trim() || value.trim().length > maxLength) {
    throw new ApiError(`${label} is required and must be at most ${maxLength} characters.`, 400);
  }
  return value.trim();
}

export function optionalText(value: unknown, label: string, maxLength: number) {
  if (value == null || value === "") return null;
  if (typeof value !== "string" || value.length > maxLength) {
    throw new ApiError(`${label} must be at most ${maxLength} characters.`, 400);
  }
  return value.trim();
}

export function positiveId(value: string) {
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id < 1) throw new ApiError("A valid record ID is required.", 400);
  return id;
}

export function languageValue(value: unknown): "vi" | "en" {
  if (value !== "vi" && value !== "en") throw new ApiError("Language must be 'vi' or 'en'.", 400);
  return value;
}
