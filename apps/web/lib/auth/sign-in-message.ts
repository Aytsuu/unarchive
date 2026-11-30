type SignInFailure = { status?: number; code?: string; message?: string }

const originCodes = new Set(["INVALID_ORIGIN", "MISSING_OR_NULL_ORIGIN", "CROSS_SITE_NAVIGATION_LOGIN_BLOCKED"])

export const serviceErrorMessage = "Something went wrong on our end, please try again"

export function signInErrorMessage(error: SignInFailure) {
  if (error.status === 429 || error.code === "TOO_MANY_REQUESTS") return "Too many attempts. Please wait and try again."
  const serverError = typeof error.status === "number" && error.status >= 500
  const blockedOrigin = error.status === 403 || originCodes.has(error.code ?? "") || error.message === "Invalid origin" || error.message === "Missing or null Origin"
  if (serverError || blockedOrigin) return serviceErrorMessage
  return "Unable to sign in. Check your credentials and try again."
}
