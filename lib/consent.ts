export const COOKIE_PREFS_KEY = "msi_cookie_consent_v1";
export const CONSENT_UPDATED_EVENT = "cookie-preferences-updated";

/** Analytics is opt-in: it stays off until the visitor has accepted it. */
export function hasAnalyticsConsent(): boolean {
    if (typeof window === "undefined") return false;
    try {
        return JSON.parse(localStorage.getItem(COOKIE_PREFS_KEY) || "{}").analytics === true;
    } catch {
        return false;
    }
}
