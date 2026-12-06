// Browser-side session storage: the JWT from /auth/login or /auth/signup, plus a small profile
// cache (name and email) so the header can show initials before /users/me answers.
//
// The token lives in localStorage, as planned in backend/planning-backend.md.

const TOKEN_KEY = "uvaboard.token";
const PROFILE_KEY = "uvaboard.profile";

const hasStorage = () => typeof window !== "undefined" && !!window.localStorage;

export function getToken() {
  return hasStorage() ? localStorage.getItem(TOKEN_KEY) : null;
}

export function setToken(token) {
  if (hasStorage()) localStorage.setItem(TOKEN_KEY, token);
}

export function clearSession() {
  if (!hasStorage()) return;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(PROFILE_KEY);
}

export function getCachedProfile() {
  if (!hasStorage()) return null;
  try {
    return JSON.parse(localStorage.getItem(PROFILE_KEY)) || null;
  } catch {
    return null;
  }
}

export function cacheProfile(patch) {
  if (!hasStorage()) return;
  localStorage.setItem(PROFILE_KEY, JSON.stringify({ ...getCachedProfile(), ...patch }));
}

// Read the claims of a JWT without verifying it. The server verifies; the browser only needs
// `sub` (the user id) and `exp` (seconds since the epoch) to know who is signed in and for how long.
export function decodeToken(token) {
  try {
    const part = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const json = decodeURIComponent(
      [...atob(part)].map((c) => "%" + c.charCodeAt(0).toString(16).padStart(2, "0")).join("")
    );
    const claims = JSON.parse(json);
    return claims && typeof claims.sub === "string" ? claims : null;
  } catch {
    return null;
  }
}

export function tokenExpired(claims) {
  return !claims || (typeof claims.exp === "number" && claims.exp * 1000 <= Date.now());
}
