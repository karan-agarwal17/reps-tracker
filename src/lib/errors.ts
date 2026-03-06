import { RepositoryError } from "@/lib/repositories/errors";

const ERROR_MESSAGES: Record<string, string> = {
  NOT_FOUND: "We couldn't find what you're looking for.",
  UNAUTHORIZED: "You don't have permission. Try signing in again.",
  VALIDATION_FAILED: "Something wasn't right. Please check and try again.",
  SUPABASE_ERROR: "Something went wrong. Please try again.",
  NETWORK_ERROR: "Can't reach the server. Check your connection.",
  UNKNOWN: "Something unexpected happened. Please try again.",
};

export function getHumanError(error: unknown): string {
  if (error instanceof RepositoryError) {
    return ERROR_MESSAGES[error.code] || ERROR_MESSAGES.UNKNOWN;
  }
  if (error instanceof Error) {
    if (error.message.includes("Failed to fetch") || error.message.includes("NetworkError")) {
      return ERROR_MESSAGES.NETWORK_ERROR;
    }
  }
  return ERROR_MESSAGES.UNKNOWN;
}
